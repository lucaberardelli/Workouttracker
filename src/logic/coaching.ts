import { DEFAULT_EXERCISES } from '../constants';
import type {
  Exercise,
  LibraryExercise,
  NewPRRecord,
  WeightUnit,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';
import { formatWeight, parseNumeric } from '../utils/units';
import { resolveTrackingMode } from './bodyweight';

export type LoadSuggestion = {
  recommendedKg: number;
  reason: string;
  deltaKg: number;
  kind: 'increase' | 'maintain' | 'deload';
};

// #2 Appunti persistenti: recupera l'ultima nota non vuota registrata per lo stesso esercizio.
export function getLastExerciseNote(
  sessions: WorkoutSession[],
  exerciseName: string
): string | null {
  const target = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (!target) return null;
  for (const s of sessions) {
    for (const ex of s.exercises) {
      if (
        ex.name.trim().toLocaleLowerCase('it-IT') === target &&
        ex.notes &&
        ex.notes.trim().length > 0
      ) {
        return ex.notes.trim();
      }
    }
  }
  return null;
}

// #97 Soglie di riposo personalizzabili per esercizio
export function getExerciseDefaultRest(
  exerciseName: string,
  library: LibraryExercise[],
  overrides: Record<string, number>,
  fallbackSeconds = 90
): number {
  const key = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (overrides[key] && overrides[key] > 0) return overrides[key];
  const libItem = library.find(e => e.name.trim().toLocaleLowerCase('it-IT') === key);
  if (libItem?.defaultRestSeconds && libItem.defaultRestSeconds > 0) {
    return libItem.defaultRestSeconds;
  }
  return fallbackSeconds;
}

// #5 Auto-incremento intelligente + #96 Suggerimento carico in base all'RPE precedente (weight & bodyweight-aware)
export function getSmartLoadSuggestion(
  sessions: WorkoutSession[],
  exerciseName: string,
  targetRpe = 8,
  unit: WeightUnit = 'kg',
  library: LibraryExercise[] = DEFAULT_EXERCISES
): LoadSuggestion | null {
  const target = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (!target) return null;
  const mode = resolveTrackingMode(exerciseName, library);

  for (const s of sessions) {
    for (const ex of s.exercises) {
      if (ex.name.trim().toLocaleLowerCase('it-IT') !== target) continue;

      if (mode === 'bodyweight_time') {
        const durs = ex.sets
          .map(st => Math.floor(parseNumeric(st.durationSec ?? st.reps)))
          .filter(d => d > 0);
        if (durs.length === 0) continue;
        const maxDur = Math.max(...durs);
        return {
          recommendedKg: 0,
          deltaKg: 0,
          kind: 'increase',
          reason: `Ultima tenuta ${maxDur}s → prova ${maxDur + 5}s (+5s di tenuta isometrica)`,
        };
      }

      if (mode === 'bodyweight_reps') {
        const repsList = ex.sets
          .map(st => Math.floor(parseNumeric(st.reps)))
          .filter(r => r > 0);
        if (repsList.length === 0) continue;
        const maxR = Math.max(...repsList);
        const minR = Math.min(...repsList);
        const failureCount = ex.sets.filter(st => st.toFailure).length;
        if (failureCount === 0 && minR === maxR && repsList.length >= 2) {
          return {
            recommendedKg: 0,
            deltaKg: 0,
            kind: 'increase',
            reason: `${repsList.length}×${maxR} reps a corpo libero chiuse → punta a ${maxR + 1}–${maxR + 2} reps!`,
          };
        }
        return {
          recommendedKg: 0,
          deltaKg: 0,
          kind: 'maintain',
          reason: `Consolida ${maxR} reps pulite a corpo libero prima di aumentare.`,
        };
      }

      const validSets = ex.sets.filter(st =>
        mode === 'bodyweight_weighted'
          ? parseNumeric(st.reps) > 0
          : parseNumeric(st.weight) > 0 && parseNumeric(st.reps) > 0
      );
      if (validSets.length === 0) continue;

      const weights = validSets.map(st => parseNumeric(st.weight));
      const reps = validSets.map(st => parseNumeric(st.reps));
      const rpes = validSets
        .map(st => parseNumeric(st.rpe))
        .filter(r => r > 0 && r <= 10);
      const failureCount = validSets.filter(st => st.toFailure).length;

      const workingWeight = Math.max(...weights);
      const minReps = Math.min(...reps);
      const maxReps = Math.max(...reps);
      const avgRpe =
        rpes.length > 0 ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;
      const stepKg =
        mode === 'bodyweight_weighted'
          ? 2.5
          : workingWeight >= 60
          ? 2.5
          : workingWeight >= 20
          ? 2
          : 1;

      const loadLabel = (w: number) =>
        mode === 'bodyweight_weighted'
          ? w > 0
            ? `BW +${formatWeight(w, unit)}`
            : w < 0
            ? `BW ${formatWeight(w, unit)}`
            : 'Corpo libero'
          : formatWeight(w, unit);

      // Caso 1: RPE registrato nella sessione precedente (#96)
      if (avgRpe !== null) {
        const diff = targetRpe - avgRpe;
        if (diff >= 1 && failureCount === 0) {
          const rec = Math.round((workingWeight + stepKg) * 2) / 2;
          return {
            recommendedKg: rec,
            deltaKg: rec - workingWeight,
            kind: 'increase',
            reason: `RPE medio ${avgRpe.toFixed(1)} < target ${targetRpe} → prova ${loadLabel(rec)} (+${formatWeight(stepKg, unit)})`,
          };
        }
        if (avgRpe >= 9.5 || failureCount >= 2) {
          const rec =
            mode === 'bodyweight_weighted'
              ? Math.round((workingWeight - stepKg) * 2) / 2
              : Math.max(0, Math.round((workingWeight - stepKg) * 2) / 2);
          return {
            recommendedKg: rec,
            deltaKg: rec - workingWeight,
            kind: 'deload',
            reason: `RPE ${avgRpe.toFixed(1)} molto alto (${failureCount > 0 ? 'cedimento' : 'al limite'}) → consolida a ${loadLabel(rec)}`,
          };
        }
        if (minReps === maxReps && validSets.length >= 2 && avgRpe <= targetRpe + 0.5 && failureCount === 0) {
          const rec = Math.round((workingWeight + stepKg) * 2) / 2;
          return {
            recommendedKg: rec,
            deltaKg: rec - workingWeight,
            kind: 'increase',
            reason: `${validSets.length}×${maxReps} completate con RPE ${avgRpe.toFixed(1)} → sali a ${loadLabel(rec)}`,
          };
        }
        return {
          recommendedKg: workingWeight,
          deltaKg: 0,
          kind: 'maintain',
          reason: `RPE ${avgRpe.toFixed(1)} in linea col target (${targetRpe}) → mantieni ${loadLabel(workingWeight)}`,
        };
      }

      // Caso 2: Solo peso/reps senza RPE (#5 auto-incremento su serie target completate)
      if (failureCount > 0) {
        return {
          recommendedKg: workingWeight,
          deltaKg: 0,
          kind: 'maintain',
          reason: `Ultima volta a cedimento → consolida ${loadLabel(workingWeight)}`,
        };
      }
      if (validSets.length >= 2 && minReps === maxReps && maxReps >= 6) {
        const rec = Math.round((workingWeight + stepKg) * 2) / 2;
        return {
          recommendedKg: rec,
          deltaKg: rec - workingWeight,
          kind: 'increase',
          reason: `${validSets.length}×${maxReps} a ${loadLabel(workingWeight)} completate → prova ${loadLabel(rec)}`,
        };
      }

      return {
        recommendedKg: workingWeight,
        deltaKg: 0,
        kind: 'maintain',
        reason: `Obiettivo: chiudi tutte le serie a ${loadLabel(workingWeight)} × ${maxReps} prima di aumentare`,
      };
    }
  }
  return null;
}

// #11 Storico ultimi 8 punti peso max per mini-grafico inline sotto ogni esercizio
export function getExerciseRecentHistory(
  sessions: WorkoutSession[],
  exerciseName: string,
  limit = 8
): Array<{ date: string; maxWeightKg: number }> {
  const target = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (!target) return [];
  const points: Array<{ date: string; maxWeightKg: number; ts: number }> = [];

  for (const s of sessions) {
    const ex = s.exercises.find(
      item => item.name.trim().toLocaleLowerCase('it-IT') === target
    );
    if (!ex) continue;
    let maxW = 0;
    for (const st of ex.sets) {
      const w = parseNumeric(st.weight);
      if (w > maxW) maxW = w;
    }
    if (maxW > 0) {
      points.push({
        date: s.date,
        maxWeightKg: maxW,
        ts: new Date(s.date).getTime() || 0,
      });
    }
  }

  return points
    .sort((a, b) => a.ts - b.ts)
    .slice(-limit)
    .map(p => ({ date: p.date, maxWeightKg: p.maxWeightKg }));
}

// #17 Rilevamento nuovi PR (supporta carichi esterni, reps bodyweight, zavorre e tenute isometriche)
export function detectNewPRs(
  previousSessions: WorkoutSession[],
  currentExercises: Exercise[],
  library: LibraryExercise[] = DEFAULT_EXERCISES,
  unit: WeightUnit = 'kg'
): NewPRRecord[] {
  const bestWeightByName = new Map<string, number>();
  const bestRepsByName = new Map<string, number>();
  const bestDurByName = new Map<string, number>();

  for (const s of previousSessions) {
    for (const ex of s.exercises) {
      const key = ex.name.trim().toLocaleLowerCase('it-IT');
      for (const st of ex.sets) {
        const w = parseNumeric(st.weight);
        const r = Math.floor(parseNumeric(st.reps));
        const d = Math.floor(parseNumeric(st.durationSec ?? st.reps));
        if (w > (bestWeightByName.get(key) ?? -Infinity)) bestWeightByName.set(key, w);
        if (r > (bestRepsByName.get(key) ?? 0)) bestRepsByName.set(key, r);
        if (d > (bestDurByName.get(key) ?? 0)) bestDurByName.set(key, d);
      }
    }
  }

  const newPRs: NewPRRecord[] = [];
  for (const ex of currentExercises) {
    const key = ex.name.trim().toLocaleLowerCase('it-IT');
    if (!key) continue;
    const mode = resolveTrackingMode(ex.name, library);

    if (mode === 'bodyweight_time') {
      const maxD = Math.max(
        0,
        ...ex.sets.map(st => Math.floor(parseNumeric(st.durationSec ?? st.reps)))
      );
      const prevD = bestDurByName.get(key) ?? 0;
      if (maxD > 0 && maxD > prevD) {
        newPRs.push({
          exerciseName: ex.name,
          weightKg: 0,
          reps: maxD,
          previousWeightKg: 0,
          prLabel: `${maxD}s tenuta`,
        });
        bestDurByName.set(key, maxD);
      }
      continue;
    }

    if (mode === 'bodyweight_reps') {
      const maxR = Math.max(0, ...ex.sets.map(st => Math.floor(parseNumeric(st.reps))));
      const prevR = bestRepsByName.get(key) ?? 0;
      if (maxR > 0 && maxR > prevR) {
        newPRs.push({
          exerciseName: ex.name,
          weightKg: 0,
          reps: maxR,
          previousWeightKg: 0,
          prLabel: `${maxR} reps BW`,
        });
        bestRepsByName.set(key, maxR);
      }
      continue;
    }

    let sessionBestW = -Infinity;
    let sessionBestR = 0;
    for (const st of ex.sets) {
      const w = parseNumeric(st.weight);
      const r = Math.floor(parseNumeric(st.reps));
      if (mode === 'bodyweight_weighted' && r <= 0) continue;
      if (w > sessionBestW || (w === sessionBestW && r > sessionBestR)) {
        sessionBestW = w;
        sessionBestR = r;
      }
    }

    if (mode === 'bodyweight_weighted') {
      const prevW = bestWeightByName.get(key) ?? -Infinity;
      const prevR = bestRepsByName.get(key) ?? 0;
      if (sessionBestW > 0 && sessionBestW > prevW) {
        newPRs.push({
          exerciseName: ex.name,
          weightKg: sessionBestW,
          reps: sessionBestR,
          previousWeightKg: prevW === -Infinity ? 0 : prevW,
          prLabel: `BW +${formatWeight(sessionBestW, unit)} × ${sessionBestR}`,
        });
        bestWeightByName.set(key, sessionBestW);
      } else if (sessionBestW === 0 && sessionBestR > prevR && sessionBestR > 0) {
        newPRs.push({
          exerciseName: ex.name,
          weightKg: 0,
          reps: sessionBestR,
          previousWeightKg: 0,
          prLabel: `Corpo libero × ${sessionBestR}`,
        });
        bestRepsByName.set(key, sessionBestR);
      }
      continue;
    }

    const prevBest = bestWeightByName.get(key) ?? 0;
    if (sessionBestW > 0 && sessionBestW > prevBest) {
      newPRs.push({
        exerciseName: ex.name,
        weightKg: sessionBestW,
        reps: sessionBestR,
        previousWeightKg: prevBest,
        prLabel: `${formatWeight(sessionBestW, unit)} × ${sessionBestR}`,
      });
      bestWeightByName.set(key, sessionBestW);
    }
  }

  return newPRs;
}

// #55 Quick Start intelligente: identifica la prossima scheda in rotazione settimanale
export function getNextScheduledTemplate(
  templates: WorkoutTemplate[],
  sessions: WorkoutSession[]
): { template: WorkoutTemplate; reason: string } | null {
  if (templates.length === 0) return null;
  if (templates.length === 1) {
    return { template: templates[0], reason: 'Prossima sessione programmata' };
  }

  // Cerca l'ultima sessione che corrisponde a una delle schede dell'utente
  for (const s of sessions) {
    const matchIdx = templates.findIndex(
      t =>
        (s.templateId && t.id === s.templateId) ||
        t.name.trim().toLocaleLowerCase('it-IT') === s.name.trim().toLocaleLowerCase('it-IT')
    );
    if (matchIdx !== -1) {
      const nextIdx = (matchIdx + 1) % templates.length;
      const letter = String.fromCharCode(65 + (nextIdx % 26));
      return {
        template: templates[nextIdx],
        reason: `Prossimo in rotazione (Giorno ${letter})`,
      };
    }
  }

  return {
    template: templates[0],
    reason: 'Giorno A · Inizia la rotazione',
  };
}
