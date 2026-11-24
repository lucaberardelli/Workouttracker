import type { Exercise, SetData, WorkoutSession } from '../types';

export const makeSet = (id: number): SetData => ({
  id, weight: '', reps: '', rest: '90', rpe: '',
});

export function getSessionVolume(session: WorkoutSession): number {
  return session.exercises.reduce((total, exercise) => {
    return total + exercise.sets.reduce((sum, set) => {
      const weight = Number(set.weight.replace(',', '.')) || 0;
      const reps = Number(set.reps) || 0;
      return sum + weight * reps;
    }, 0);
  }, 0);
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes} min`;
}

export function toNumber(value: unknown): number {
  return Number(String(value ?? '').replace(',', '.')) || 0;
}

// Rende sicuri i dati letti dal disco: campi mancanti o vecchi non rompono l’app.
export function normalizeSessions(raw: unknown): WorkoutSession[] {
  if (!Array.isArray(raw)) return [];
  const result: WorkoutSession[] = [];
  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const s = item as Partial<WorkoutSession>;
    const rawExercises: unknown[] = Array.isArray(s.exercises) ? s.exercises : [];
    result.push({
      id: typeof s.id === 'string' && s.id ? s.id : `recuperata-${index}`,
      name: typeof s.name === 'string' && s.name ? s.name : 'Allenamento',
      date: typeof s.date === 'string' && s.date ? s.date : new Date(0).toISOString(),
      durationSeconds: Number.isFinite(Number(s.durationSeconds)) ? Number(s.durationSeconds) : 0,
      exercises: rawExercises.map((rawEx, exIndex) => {
        const ex = (rawEx ?? {}) as Partial<Exercise>;
        const rawSets: unknown[] = Array.isArray(ex.sets) ? ex.sets : [];
        return {
          id: typeof ex.id === 'number' ? ex.id : exIndex + 1,
          name: typeof ex.name === 'string' && ex.name ? ex.name : 'Esercizio',
          sets: rawSets.map((rawSet, setIndex) => {
            const st = (rawSet ?? {}) as Partial<SetData>;
            return {
              id: typeof st.id === 'number' ? st.id : (exIndex + 1) * 100 + setIndex,
              weight: String(st.weight ?? ''),
              reps: String(st.reps ?? ''),
              rest: String(st.rest ?? ''),
              rpe: String(st.rpe ?? ''),
            };
          }),
        };
      }),
    });
  });
  return result;
}

// Id nuovo e unico anche se due dispositivi creano un dato nello stesso istante.
export function newId(now: number = Date.now()): string {
  return `${now}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getLastExercisePerformance(sessions: any[], exerciseName: string): string | null {
  if (!sessions || sessions.length === 0) return null;
  const cleanTarget = exerciseName.trim().toLowerCase();
  for (const session of sessions) {
    if (!session.exercises) continue;
    for (const ex of session.exercises) {
      if (ex.name && ex.name.trim().toLowerCase() === cleanTarget && ex.sets && ex.sets.length > 0) {
        const setsSummary = ex.sets
          .map((s: any) => `${s.weight || '0'}kg × ${s.reps || '0'}`)
          .join(', ');
        const dateStr = new Date(session.date).toLocaleDateString('it-IT');
        return `${dateStr} — ${setsSummary}`;
      }
    }
  }
  return null;
}
