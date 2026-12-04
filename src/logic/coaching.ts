import type {
  Exercise,
  LibraryExercise,
  NewPRRecord,
  WeightUnit,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';
import { formatWeight, parseNumeric } from '../utils/units';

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

// #5 Auto-incremento intelligente + #96 Suggerimento carico in base all'RPE precedente
export function getSmartLoadSuggestion(
  sessions: WorkoutSession[],
  exerciseName: string,
  targetRpe = 8,
  unit: WeightUnit = 'kg'
): LoadSuggestion | null {
  const target = exerciseName.trim().toLocaleLowerCase('it-IT');
  if (!target) return null;

  for (const s of sessions) {
    for (const ex of s.exercises) {
      if (ex.name.trim().toLocaleLowerCase('it-IT') !== target) continue;
      const validSets = ex.sets.filter(
        st => parseNumeric(st.weight) > 0 && parseNumeric(st.reps) > 0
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
      const stepKg = workingWeight >= 60 ? 2.5 : workingWeight >= 20 ? 2 : 1;

      // Caso 1: RPE registrato nella sessione precedente (#96)
      if (avgRpe !== null) {
        const diff = targetRpe - avgRpe;
        if (diff >= 1 && failureCount === 0) {
          const rec = Math.round((workingWeight + stepKg) * 2) / 2;
          return {
            recommendedKg: rec,
            deltaKg: rec - workingWeight,
            kind: 'increase',
            reason: `RPE medio ${avgRpe.toFixed(1)} < target ${targetRpe} → prova ${formatWeight(rec, unit)} (+${formatWeight(stepKg, unit)})`,
          };
        }
        if (avgRpe >= 9.5 || failureCount >= 2) {
          const rec = Math.max(0, Math.round((workingWeight - stepKg) * 2) / 2);
          return {
            recommendedKg: rec,
            deltaKg: rec - workingWeight,
            kind: 'deload',
            reason: `RPE ${avgRpe.toFixed(1)} molto alto (${failureCount > 0 ? 'cedimento' : 'al limite'}) → scarica o consolida a ${formatWeight(rec, unit)}`,
          };
        }
        if (minReps === maxReps && validSets.length >= 2 && avgRpe <= targetRpe + 0.5 && failureCount === 0) {
          const rec = Math.round((workingWeight + stepKg) * 2) / 2;
          return {
            recommendedKg: rec,
            deltaKg: rec - workingWeight,
            kind: 'increase',
            reason: `${validSets.length}×${maxReps} completate con RPE ${avgRpe.toFixed(1)} → sali a ${formatWeight(rec, unit)}`,
          };
        }
        return {
          recommendedKg: workingWeight,
          deltaKg: 0,
          kind: 'maintain',
          reason: `RPE ${avgRpe.toFixed(1)} in linea col target (${targetRpe}) → mantieni ${formatWeight(workingWeight, unit)}`,
        };
      }

      // Caso 2: Solo peso/reps senza RPE (#5 auto-incremento su serie target completate)
      if (failureCount > 0) {
        return {
          recommendedKg: workingWeight,
          deltaKg: 0,
          kind: 'maintain',
          reason: `Ultima volta a cedimento → consolida ${formatWeight(workingWeight, unit)}`,
        };
      }
      if (validSets.length >= 2 && minReps === maxReps && maxReps >= 6) {
        const rec = Math.round((workingWeight + stepKg) * 2) / 2;
        return {
          recommendedKg: rec,
          deltaKg: rec - workingWeight,
          kind: 'increase',
          reason: `${validSets.length}×${maxReps} a ${formatWeight(workingWeight, unit)} completate → prova ${formatWeight(rec, unit)}`,
        };
      }

      return {
        recommendedKg: workingWeight,
        deltaKg: 0,
        kind: 'maintain',
        reason: `Obiettivo: chiudi tutte le serie a ${formatWeight(workingWeight, unit)} × ${maxReps} prima di aumentare`,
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

// #17 Rilevamento nuovi PR rispetto allo storico esistente
export function detectNewPRs(
  previousSessions: WorkoutSession[],
  currentExercises: Exercise[]
): NewPRRecord[] {
  const bestByName = new Map<string, number>();

  for (const s of previousSessions) {
    for (const ex of s.exercises) {
      const key = ex.name.trim().toLocaleLowerCase('it-IT');
      for (const st of ex.sets) {
        const w = parseNumeric(st.weight);
        if (w > (bestByName.get(key) ?? 0)) {
          bestByName.set(key, w);
        }
      }
    }
  }

  const newPRs: NewPRRecord[] = [];
  for (const ex of currentExercises) {
    const key = ex.name.trim().toLocaleLowerCase('it-IT');
    if (!key) continue;
    let sessionBestW = 0;
    let sessionBestR = 0;
    for (const st of ex.sets) {
      const w = parseNumeric(st.weight);
      const r = Math.floor(parseNumeric(st.reps));
      if (w > sessionBestW || (w === sessionBestW && r > sessionBestR)) {
        sessionBestW = w;
        sessionBestR = r;
      }
    }
    const prevBest = bestByName.get(key) ?? 0;
    if (sessionBestW > 0 && sessionBestW > prevBest) {
      newPRs.push({
        exerciseName: ex.name,
        weightKg: sessionBestW,
        reps: sessionBestR,
        previousWeightKg: prevBest,
      });
      bestByName.set(key, sessionBestW);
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
