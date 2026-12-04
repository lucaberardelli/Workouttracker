import type { BodyMetricEntry, WorkoutSession, WorkoutTemplate } from '../types';
import { getSessionVolume } from './sessions';
import { computeExerciseStats } from './stats';

export type BadgeItem = {
  id: string;
  icon: string;
  title: string;
  description: string;
  unlocked: boolean;
  progress: number; // 0..1
  progressLabel: string;
};

export function computeWeeklyStreak(sessions: WorkoutSession[]): number {
  if (sessions.length === 0) return 0;
  const weekKeys = new Set<string>();
  const getWeekStart = (date: Date) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = (d.getDay() + 6) % 7; // lunedì = 0
    d.setDate(d.getDate() - day);
    return d.getTime();
  };

  for (const s of sessions) {
    const d = new Date(s.date);
    if (Number.isFinite(d.getTime())) {
      weekKeys.add(String(getWeekStart(d)));
    }
  }

  let streak = 0;
  let cursor = getWeekStart(new Date());
  const weekMs = 7 * 24 * 60 * 60 * 1000;

  // Se questa settimana non c'è ancora allenamento, controlla dalla scorsa per non azzerare subito
  if (!weekKeys.has(String(cursor))) {
    cursor -= weekMs;
  }

  while (weekKeys.has(String(cursor))) {
    streak++;
    cursor -= weekMs;
  }
  return streak;
}

export function computeDayStreak(sessions: WorkoutSession[]): number {
  if (sessions.length === 0) return 0;
  const days = new Set<string>();
  const keyOf = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

  for (const s of sessions) {
    const d = new Date(s.date);
    if (Number.isFinite(d.getTime())) days.add(keyOf(d));
  }

  let streak = 0;
  const cursor = new Date();
  if (!days.has(keyOf(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (days.has(keyOf(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// #28 Medaglie e obiettivi
export function computeBadges(params: {
  sessions: WorkoutSession[];
  templates: WorkoutTemplate[];
  bodyMetrics: BodyMetricEntry[];
}): BadgeItem[] {
  const { sessions, templates, bodyMetrics } = params;
  const count = sessions.length;
  const stats = computeExerciseStats(sessions);
  const prCount = stats.filter(s => s.maxWeight > 0).length;
  const weekStreak = computeWeeklyStreak(sessions);

  // Volume massimo in un singolo mese
  const monthlyVolume = new Map<string, number>();
  for (const s of sessions) {
    const d = new Date(s.date);
    if (!Number.isFinite(d.getTime())) continue;
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    monthlyVolume.set(key, (monthlyVolume.get(key) ?? 0) + getSessionVolume(s));
  }
  const bestMonthKg = Math.max(0, ...Array.from(monthlyVolume.values()));
  const bestMonthTons = Math.round((bestMonthKg / 1000) * 10) / 10;

  return [
    {
      id: 'first-workout',
      icon: '🚀',
      title: 'Primo Passo',
      description: 'Completa il tuo primo allenamento.',
      unlocked: count >= 1,
      progress: Math.min(1, count / 1),
      progressLabel: `${Math.min(count, 1)}/1`,
    },
    {
      id: 'ten-workouts',
      icon: '🔥',
      title: 'Costanza d’Acciaio',
      description: 'Completa 10 allenamenti registrati.',
      unlocked: count >= 10,
      progress: Math.min(1, count / 10),
      progressLabel: `${Math.min(count, 10)}/10`,
    },
    {
      id: 'hundred-workouts',
      icon: '👑',
      title: 'Centurione',
      description: 'Raggiungi 100 sessioni completate.',
      unlocked: count >= 100,
      progress: Math.min(1, count / 100),
      progressLabel: `${Math.min(count, 100)}/100`,
    },
    {
      id: 'first-pr',
      icon: '🏆',
      title: 'Primo Record (PR)',
      description: 'Registra un massimale su almeno un esercizio.',
      unlocked: prCount >= 1,
      progress: Math.min(1, prCount / 1),
      progressLabel: `${Math.min(prCount, 1)}/1`,
    },
    {
      id: 'four-week-streak',
      icon: '⚡',
      title: '4 Settimane di Fila',
      description: 'Allenati per almeno 4 settimane consecutive.',
      unlocked: weekStreak >= 4,
      progress: Math.min(1, weekStreak / 4),
      progressLabel: `${Math.min(weekStreak, 4)}/4 sett.`,
    },
    {
      id: 'hundred-tons-month',
      icon: '🏋️',
      title: '100 Tonnellate / Mese',
      description: 'Solleva 100.000 kg complessivi in un singolo mese.',
      unlocked: bestMonthKg >= 100000,
      progress: Math.min(1, bestMonthKg / 100000),
      progressLabel: `${bestMonthTons}t / 100t`,
    },
    {
      id: 'template-architect',
      icon: '📋',
      title: 'Architetto Schede',
      description: 'Crea almeno 3 schede di allenamento personalizzate.',
      unlocked: templates.length >= 3,
      progress: Math.min(1, templates.length / 3),
      progressLabel: `${Math.min(templates.length, 3)}/3`,
    },
    {
      id: 'body-tracker',
      icon: '📏',
      title: 'Corpo in Evoluzione',
      description: 'Registra almeno 3 misurazioni corporee.',
      unlocked: bodyMetrics.length >= 3,
      progress: Math.min(1, bodyMetrics.length / 3),
      progressLabel: `${Math.min(bodyMetrics.length, 3)}/3`,
    },
  ];
}

// #21 Calendario annuale stile GitHub (ultime 52 settimane / 364 giorni)
export type YearlyDayCell = {
  key: string;
  level: 0 | 1 | 2; // 0 = riposo, 1 = leggero, 2 = allenamento completo
  sets: number;
};

export function buildYearlyActivityGrid(sessions: WorkoutSession[]): {
  weeks: YearlyDayCell[][];
  activeDays: number;
} {
  const setsByDay = new Map<string, number>();
  const keyOf = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

  for (const s of sessions) {
    const d = new Date(s.date);
    if (!Number.isFinite(d.getTime())) continue;
    const key = keyOf(d);
    const sets = s.exercises.reduce((n, ex) => n + ex.sets.length, 0);
    setsByDay.set(key, (setsByDay.get(key) ?? 0) + Math.max(1, sets));
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Allinea all'inizio settimana 51 settimane fa (52 colonne x 7 righe)
  const endDow = (today.getDay() + 6) % 7;
  const start = new Date(today);
  start.setDate(today.getDate() - endDow - 51 * 7);

  const weeks: YearlyDayCell[][] = [];
  let activeDays = 0;

  for (let w = 0; w < 52; w++) {
    const col: YearlyDayCell[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(start);
      cellDate.setDate(start.getDate() + w * 7 + d);
      const key = keyOf(cellDate);
      const sets = setsByDay.get(key) ?? 0;
      const level: 0 | 1 | 2 = sets === 0 ? 0 : sets < 10 ? 1 : 2;
      if (sets > 0) activeDays++;
      col.push({ key, level, sets });
    }
    weeks.push(col);
  }

  return { weeks, activeDays };
}

// #30 Riepilogo annuale (Wrapped)
export type YearlyWrappedData = {
  year: number;
  sessionsCount: number;
  totalHours: number;
  totalVolumeKg: number;
  totalSets: number;
  favoriteExercise: { name: string; count: number } | null;
  topPR: { name: string; weightKg: number; reps: number } | null;
  busiestMonth: { label: string; count: number } | null;
  progressionPercent: number | null;
};

const MONTH_NAMES = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

export function computeYearlyWrapped(
  sessions: WorkoutSession[],
  year: number
): YearlyWrappedData {
  const inYear = sessions.filter(s => {
    const d = new Date(s.date);
    return Number.isFinite(d.getTime()) && d.getFullYear() === year;
  });

  const totalSeconds = inYear.reduce((sum, s) => sum + s.durationSeconds, 0);
  const totalVolumeKg = inYear.reduce((sum, s) => sum + getSessionVolume(s), 0);
  const totalSets = inYear.reduce(
    (sum, s) => sum + s.exercises.reduce((n, ex) => n + ex.sets.length, 0),
    0
  );

  const exCounts = new Map<string, { name: string; count: number }>();
  const monthCounts = new Map<number, number>();

  for (const s of inYear) {
    const m = new Date(s.date).getMonth();
    monthCounts.set(m, (monthCounts.get(m) ?? 0) + 1);
    for (const ex of s.exercises) {
      const key = ex.name.trim().toLocaleLowerCase('it-IT');
      if (!key) continue;
      const cur = exCounts.get(key);
      exCounts.set(key, { name: cur?.name ?? ex.name, count: (cur?.count ?? 0) + 1 });
    }
  }

  const favoriteExercise =
    Array.from(exCounts.values()).sort((a, b) => b.count - a.count)[0] ?? null;

  let busiestMonth: { label: string; count: number } | null = null;
  monthCounts.forEach((count, monthIdx) => {
    if (!busiestMonth || count > busiestMonth.count) {
      busiestMonth = { label: MONTH_NAMES[monthIdx] ?? '', count };
    }
  });

  const yearStats = computeExerciseStats(inYear);
  const bestPRStat = [...yearStats]
    .filter(st => st.maxWeight > 0)
    .sort((a, b) => b.maxWeight - a.maxWeight)[0];

  // Progressione tra prima metà e seconda metà delle sessioni dell'anno
  let progressionPercent: number | null = null;
  if (inYear.length >= 2) {
    const chronological = [...inYear].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const firstVol = getSessionVolume(chronological[0]);
    const lastVol = getSessionVolume(chronological[chronological.length - 1]);
    if (firstVol > 0 && lastVol > 0) {
      progressionPercent = Math.round(((lastVol - firstVol) / firstVol) * 100);
    }
  }

  return {
    year,
    sessionsCount: inYear.length,
    totalHours: Math.round((totalSeconds / 3600) * 10) / 10,
    totalVolumeKg,
    totalSets,
    favoriteExercise,
    topPR: bestPRStat
      ? {
          name: bestPRStat.name,
          weightKg: bestPRStat.maxWeight,
          reps: bestPRStat.maxWeightReps,
        }
      : null,
    busiestMonth,
    progressionPercent,
  };
}
