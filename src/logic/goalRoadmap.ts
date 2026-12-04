import type {
  GoalMetric,
  GoalRoadmapItem,
  LibraryExercise,
  WeightUnit,
  WorkoutSession,
} from '../types';
import { formatWeight, kgToDisplay, parseNumeric } from '../utils/units';
import { resolveTrackingMode } from './bodyweight';

export type RoadmapStep = {
  value: number;
  label: string;
  reached: boolean;
  isCurrent: boolean;
  isTarget: boolean;
};

export type GoalAnalysis = {
  goal: GoalRoadmapItem;
  currentBest: number;
  startValue: number;
  progressRatio: number; // 0..1
  remaining: number;
  steps: RoadmapStep[];
  status: 'achieved' | 'on_track' | 'plateau' | 'insufficient_data';
  confidence: 'high' | 'medium' | 'low';
  sessionsUsed: number;
  ratePerWeek: number; // in unità metrica (kg, reps, sec)
  etaDate: Date | null;
  etaWeeks: number | null;
  basisLabel: string;
  guidance: string;
};

export function formatGoalMetricValue(
  value: number,
  metric: GoalMetric,
  unit: WeightUnit
): string {
  if (metric === 'weight') return formatWeight(value, unit);
  if (metric === 'added_weight') {
    const sign = value > 0 ? '+' : '';
    return `BW ${sign}${formatWeight(value, unit)}`;
  }
  if (metric === 'duration') return `${Math.round(value)}s`;
  return `${Math.round(value)} reps`;
}

export function defaultMetricForExercise(
  exerciseName: string,
  library: LibraryExercise[]
): { metric: GoalMetric; defaultStep: number; defaultTarget: number } {
  const mode = resolveTrackingMode(exerciseName, library);
  if (mode === 'bodyweight_time') {
    return { metric: 'duration', defaultStep: 10, defaultTarget: 60 };
  }
  if (mode === 'bodyweight_reps') {
    return { metric: 'reps', defaultStep: 2, defaultTarget: 20 };
  }
  if (mode === 'bodyweight_weighted') {
    return { metric: 'reps', defaultStep: 2, defaultTarget: 15 };
  }
  return { metric: 'weight', defaultStep: 2.5, defaultTarget: 100 };
}

function extractSessionMetricPoint(
  session: WorkoutSession,
  exerciseName: string,
  metric: GoalMetric
): number | null {
  const target = exerciseName.trim().toLocaleLowerCase('it-IT');
  const ex = session.exercises.find(
    e => e.name.trim().toLocaleLowerCase('it-IT') === target
  );
  if (!ex || ex.sets.length === 0) return null;

  let best = -Infinity;
  for (const s of ex.sets) {
    if (metric === 'weight') {
      const w = parseNumeric(s.weight);
      if (w > 0 && w > best) best = w;
    } else if (metric === 'added_weight') {
      const r = parseNumeric(s.reps);
      const w = parseNumeric(s.weight);
      if (r > 0 && w > best) best = w;
    } else if (metric === 'duration') {
      const dur = parseNumeric(s.durationSec ?? s.reps);
      if (dur > 0 && dur > best) best = dur;
    } else {
      const r = parseNumeric(s.reps);
      if (r > 0 && r > best) best = r;
    }
  }

  return best === -Infinity ? null : best;
}

// Filtra outlier e pause lunghe (> 45 giorni di stop) per non distorcere la stima ETA
function filterRecentContinuousPoints(
  points: Array<{ ts: number; value: number }>
): Array<{ ts: number; value: number }> {
  if (points.length <= 2) return points;
  const sorted = [...points].sort((a, b) => a.ts - b.ts);
  const maxGapMs = 45 * 24 * 60 * 60 * 1000;

  // Prendi la sequenza continua più recente (dopo eventuali stop > 45 giorni)
  let startIdx = 0;
  for (let i = sorted.length - 1; i >= 1; i--) {
    if (sorted[i].ts - sorted[i - 1].ts > maxGapMs) {
      startIdx = i;
      break;
    }
  }
  let continuous = sorted.slice(startIdx).slice(-12);
  if (continuous.length < 3) {
    continuous = sorted.slice(-12);
  }

  // Filtro outlier basato su mediana + MAD (solo se >= 5 punti)
  if (continuous.length >= 5) {
    const vals = continuous.map(p => p.value).sort((a, b) => a - b);
    const median = vals[Math.floor(vals.length / 2)];
    const deviations = vals.map(v => Math.abs(v - median)).sort((a, b) => a - b);
    const mad = Math.max(1, deviations[Math.floor(deviations.length / 2)]);
    const cleaned = continuous.filter(p => Math.abs(p.value - median) <= mad * 3.5);
    if (cleaned.length >= 3) continuous = cleaned;
  }

  return continuous;
}

// Regressione lineare ponderata (più peso alle sessioni recenti)
function weightedSlopePerWeek(points: Array<{ ts: number; value: number }>): number {
  if (points.length < 2) return 0;
  const t0 = points[0].ts;
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const xs = points.map(p => (p.ts - t0) / weekMs);
  const ys = points.map(p => p.value);

  // Se tutte le sessioni sono nello stesso giorno (< 0.15 sett.), usa delta medio stimato su 1 settimana
  const spanWeeks = xs[xs.length - 1] - xs[0];
  if (spanWeeks < 0.15) {
    const diff = ys[ys.length - 1] - ys[0];
    return diff > 0 ? diff : 0;
  }

  const weights = points.map((_, idx) => 1 + (idx / Math.max(1, points.length - 1)) * 1.5);
  const sumW = weights.reduce((a, b) => a + b, 0);
  const meanX = xs.reduce((acc, x, i) => acc + x * weights[i], 0) / sumW;
  const meanY = ys.reduce((acc, y, i) => acc + y * weights[i], 0) / sumW;

  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    const dx = xs[i] - meanX;
    num += weights[i] * dx * (ys[i] - meanY);
    den += weights[i] * dx * dx;
  }
  if (den <= 0.0001) return 0;
  return num / den;
}

function buildSteps(
  currentBest: number,
  targetValue: number,
  stepSize: number,
  metric: GoalMetric,
  unit: WeightUnit
): RoadmapStep[] {
  const safeStep = Math.max(0.5, stepSize);
  const steps: RoadmapStep[] = [];

  if (currentBest >= targetValue) {
    return [
      {
        value: targetValue,
        label: formatGoalMetricValue(targetValue, metric, unit),
        reached: true,
        isCurrent: true,
        isTarget: true,
      },
    ];
  }

  const base = Math.max(0, currentBest);
  steps.push({
    value: base,
    label: formatGoalMetricValue(base, metric, unit),
    reached: true,
    isCurrent: true,
    isTarget: false,
  });

  // Calcola step intermedi allineati alla granularità scelta (max 6 tappe leggibili)
  const rawSteps: number[] = [];
  let next = Math.ceil((base + 0.0001) / safeStep) * safeStep;
  if (next <= base) next = base + safeStep;

  let guard = 0;
  while (next < targetValue - 0.001 && guard < 40) {
    rawSteps.push(Math.round(next * 100) / 100);
    next += safeStep;
    guard++;
  }

  // Se ci sono più di 5 step intermedi, campiona in modo uniforme così la roadmap resta chiara
  const chosen: number[] =
    rawSteps.length <= 5
      ? rawSteps
      : [0, 1, 2, 3, 4].map(i => {
          const idx = Math.min(
            rawSteps.length - 1,
            Math.round((i / 4) * (rawSteps.length - 1))
          );
          return rawSteps[idx];
        });

  const uniqueChosen = Array.from(new Set(chosen));
  for (const v of uniqueChosen) {
    steps.push({
      value: v,
      label: formatGoalMetricValue(v, metric, unit),
      reached: false,
      isCurrent: false,
      isTarget: false,
    });
  }

  steps.push({
    value: targetValue,
    label: formatGoalMetricValue(targetValue, metric, unit),
    reached: false,
    isCurrent: false,
    isTarget: true,
  });

  return steps;
}

export function analyzeGoalRoadmap(
  goal: GoalRoadmapItem,
  sessions: WorkoutSession[],
  unit: WeightUnit
): GoalAnalysis {
  const rawPoints: Array<{ ts: number; value: number }> = [];
  for (const s of sessions) {
    const val = extractSessionMetricPoint(s, goal.exerciseName, goal.metric);
    const ts = new Date(s.date).getTime();
    if (val !== null && Number.isFinite(ts)) {
      rawPoints.push({ ts, value: val });
    }
  }

  rawPoints.sort((a, b) => a.ts - b.ts);
  const continuous = filterRecentContinuousPoints(rawPoints);
  const sessionsUsed = continuous.length;

  const startValue = rawPoints.length > 0 ? rawPoints[0].value : 0;
  const currentBest =
    rawPoints.length > 0 ? Math.max(...rawPoints.map(p => p.value)) : 0;
  const remaining = Math.max(0, Math.round((goal.targetValue - currentBest) * 100) / 100);
  const progressRatio =
    goal.targetValue > 0 ? Math.min(1, Math.max(0, currentBest / goal.targetValue)) : 0;

  const steps = buildSteps(currentBest, goal.targetValue, goal.stepSize, goal.metric, unit);

  const confidence: 'high' | 'medium' | 'low' =
    sessionsUsed >= 6 ? 'high' : sessionsUsed >= 3 ? 'medium' : 'low';

  if (currentBest >= goal.targetValue && rawPoints.length > 0) {
    return {
      goal,
      currentBest,
      startValue,
      progressRatio: 1,
      remaining: 0,
      steps,
      status: 'achieved',
      confidence,
      sessionsUsed,
      ratePerWeek: 0,
      etaDate: new Date(),
      etaWeeks: 0,
      basisLabel: `Obiettivo centrato (${sessionsUsed} sessioni analizzate)`,
      guidance: 'Traguardo raggiunto! Imposta un nuovo obiettivo per continuare a progredire.',
    };
  }

  if (sessionsUsed < 2) {
    return {
      goal,
      currentBest,
      startValue,
      progressRatio,
      remaining,
      steps,
      status: 'insufficient_data',
      confidence: 'low',
      sessionsUsed,
      ratePerWeek: 0,
      etaDate: null,
      etaWeeks: null,
      basisLabel:
        sessionsUsed === 0
          ? 'Nessuna sessione registrata per questo esercizio'
          : '1 sola sessione registrata — servono almeno 2-3 sessioni',
      guidance:
        'Registra almeno 2-3 allenamenti con questo esercizio per sbloccare la previsione ETA realistica.',
    };
  }

  const ratePerWeek = weightedSlopePerWeek(continuous);

  if (ratePerWeek <= 0.05) {
    return {
      goal,
      currentBest,
      startValue,
      progressRatio,
      remaining,
      steps,
      status: 'plateau',
      confidence,
      sessionsUsed,
      ratePerWeek: Math.round(ratePerWeek * 100) / 100,
      etaDate: null,
      etaWeeks: null,
      basisLabel: `Stima basata sulle ultime ${sessionsUsed} sessioni (ritmo piatto)`,
      guidance:
        'Andamento in stallo o consolidamento. Prova micro-incrementi (+1,25 kg / +1 rep), cura il recupero o valuta una settimana di scarico.',
    };
  }

  const rawWeeks = remaining / ratePerWeek;
  const clampedWeeks = Math.min(104, Math.max(0.5, rawWeeks));
  const etaDate = new Date(Date.now() + clampedWeeks * 7 * 24 * 60 * 60 * 1000);
  const rateDisplay =
    goal.metric === 'weight' || goal.metric === 'added_weight'
      ? `+${kgToDisplay(ratePerWeek, unit)} ${unit}/sett`
      : goal.metric === 'duration'
      ? `+${Math.round(ratePerWeek * 10) / 10}s/sett`
      : `+${Math.round(ratePerWeek * 10) / 10} reps/sett`;

  return {
    goal,
    currentBest,
    startValue,
    progressRatio,
    remaining,
    steps,
    status: 'on_track',
    confidence,
    sessionsUsed,
    ratePerWeek: Math.round(ratePerWeek * 100) / 100,
    etaDate,
    etaWeeks: Math.round(clampedWeeks * 10) / 10,
    basisLabel: `Stima basata sulle ultime ${sessionsUsed} sessioni · Ritmo ${rateDisplay}`,
    guidance: `Confidenza ${confidence === 'high' ? 'alta' : confidence === 'medium' ? 'media' : 'iniziale'}: mantieni costanza e tecnica pulita per centrare la data prevista.`,
  };
}
