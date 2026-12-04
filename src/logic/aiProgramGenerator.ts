import type { TemplateExercise } from '../types';

export type ProgramGoal = 'hypertrophy' | 'strength' | 'cut';
export type ProgramExperience = 'beginner' | 'intermediate' | 'advanced';
export type ProgramEquipment = 'full_gym' | 'dumbbells' | 'bodyweight';

export type AIProgramConfig = {
  goal: ProgramGoal;
  experience: ProgramExperience;
  daysPerWeek: number; // 2..6
  equipment: ProgramEquipment;
  focusGroups: string[];
  durationMin: number; // 30..90
};

export type GeneratedDayPlan = {
  name: string;
  focus: string;
  exercises: TemplateExercise[];
  estimatedMinutes: number;
};

const POOL: Record<
  ProgramEquipment,
  Record<string, string[]>
> = {
  full_gym: {
    Petto: ['Panca piana', 'Panca inclinata', 'Distensioni manubri', 'Croci ai cavi', 'Chest press'],
    Schiena: ['Trazioni alla sbarra', 'Rematore con bilanciere', 'Lat machine', 'Pulley basso', 'Stacco da terra'],
    Gambe: ['Squat', 'Leg press', 'Stacco rumeno', 'Hip thrust', 'Leg extension', 'Leg curl', 'Calf raise'],
    Spalle: ['Military press', 'Lento avanti manubri', 'Alzate laterali', 'Face pull', 'Alzate posteriori'],
    Braccia: ['Curl bilanciere', 'Curl a martello', 'Push down ai cavi', 'French press', 'Dip alle parallele'],
    Core: ['Plank', 'Ab wheel', 'Sollevamento gambe', 'Crunch'],
  },
  dumbbells: {
    Petto: ['Distensioni manubri', 'Panca inclinata', 'Piegamenti'],
    Schiena: ['Rematore con manubrio', 'Stacco rumeno', 'Alzate posteriori'],
    Gambe: ['Affondi', 'Squat', 'Stacco rumeno', 'Hip thrust', 'Calf raise'],
    Spalle: ['Lento avanti manubri', 'Arnold press', 'Alzate laterali', 'Alzate posteriori'],
    Braccia: ['Curl manubri', 'Curl a martello', 'French press'],
    Core: ['Plank', 'Russian twist', 'Crunch'],
  },
  bodyweight: {
    Petto: ['Piegamenti', 'Dip alle parallele'],
    Schiena: ['Trazioni alla sbarra', 'Plank'],
    Gambe: ['Squat', 'Affondi', 'Hip thrust', 'Calf raise'],
    Spalle: ['Piegamenti', 'Plank'],
    Braccia: ['Dip alle parallele', 'Trazioni alla sbarra'],
    Core: ['Plank', 'Sollevamento gambe', 'Crunch', 'Russian twist'],
  },
};

function pickExercises(
  equipment: ProgramEquipment,
  group: string,
  count: number,
  sets: number,
  targetReps: string,
  offset = 0
): TemplateExercise[] {
  const list = POOL[equipment][group] ?? POOL.full_gym[group] ?? [];
  if (list.length === 0) return [];
  const res: TemplateExercise[] = [];
  for (let i = 0; i < count && i < list.length; i++) {
    const name = list[(i + offset) % list.length];
    if (!res.some(e => e.name === name)) {
      res.push({ name, sets, targetReps });
    }
  }
  return res;
}

export function generateAIProgram(config: AIProgramConfig): GeneratedDayPlan[] {
  const { goal, experience, daysPerWeek, equipment, focusGroups, durationMin } = config;

  const baseSets =
    experience === 'beginner' ? 3 : experience === 'intermediate' ? 4 : 4;
  const setsByGoal = goal === 'strength' ? baseSets + 1 : baseSets;
  const repsLabel =
    goal === 'strength' ? '4-6' : goal === 'cut' ? '12-15' : '8-12';
  const maxExercisesPerDay =
    durationMin <= 40 ? 4 : durationMin <= 55 ? 5 : durationMin <= 75 ? 6 : 7;

  const goalTag =
    goal === 'strength' ? 'Forza' : goal === 'cut' ? 'Definizione' : 'Ipertrofia';

  const splitBlueprint: Array<{ title: string; groups: string[] }> =
    daysPerWeek <= 2
      ? [
          { title: `Full Body A (${goalTag})`, groups: ['Gambe', 'Petto', 'Schiena', 'Spalle', 'Core'] },
          { title: `Full Body B (${goalTag})`, groups: ['Gambe', 'Schiena', 'Petto', 'Braccia', 'Core'] },
        ]
      : daysPerWeek === 3
      ? [
          { title: `Push — Petto, Spalle, Tricipiti`, groups: ['Petto', 'Spalle', 'Braccia'] },
          { title: `Pull — Schiena, Bicipiti`, groups: ['Schiena', 'Spalle', 'Braccia'] },
          { title: `Legs & Core`, groups: ['Gambe', 'Core'] },
        ]
      : daysPerWeek === 4
      ? [
          { title: `Upper A (${goalTag})`, groups: ['Petto', 'Schiena', 'Spalle', 'Braccia'] },
          { title: `Lower A (${goalTag})`, groups: ['Gambe', 'Core'] },
          { title: `Upper B (${goalTag})`, groups: ['Schiena', 'Petto', 'Spalle', 'Braccia'] },
          { title: `Lower B (${goalTag})`, groups: ['Gambe', 'Core'] },
        ]
      : [
          { title: `Push A — Spinta`, groups: ['Petto', 'Spalle', 'Braccia'] },
          { title: `Pull A — Tirata`, groups: ['Schiena', 'Braccia', 'Spalle'] },
          { title: `Legs A — Quadricipiti`, groups: ['Gambe', 'Core'] },
          { title: `Upper B — Richiamo`, groups: ['Petto', 'Schiena', 'Spalle', 'Braccia'] },
          { title: `Legs B — Catena Posteriore`, groups: ['Gambe', 'Core'] },
          ...(daysPerWeek >= 6
            ? [{ title: `Braccia, Spalle & Core`, groups: ['Spalle', 'Braccia', 'Core'] }]
            : []),
        ];

  return splitBlueprint.map((day, dayIdx) => {
    const exercises: TemplateExercise[] = [];
    const orderedGroups = [...day.groups].sort((a, b) => {
      const aFocus = focusGroups.includes(a) ? 0 : 1;
      const bFocus = focusGroups.includes(b) ? 0 : 1;
      return aFocus - bFocus;
    });

    for (const grp of orderedGroups) {
      if (exercises.length >= maxExercisesPerDay) break;
      const isFocus = focusGroups.includes(grp);
      const wanted = day.groups.length <= 2 ? (grp === 'Gambe' ? 4 : 2) : isFocus ? 2 : 1;
      const picked = pickExercises(
        equipment,
        grp,
        wanted,
        isFocus ? Math.min(5, setsByGoal + 1) : setsByGoal,
        repsLabel,
        dayIdx
      );
      for (const item of picked) {
        if (exercises.length < maxExercisesPerDay && !exercises.some(e => e.name === item.name)) {
          exercises.push(item);
        }
      }
    }

    const totalSets = exercises.reduce((n, e) => n + e.sets, 0);
    const estimatedMinutes = Math.max(25, Math.round(totalSets * 2.6 + 8));

    return {
      name: day.title,
      focus: day.groups.join(' · '),
      exercises,
      estimatedMinutes,
    };
  });
}
