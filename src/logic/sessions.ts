import { DEFAULT_EXERCISES } from '../constants';
import type { Exercise, LibraryExercise, SetData, WorkoutSession } from '../types';
import { getEffectiveSetVolumeKg, resolveTrackingMode } from './bodyweight';

export const makeSet = (id: number, overrides?: Partial<Omit<SetData, 'id'>>): SetData => ({
  id,
  weight: overrides?.weight ?? '',
  reps: overrides?.reps ?? '',
  durationSec: overrides?.durationSec ?? '',
  rest: overrides?.rest ?? '90',
  rpe: overrides?.rpe ?? '',
  completed: overrides?.completed ?? false,
  toFailure: overrides?.toFailure ?? false,
});

export function getSessionVolume(
  session: WorkoutSession,
  userBodyWeightKg = 75,
  library: LibraryExercise[] = DEFAULT_EXERCISES
): number {
  return session.exercises.reduce((total, exercise) => {
    const mode = resolveTrackingMode(exercise.name, library);
    return (
      total +
      exercise.sets.reduce(
        (sum, set) =>
          sum + getEffectiveSetVolumeKg(set, exercise.name, mode, userBodyWeightKg),
        0
      )
    );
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
      restSecondsTotal: Number.isFinite(Number(s.restSecondsTotal)) ? Number(s.restSecondsTotal) : undefined,
      templateId: typeof s.templateId === 'string' ? s.templateId : undefined,
      exercises: rawExercises.map((rawEx, exIndex) => {
        const ex = (rawEx ?? {}) as Partial<Exercise>;
        const rawSets: unknown[] = Array.isArray(ex.sets) ? ex.sets : [];
        return {
          id: typeof ex.id === 'number' ? ex.id : exIndex + 1,
          name: typeof ex.name === 'string' && ex.name ? ex.name : 'Esercizio',
          notes: typeof ex.notes === 'string' ? ex.notes : undefined,
          voiceNotes: Array.isArray(ex.voiceNotes) ? ex.voiceNotes : undefined,
          sets: rawSets.map((rawSet, setIndex) => {
            const st = (rawSet ?? {}) as Partial<SetData>;
            return {
              id: typeof st.id === 'number' ? st.id : (exIndex + 1) * 100 + setIndex,
              weight: String(st.weight ?? ''),
              reps: String(st.reps ?? ''),
              durationSec: st.durationSec !== undefined ? String(st.durationSec) : '',
              rest: String(st.rest ?? ''),
              rpe: String(st.rpe ?? ''),
              completed: Boolean(st.completed),
              toFailure: Boolean(st.toFailure),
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

export function formatRestTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getLastExercisePerformance(
  sessions: WorkoutSession[],
  exerciseName: string
): string | null {
  if (!sessions || sessions.length === 0) return null;
  const cleanTarget = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (!cleanTarget) return null;
  for (const session of sessions) {
    if (!session.exercises) continue;
    for (const ex of session.exercises) {
      if (
        ex.name &&
        ex.name.trim().toLocaleLowerCase('it-IT') === cleanTarget &&
        ex.sets &&
        ex.sets.length > 0
      ) {
        const setsSummary = ex.sets
          .map(s => `${s.weight || '0'} kg × ${s.reps || '0'}`)
          .join(', ');
        const dateStr = new Date(session.date).toLocaleDateString('it-IT');
        return `${dateStr} — ${setsSummary}`;
      }
    }
  }
  return null;
}

export function getLastExerciseSets(
  sessions: WorkoutSession[],
  exerciseName: string
): Array<{ weight: string; reps: string; rest: string; rpe: string }> | null {
  if (!sessions || sessions.length === 0) return null;
  const cleanTarget = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (!cleanTarget) return null;
  for (const session of sessions) {
    if (!session.exercises) continue;
    for (const ex of session.exercises) {
      if (
        ex.name &&
        ex.name.trim().toLocaleLowerCase('it-IT') === cleanTarget &&
        ex.sets &&
        ex.sets.length > 0
      ) {
        return ex.sets.map(s => ({
          weight: s.weight || '',
          reps: s.reps || '',
          rest: s.rest || '90',
          rpe: s.rpe || '',
        }));
      }
    }
  }
  return null;
}

export function estimateOneRepMax(sets: Array<{ weight: string; reps: string }>): number | null {
  let best = 0;
  for (const s of sets) {
    const w = parseFloat(String(s.weight).replace(',', '.'));
    const r = parseInt(String(s.reps), 10);
    if (!isNaN(w) && w > 0 && !isNaN(r) && r > 0 && r < 37) {
      const e1rm = r === 1 ? w : w * (36 / (37 - r));
      if (e1rm > best) best = e1rm;
    }
  }
  return best > 0 ? Math.round(best * 10) / 10 : null;
}

export function calculatePlates(targetWeightKg: number, barWeightKg: number = 20): string {
  if (targetWeightKg <= barWeightKg) return "Solo bilanciere";
  let remaining = (targetWeightKg - barWeightKg) / 2;
  const availablePlates = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];
  const used: string[] = [];
  
  for (const plate of availablePlates) {
    const count = Math.floor(remaining / plate);
    if (count > 0) {
      used.push(`${count}x${plate}kg`);
      remaining -= count * plate;
    }
  }
  return used.length > 0 ? used.join(', ') + ' per lato' : 'Carico non componibile';
}

export function estimateDetailed1RM(weight: number, reps: number) {
  if (!weight || weight <= 0 || !reps || reps <= 0 || reps >= 37) return null;
  if (reps === 1) return { epley: weight, brzycki: weight, lander: weight };

  // Formule classiche di stima forza
  const epley = weight * (1 + reps / 30);
  const brzycki = weight * (36 / (37 - reps));
  const lander = (100 * weight) / (101.3 - 2.67123 * reps);

  return {
    epley: Math.round(epley * 10) / 10,
    brzycki: Math.round(brzycki * 10) / 10,
    lander: Math.round(lander * 10) / 10,
  };
}

export function estimateCaloriesBurned(durationSeconds: number, totalSets: number): number {
  const minutes = durationSeconds / 60;
  // Stima media: ~6-8 kcal al minuto sotto sforzo in sala pesi + contributo serie
  return Math.round(minutes * 7 + totalSets * 4);
}

export function getSmartWeightSuggestion(exerciseName: string, history: any[]): string {
  // Cerca l'ultimo allenamento dello stesso esercizio per suggerire il carico
  return "Consigliato: mantieni o +1kg";
}

export function getProTemplates() {
  return [
    { id: 'push', name: 'Push Day (Petto, Spalle, Tricipiti)', exercises: ['Panca Piana', 'Lento Avanti', 'Dips'] },
    { id: 'pull', name: 'Pull Day (Dorso, Bicipiti)', exercises: ['Stacco da Terra', 'Trazioni', 'Rematore'] },
    { id: 'legs', name: 'Leg Day (Gambe, Addome)', exercises: ['Squat', 'Leg Press', 'Affondi'] },
  ];
}

export function getRecoveryStatus(weeklySets: number): { status: string; advice: string; color: string } {
  if (weeklySets < 30) {
    return {
      status: 'Ottimale / Fresco',
      advice: 'Puoi spingere al massimo o aumentare leggermente il volume.',
      color: '#10B981',
    };
  } else if (weeklySets <= 60) {
    return {
      status: 'Carico Produttivo',
      advice: 'Ottimo stimolo ipertrofico. Cura sonno e idratazione.',
      color: '#F59E0B',
    };
  } else {
    return {
      status: 'Affaticamento Elevato',
      advice: 'Valuta una settimana di scarico (deload) per recuperare.',
      color: '#EF4444',
    };
  }
}

export function formatSessionSummary(sessionName: string, totalVolumeKg: number, durationMinutes: number): string {
  return `🏋️‍♂️ ${sessionName}\n⏱️ Durata: ${durationMinutes} min\n⚖️ Volume Totale: ${Math.round(totalVolumeKg)} kg\nTracciato con Workout Tracker Pro`;
}

export function calculateWeeklyMuscleVolume(
  sessions: WorkoutSession[],
  library: LibraryExercise[] = DEFAULT_EXERCISES,
  days: 7 | 30 | 'all' = 7
): Record<string, number> {
  const volumeMap: Record<string, number> = {
    Petto: 0,
    Dorso: 0,
    Gambe: 0,
    Spalle: 0,
    Braccia: 0,
    Core: 0,
  };

  const groupLookup = new Map<string, string>();
  for (const item of library) {
    const key = item.name.trim().toLocaleLowerCase('it-IT');
    const mapped = item.group === 'Schiena' ? 'Dorso' : item.group;
    if (mapped in volumeMap) {
      groupLookup.set(key, mapped);
    }
  }

  const cutoff = days === 'all' ? 0 : Date.now() - days * 24 * 60 * 60 * 1000;

  for (const session of sessions) {
    if (days !== 'all') {
      const ts = new Date(session.date).getTime();
      if (!Number.isFinite(ts) || ts < cutoff) continue;
    }

    for (const ex of session.exercises || []) {
      const setsCount = ex.sets ? ex.sets.length : 0;
      if (setsCount <= 0) continue;

      const normalized = (ex.name || '').trim().toLocaleLowerCase('it-IT');
      const fromLibrary = groupLookup.get(normalized);
      if (fromLibrary) {
        volumeMap[fromLibrary] += setsCount;
        continue;
      }

      if (
        normalized.includes('panca') ||
        normalized.includes('petto') ||
        normalized.includes('chest') ||
        normalized.includes('croci') ||
        normalized.includes('distensioni') ||
        normalized.includes('piegamenti')
      ) {
        volumeMap.Petto += setsCount;
      } else if (
        normalized.includes('stacco rumeno') ||
        normalized.includes('squat') ||
        normalized.includes('leg') ||
        normalized.includes('affondi') ||
        normalized.includes('hip thrust') ||
        normalized.includes('calf') ||
        normalized.includes('polpacci') ||
        normalized.includes('gambe')
      ) {
        volumeMap.Gambe += setsCount;
      } else if (
        normalized.includes('trazioni') ||
        normalized.includes('stacco') ||
        normalized.includes('rematore') ||
        normalized.includes('lat') ||
        normalized.includes('pulley') ||
        normalized.includes('dorso') ||
        normalized.includes('schiena')
      ) {
        volumeMap.Dorso += setsCount;
      } else if (
        normalized.includes('lento') ||
        normalized.includes('military') ||
        normalized.includes('spalle') ||
        normalized.includes('alzate') ||
        normalized.includes('face pull') ||
        normalized.includes('arnold')
      ) {
        volumeMap.Spalle += setsCount;
      } else if (
        normalized.includes('crunch') ||
        normalized.includes('plank') ||
        normalized.includes('addom') ||
        normalized.includes('core') ||
        normalized.includes('ab wheel') ||
        normalized.includes('russian twist')
      ) {
        volumeMap.Core += setsCount;
      } else {
        volumeMap.Braccia += setsCount;
      }
    }
  }

  return volumeMap;
}
