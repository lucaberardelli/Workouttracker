import { DEFAULT_EXERCISES } from '../constants';
import type {
  CompressionSummary,
  Exercise,
  GoalRoadmapItem,
  LibraryExercise,
} from '../types';
import { getExerciseDefaultRest } from './coaching';

const COMPOUND_HINTS = [
  'panca',
  'squat',
  'stacco',
  'trazioni',
  'pull-up',
  'rematore',
  'military',
  'lento avanti',
  'dip',
  'hip thrust',
  'leg press',
  'distensioni',
  'muscle-up',
  'affondi',
];

export function isPriorityExercise(
  exerciseName: string,
  indexInWorkout: number,
  library: LibraryExercise[],
  goals: GoalRoadmapItem[]
): boolean {
  const key = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (goals.some(g => g.exerciseName.trim().toLocaleLowerCase('it-IT') === key)) {
    return true;
  }
  const libItem = library.find(e => e.name.trim().toLocaleLowerCase('it-IT') === key);
  if (libItem?.isCompound) return true;
  if (COMPOUND_HINTS.some(h => key.includes(h))) return true;
  return indexInWorkout === 0;
}

// Stima realistica durata sessione (minuti): 45s esecuzione/serie + recupero + 90s cambio esercizio
export function estimateWorkoutMinutes(
  exercises: Exercise[],
  library: LibraryExercise[] = DEFAULT_EXERCISES,
  restOverrides: Record<string, number> = {}
): number {
  if (exercises.length === 0) return 0;
  let totalSec = 180; // 3 min riscaldamento base
  for (const ex of exercises) {
    const setsCount = ex.sets.length;
    if (setsCount === 0) continue;
    const firstRest = parseInt(ex.sets[0]?.rest ?? '', 10);
    const restSec =
      Number.isFinite(firstRest) && firstRest > 0
        ? firstRest
        : getExerciseDefaultRest(ex.name, library, restOverrides, 90);
    totalSec += setsCount * 45 + Math.max(0, setsCount - 1) * restSec + 75;
  }
  return Math.max(5, Math.round(totalSec / 60));
}

export function compressWorkoutForTime(params: {
  exercises: Exercise[];
  targetMinutes: number;
  library: LibraryExercise[];
  goals: GoalRoadmapItem[];
  restOverrides: Record<string, number>;
}): { exercises: Exercise[]; summary: CompressionSummary } {
  const { exercises, targetMinutes, library, goals, restOverrides } = params;
  const originalMinutes = estimateWorkoutMinutes(exercises, library, restOverrides);

  // Copia profonda per non mutare mai l'originale o la scheda salvata
  let working: Exercise[] = exercises.map(ex => ({
    ...ex,
    sets: ex.sets.map(s => ({ ...s })),
  }));

  if (originalMinutes <= targetMinutes || working.length === 0) {
    return {
      exercises: working,
      summary: {
        targetMinutes,
        originalMinutes,
        compressedMinutes: originalMinutes,
        removedExercises: 0,
        trimmedSets: 0,
        restRecalibrated: false,
        label: `La sessione rientra già nei ${targetMinutes} min (~${originalMinutes} min stimati).`,
      },
    };
  }

  let removedExercises = 0;
  let trimmedSets = 0;
  let restRecalibrated = false;

  const isPrio = (ex: Exercise, idx: number) =>
    isPriorityExercise(ex.name, idx, library, goals);

  // Step 1: Ricalibrazione recuperi (mantieni recuperi sicuri sui compound, accorcia sugli accessori)
  working = working.map((ex, idx) => {
    const prio = isPrio(ex, idx);
    const defaultR = getExerciseDefaultRest(ex.name, library, restOverrides, 90);
    const currentR = parseInt(ex.sets[0]?.rest ?? '', 10) || defaultR;
    const nextR = prio
      ? Math.max(90, Math.min(currentR, targetMinutes <= 25 ? 90 : 120))
      : Math.max(40, Math.min(currentR, targetMinutes <= 25 ? 45 : 60));
    if (nextR < currentR) restRecalibrated = true;
    return {
      ...ex,
      sets: ex.sets.map(s => ({ ...s, rest: String(nextR) })),
    };
  });

  // Step 2: Riduci proporzionalmente le serie sui complementari (minimo 2 serie)
  if (estimateWorkoutMinutes(working, library, restOverrides) > targetMinutes) {
    for (let pass = 0; pass < 3; pass++) {
      if (estimateWorkoutMinutes(working, library, restOverrides) <= targetMinutes) break;
      for (let i = working.length - 1; i >= 0; i--) {
        if (estimateWorkoutMinutes(working, library, restOverrides) <= targetMinutes) break;
        if (!isPrio(working[i], i) && working[i].sets.length > 2) {
          working[i] = { ...working[i], sets: working[i].sets.slice(0, -1) };
          trimmedSets++;
        }
      }
    }
  }

  // Step 3: Se ancora oltre il tempo, rimuovi temporaneamente i complementari a minore priorità (dal fondo)
  if (estimateWorkoutMinutes(working, library, restOverrides) > targetMinutes) {
    for (let i = working.length - 1; i >= 0; i--) {
      if (estimateWorkoutMinutes(working, library, restOverrides) <= targetMinutes) break;
      if (working.length <= 2) break;
      if (!isPrio(working[i], i)) {
        working.splice(i, 1);
        removedExercises++;
      }
    }
  }

  // Step 4: Ultimo ritocco su finestre molto strette (es. 20 min): porta eventuali compound da 4-5 serie a 3 serie
  if (estimateWorkoutMinutes(working, library, restOverrides) > targetMinutes) {
    for (let pass = 0; pass < 2; pass++) {
      if (estimateWorkoutMinutes(working, library, restOverrides) <= targetMinutes) break;
      for (let i = working.length - 1; i >= 0; i--) {
        if (estimateWorkoutMinutes(working, library, restOverrides) <= targetMinutes) break;
        if (working[i].sets.length > 2) {
          working[i] = { ...working[i], sets: working[i].sets.slice(0, -1) };
          trimmedSets++;
        }
      }
    }
  }

  const compressedMinutes = estimateWorkoutMinutes(working, library, restOverrides);
  const parts: string[] = [];
  if (removedExercises > 0) {
    parts.push(
      `${removedExercises} ${removedExercises === 1 ? 'complementare rimosso' : 'complementari rimossi'}`
    );
  }
  if (trimmedSets > 0) {
    parts.push(`${trimmedSets} serie snellite`);
  }
  if (restRecalibrated) {
    parts.push('recuperi ricalibrati');
  }

  const label = `Modalità ${targetMinutes} min attiva (~${compressedMinutes} min) — ${
    parts.length > 0 ? parts.join(', ') : 'ottimizzata'
  }`;

  return {
    exercises: working,
    summary: {
      targetMinutes,
      originalMinutes,
      compressedMinutes,
      removedExercises,
      trimmedSets,
      restRecalibrated,
      label,
    },
  };
}
