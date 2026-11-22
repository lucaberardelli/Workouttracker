import { toNumber } from './sessions';
import type { ExerciseStat, WorkoutSession } from '../types';

export function computeExerciseStats(sessions: WorkoutSession[]): ExerciseStat[] {
  const map = new Map<string, ExerciseStat>();
  const ordered = [...sessions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  ordered.forEach(session => {
    session.exercises.forEach(ex => {
      const name = ex.name.trim();
      if (!name) return;
      const key = name.toLocaleLowerCase('it-IT');
      const stat: ExerciseStat = map.get(key) ?? {
        name, sessionsCount: 0, totalSets: 0, totalVolume: 0,
        maxWeight: 0, maxWeightReps: 0, bestSetVolume: 0, points: [],
      };
      map.set(key, stat);

      let sessionMax = 0;
      let sessionVolume = 0;
      ex.sets.forEach(set => {
        const weight = toNumber(set.weight);
        const reps = toNumber(set.reps);
        if (weight <= 0 && reps <= 0) return;
        const volume = weight * reps;
        stat.totalSets += 1;
        stat.totalVolume += volume;
        sessionVolume += volume;
        if (weight > sessionMax) sessionMax = weight;
        if (weight > stat.maxWeight || (weight === stat.maxWeight && reps > stat.maxWeightReps)) {
          stat.maxWeight = weight;
          stat.maxWeightReps = reps;
        }
        if (volume > stat.bestSetVolume) stat.bestSetVolume = volume;
      });
      stat.sessionsCount += 1;
      stat.points.push({ date: session.date, maxWeight: sessionMax, volume: sessionVolume });
    });
  });

  return Array.from(map.values()).sort(
    (a, b) => b.sessionsCount - a.sessionsCount || a.name.localeCompare(b.name, 'it')
  );
}
