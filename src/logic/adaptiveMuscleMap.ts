import { DEFAULT_EXERCISES } from '../constants';
import type {
  LibraryExercise,
  TrainingGoal,
  UserPreferences,
  WorkoutSession,
} from '../types';
import { calculateWeeklyMuscleVolume } from './sessions';

export type MuscleTargetStatus =
  | 'reached'
  | 'in_progress'
  | 'priority_pending'
  | 'rest';

export type AdaptiveMuscleEntry = {
  key: 'Petto' | 'Dorso' | 'Gambe' | 'Spalle' | 'Braccia' | 'Core';
  name: string;
  sets: number;
  targetSets: number;
  ratio: number; // sets / targetSets
  isFocus: boolean;
  status: MuscleTargetStatus;
  color: string;
  statusLabel: string;
};

export type AdaptiveMuscleReport = {
  period: 7 | 30 | 'all';
  goal: TrainingGoal;
  weeklyGoalDays: number;
  workoutsInPeriod: number;
  targetWorkoutsInPeriod: number;
  totalSets: number;
  muscles: AdaptiveMuscleEntry[];
  overallStatus: 'on_track' | 'building' | 'needs_focus';
  headline: string;
  advice: string;
  accentColor: string;
};

export const GOAL_LABELS: Record<TrainingGoal, { title: string; subtitle: string; emoji: string }> = {
  strength: {
    title: 'Forza',
    subtitle: 'Carichi elevati, progressione sui fondamentali',
    emoji: '🏋️',
  },
  hypertrophy: {
    title: 'Ipertrofia / Massa',
    subtitle: 'Volume muscolare bilanciato e ipertrofia',
    emoji: '💪',
  },
  recomp: {
    title: 'Definizione / Ricomp.',
    subtitle: 'Intensità, densità e mantenimento massa magra',
    emoji: '🔥',
  },
  wellness: {
    title: 'Benessere & Costanza',
    subtitle: 'Salute, energia e sostenibilità nel tempo',
    emoji: '🌱',
  },
};

const MUSCLE_KEYS: Array<'Petto' | 'Dorso' | 'Gambe' | 'Spalle' | 'Braccia' | 'Core'> = [
  'Petto',
  'Dorso',
  'Gambe',
  'Spalle',
  'Braccia',
  'Core',
];

// Calcola il target settimanale di serie per muscolo adattato a frequenza, obiettivo e focus!
function computeWeeklyTargetForMuscle(
  muscle: string,
  weeklyGoalDays: number,
  goal: TrainingGoal,
  isFocus: boolean
): number {
  const days = Math.max(1, Math.min(7, weeklyGoalDays));

  // Base settimanale realistica per frequenza (es. 1x/sett = 2-3 serie per distretto full-body!)
  let base =
    days === 1
      ? 3
      : days === 2
      ? 6
      : days === 3
      ? 9
      : days === 4
      ? 11
      : 13;

  // Regolazione per obiettivo
  if (goal === 'wellness') base = Math.max(2, Math.round(base * 0.75));
  else if (goal === 'strength') base = Math.max(3, Math.round(base * 0.85));
  else if (goal === 'hypertrophy') base = Math.round(base * 1.1);

  // Distretti più piccoli richiedono meno serie dirette
  if (muscle === 'Core' || muscle === 'Braccia' || muscle === 'Spalle') {
    base = Math.max(2, Math.round(base * 0.75));
  }

  // Se il distretto è un focus prioritario scelto dall'utente
  if (isFocus) {
    base = Math.round(base * 1.25);
  }

  return Math.max(2, base);
}

export function buildAdaptiveMuscleReport(params: {
  sessions: WorkoutSession[];
  library?: LibraryExercise[];
  preferences: UserPreferences;
  period?: 7 | 30 | 'all';
}): AdaptiveMuscleReport {
  const {
    sessions,
    library = DEFAULT_EXERCISES,
    preferences,
    period = 7,
  } = params;

  const { weeklyGoalDays, trainingGoal, focusMuscles } = preferences;
  const volumeMap = calculateWeeklyMuscleVolume(sessions, library, period);
  const periodMultiplier = period === 7 ? 1 : period === 30 ? 4 : Math.max(4, Math.ceil(sessions.length / Math.max(1, weeklyGoalDays)));

  const cutoff = period === 'all' ? 0 : Date.now() - period * 24 * 60 * 60 * 1000;
  const workoutsInPeriod =
    period === 'all'
      ? sessions.length
      : sessions.filter(s => {
          const ts = new Date(s.date).getTime();
          return Number.isFinite(ts) && ts >= cutoff;
        }).length;

  const targetWorkoutsInPeriod =
    period === 7 ? weeklyGoalDays : period === 30 ? weeklyGoalDays * 4 : Math.max(1, sessions.length);

  // Se l'utente ha impostato 1x/settimana (o ha già centrato tutte le sue sedute target della settimana)
  const hitFrequencyGoal = workoutsInPeriod >= targetWorkoutsInPeriod && workoutsInPeriod > 0;

  const muscles: AdaptiveMuscleEntry[] = MUSCLE_KEYS.map(key => {
    const sets = volumeMap[key] || 0;
    const isFocus = focusMuscles.some(
      f =>
        f.toLocaleLowerCase('it-IT') === key.toLocaleLowerCase('it-IT') ||
        (key === 'Dorso' && f.toLocaleLowerCase('it-IT') === 'schiena')
    );
    const weeklyTarget = computeWeeklyTargetForMuscle(key, weeklyGoalDays, trainingGoal, isFocus);
    const targetSets = Math.max(2, Math.round(weeklyTarget * periodMultiplier));
    const ratio = targetSets > 0 ? sets / targetSets : 0;

    let status: MuscleTargetStatus;
    let color: string;
    let statusLabel: string;

    if (sets >= targetSets || (weeklyGoalDays === 1 && hitFrequencyGoal && sets >= 2)) {
      status = 'reached';
      color = '#10B981';
      statusLabel = 'Target raggiunto ✓';
    } else if (sets > 0) {
      status = 'in_progress';
      color = '#38BDF8';
      statusLabel = `In corso (${sets}/${targetSets})`;
    } else if (isFocus) {
      status = 'priority_pending';
      color = '#F59E0B';
      statusLabel = 'Focus prioritario';
    } else {
      status = 'rest';
      color = '#27272A';
      statusLabel = hitFrequencyGoal ? 'Opzionale (piano ok)' : `Da allenare (0/${targetSets})`;
    }

    return {
      key,
      name: key,
      sets,
      targetSets,
      ratio,
      isFocus,
      status,
      color,
      statusLabel,
    };
  });

  const totalSets = muscles.reduce((sum, m) => sum + m.sets, 0);
  const reachedCount = muscles.filter(m => m.status === 'reached').length;
  const pendingFocus = muscles.filter(m => m.status === 'priority_pending');

  let overallStatus: 'on_track' | 'building' | 'needs_focus' = 'building';
  let headline = 'Stimolo in corso nella settimana';
  let advice = `Obiettivo ${GOAL_LABELS[trainingGoal].title} (${weeklyGoalDays}×/sett): continua così per completare il volume previsto.`;
  let accentColor = '#38BDF8';

  if (hitFrequencyGoal && (reachedCount >= 2 || totalSets >= weeklyGoalDays * 6)) {
    overallStatus = 'on_track';
    accentColor = '#10B981';
    if (weeklyGoalDays === 1) {
      headline = 'Obiettivo settimanale centrato ✓';
      advice = `Hai completato il tuo allenamento previsto (${workoutsInPeriod}/1 questa settimana) con ${totalSets} serie: lavoro pienamente coerente con il tuo piano ${GOAL_LABELS[trainingGoal].title.toLowerCase()}.`;
    } else {
      headline = 'Piano settimanale completato ✓';
      advice = `${workoutsInPeriod}/${targetWorkoutsInPeriod} sedute completate (${totalSets} serie). Recupero e stimolo sono perfettamente allineati al tuo obiettivo.`;
    }
  } else if (workoutsInPeriod === 0) {
    overallStatus = 'needs_focus';
    accentColor = '#F59E0B';
    headline = 'Pronto a iniziare la settimana';
    advice = `Il tuo piano prevede ${weeklyGoalDays} ${weeklyGoalDays === 1 ? 'seduta' : 'sedute'} a settimana (${GOAL_LABELS[trainingGoal].title}). Avvia il primo allenamento per illuminare la mappa!`;
  } else if (pendingFocus.length > 0) {
    overallStatus = 'building';
    accentColor = '#F59E0B';
    headline = `${workoutsInPeriod}/${targetWorkoutsInPeriod} sedute · Focus da completare`;
    advice = `I tuoi gruppi focus (${pendingFocus.map(m => m.name).join(', ')}) aspettano ancora stimolo questa settimana.`;
  }

  return {
    period,
    goal: trainingGoal,
    weeklyGoalDays,
    workoutsInPeriod,
    targetWorkoutsInPeriod,
    totalSets,
    muscles,
    overallStatus,
    headline,
    advice,
    accentColor,
  };
}
