export type ScreenName =
  | 'home'
  | 'workout'
  | 'detail'
  | 'history'
  | 'stats'
  | 'templates'
  | 'library'
  | 'data'
  | 'account'
  | 'tools'
  | 'pr'
  | 'heatmap'
  | 'body';

export type LibraryExercise = { name: string; group: string; custom?: boolean };
export type TemplateExercise = { name: string; sets: number };
export type WorkoutTemplate = { id: string; name: string; exercises: TemplateExercise[] };

export type SetData = {
  id: number;
  weight: string;
  reps: string;
  rest: string;
  rpe: string;
};

export type Exercise = {
  id: number;
  name: string;
  sets: SetData[];
};

export type WorkoutSession = {
  id: string;
  name: string;
  date: string;
  durationSeconds: number;
  exercises: Exercise[];
};

export type ExercisePoint = { date: string; maxWeight: number; volume: number };
export type ExerciseStat = {
  name: string;
  sessionsCount: number;
  totalSets: number;
  totalVolume: number;
  maxWeight: number;
  maxWeightReps: number;
  bestSetVolume: number;
  points: ExercisePoint[];
};
