import { DEFAULT_EXERCISES } from '../constants';
import type {
  BodyMetricEntry,
  Exercise,
  ExerciseTrackingMode,
  LibraryExercise,
  SetData,
  WeightUnit,
  WorkoutSession,
} from '../types';
import { formatWeight, parseNumeric } from '../utils/units';

export function resolveTrackingMode(
  exerciseName: string,
  library: LibraryExercise[] = DEFAULT_EXERCISES
): ExerciseTrackingMode {
  const key = exerciseName.trim().toLocaleLowerCase('it-IT');
  const libItem = library.find(e => e.name.trim().toLocaleLowerCase('it-IT') === key);
  if (libItem?.trackingMode) return libItem.trackingMode;

  if (libItem?.equipment === 'Corpo libero') return 'bodyweight_reps';
  if (libItem?.equipment === 'Corpo libero + zavorra') return 'bodyweight_weighted';

  if (
    key.includes('plank') ||
    key.includes('hollow') ||
    key.includes('dead hang') ||
    key.includes('l-sit') ||
    key.includes('isometri')
  ) {
    return 'bodyweight_time';
  }
  if (
    key.includes('trazioni') ||
    key.includes('pull-up') ||
    key.includes('pull up') ||
    key.includes('dip') ||
    key.includes('muscle-up') ||
    key.includes('pistol')
  ) {
    return 'bodyweight_weighted';
  }
  if (
    key.includes('piegament') ||
    key.includes('push-up') ||
    key.includes('push up') ||
    key.includes('corpo libero') ||
    key.includes('crunch') ||
    key.includes('burpee')
  ) {
    return 'bodyweight_reps';
  }
  return 'weight';
}

export function isBodyweightMode(mode: ExerciseTrackingMode): boolean {
  return mode !== 'weight';
}

export function getLatestUserBodyWeightKg(bodyMetrics: BodyMetricEntry[]): number {
  for (const m of bodyMetrics) {
    const w = parseNumeric(m.weight);
    if (w >= 30 && w <= 250) return w;
  }
  return 75; // stima neutra di fallback se l'utente non ha ancora inserito il peso corporeo
}

// Fattore biomeccanico indicativo del carico corporeo effettivo spostato
function bodyweightLoadFactor(exerciseName: string): number {
  const key = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (key.includes('piegament') || key.includes('push-up') || key.includes('push up')) return 0.65;
  if (key.includes('crunch') || key.includes('sollevamento gambe') || key.includes('twist')) return 0.35;
  if (key.includes('squat a corpo libero')) return 0.7;
  return 1.0; // trazioni, dip, muscle-up, pistol squat
}

// Calcola il volume effettivo (kg) gestendo sia carichi esterni sia bodyweight (+zavorra / -assistenza)
export function getEffectiveSetVolumeKg(
  set: SetData,
  exerciseName: string,
  mode: ExerciseTrackingMode,
  userBodyWeightKg = 75
): number {
  const reps = Math.max(0, parseNumeric(set.reps));
  const rawWeight = parseNumeric(set.weight); // può essere negativo (assistenza, es. -15)

  if (mode === 'bodyweight_time') {
    return 0; // gli isometrici sono tracciati in secondi, non falsano i kg
  }
  if (mode === 'bodyweight_reps') {
    if (reps <= 0) return 0;
    const baseLoad = userBodyWeightKg * bodyweightLoadFactor(exerciseName);
    const eff = Math.max(0, baseLoad + rawWeight);
    return eff * reps;
  }
  if (mode === 'bodyweight_weighted') {
    if (reps <= 0) return 0;
    const baseLoad = userBodyWeightKg * bodyweightLoadFactor(exerciseName);
    const eff = Math.max(0, baseLoad + rawWeight);
    return eff * reps;
  }

  // Standard weight exercise
  if (rawWeight <= 0 || reps <= 0) return 0;
  return rawWeight * reps;
}

export function summarizeSessionBodyweight(
  session: WorkoutSession,
  library: LibraryExercise[] = DEFAULT_EXERCISES
): { bodyweightReps: number; isometricSeconds: number; bodyweightExercisesCount: number } {
  let bodyweightReps = 0;
  let isometricSeconds = 0;
  let bodyweightExercisesCount = 0;

  for (const ex of session.exercises) {
    const mode = resolveTrackingMode(ex.name, library);
    if (!isBodyweightMode(mode)) continue;
    bodyweightExercisesCount++;
    for (const s of ex.sets) {
      if (mode === 'bodyweight_time') {
        isometricSeconds += Math.max(0, Math.floor(parseNumeric(s.durationSec ?? s.reps)));
      } else {
        bodyweightReps += Math.max(0, Math.floor(parseNumeric(s.reps)));
      }
    }
  }

  return { bodyweightReps, isometricSeconds, bodyweightExercisesCount };
}

export type ExercisePRSummary = {
  mode: ExerciseTrackingMode;
  maxWeightKg: number; // per weight: kg; per bw_weighted: zavorra (anche 0 o >0)
  maxReps: number;
  maxDurationSec: number;
  label: string;
  date: string;
};

export function computeExerciseBestPR(
  sessions: WorkoutSession[],
  exerciseName: string,
  library: LibraryExercise[],
  unit: WeightUnit
): ExercisePRSummary | null {
  const mode = resolveTrackingMode(exerciseName, library);
  const key = exerciseName.trim().toLocaleLowerCase('it-IT');

  let bestWeight = -Infinity;
  let bestRepsAtWeight = 0;
  let bestReps = 0;
  let bestDuration = 0;
  let bestDate = '';

  for (const s of sessions) {
    for (const ex of s.exercises) {
      if (ex.name.trim().toLocaleLowerCase('it-IT') !== key) continue;
      for (const st of ex.sets) {
        const w = parseNumeric(st.weight);
        const r = Math.floor(parseNumeric(st.reps));
        const dur = Math.floor(parseNumeric(st.durationSec ?? st.reps));

        if (mode === 'bodyweight_time') {
          if (dur > bestDuration) {
            bestDuration = dur;
            bestDate = s.date;
          }
        } else if (mode === 'bodyweight_reps') {
          if (r > bestReps) {
            bestReps = r;
            bestDate = s.date;
          }
        } else if (mode === 'bodyweight_weighted') {
          if (r > 0) {
            if (w > bestWeight || (w === bestWeight && r > bestRepsAtWeight)) {
              bestWeight = w;
              bestRepsAtWeight = r;
              bestDate = s.date;
            }
            if (r > bestReps) bestReps = r;
          }
        } else {
          if (w > 0 && (w > bestWeight || (w === bestWeight && r > bestRepsAtWeight))) {
            bestWeight = w;
            bestRepsAtWeight = r;
            bestDate = s.date;
          }
        }
      }
    }
  }

  if (!bestDate) return null;

  if (mode === 'bodyweight_time') {
    return {
      mode,
      maxWeightKg: 0,
      maxReps: 0,
      maxDurationSec: bestDuration,
      label: `${bestDuration}s tenuta`,
      date: bestDate,
    };
  }
  if (mode === 'bodyweight_reps') {
    return {
      mode,
      maxWeightKg: 0,
      maxReps: bestReps,
      maxDurationSec: 0,
      label: `${bestReps} reps BW`,
      date: bestDate,
    };
  }
  if (mode === 'bodyweight_weighted') {
    const loadStr =
      bestWeight > 0
        ? `BW +${formatWeight(bestWeight, unit)}`
        : bestWeight < 0
        ? `BW ${formatWeight(bestWeight, unit)}`
        : 'Corpo libero';
    return {
      mode,
      maxWeightKg: bestWeight === -Infinity ? 0 : bestWeight,
      maxReps: bestRepsAtWeight,
      maxDurationSec: 0,
      label: `${loadStr} × ${bestRepsAtWeight}`,
      date: bestDate,
    };
  }

  return {
    mode,
    maxWeightKg: bestWeight === -Infinity ? 0 : bestWeight,
    maxReps: bestRepsAtWeight,
    maxDurationSec: 0,
    label: `${formatWeight(bestWeight, unit)} × ${bestRepsAtWeight}`,
    date: bestDate,
  };
}

export function formatSetCompact(
  ex: Exercise,
  mode: ExerciseTrackingMode,
  unit: WeightUnit
): string {
  return ex.sets
    .map(s => {
      if (mode === 'bodyweight_time') {
        const sec = s.durationSec || s.reps || '0';
        return `${sec}s`;
      }
      if (mode === 'bodyweight_reps') {
        return `${s.reps || '0'} reps BW`;
      }
      if (mode === 'bodyweight_weighted') {
        const w = parseNumeric(s.weight);
        const prefix =
          w > 0 ? `+${formatWeight(w, unit)}` : w < 0 ? formatWeight(w, unit) : 'BW';
        return `${prefix} × ${s.reps || '0'}`;
      }
      const w = parseNumeric(s.weight);
      return `${formatWeight(w, unit)} × ${s.reps || '0'}`;
    })
    .join(', ');
}
