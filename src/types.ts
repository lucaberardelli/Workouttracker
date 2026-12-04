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
  | 'body'
  | 'achievements'
  | 'wrapped'
  | 'ai_program'
  | 'social'
  | 'settings'
  | 'paywall'
  | 'about'
  | 'goals';

export type ThemeId = 'emerald' | 'cobalt' | 'amber' | 'crimson' | 'monolith';
export type AppearanceMode = 'dark' | 'light' | 'system';
export type SoundPreset = 'beep' | 'gong' | 'digital' | 'vibration';
export type LanguageCode = 'it' | 'en' | 'es' | 'fr' | 'de' | 'pt';
export type WeightUnit = 'kg' | 'lbs';
export type FontScale = 'normal' | 'large' | 'xlarge';

export type TrainingGoal = 'strength' | 'hypertrophy' | 'recomp' | 'wellness';
export type ExerciseTrackingMode =
  | 'weight'
  | 'bodyweight_reps'
  | 'bodyweight_weighted'
  | 'bodyweight_time';

export type GoalMetric = 'weight' | 'reps' | 'duration' | 'added_weight';

export type GoalRoadmapItem = {
  id: string;
  exerciseName: string;
  metric: GoalMetric;
  targetValue: number; // sempre in kg se metrica peso/zavorra, reps o secondi altrimenti
  stepSize: number; // es. 2.5 kg, 1.25 kg, 5 kg, 2 reps, 10 sec
  createdAt: string;
};

export type CompressionSummary = {
  targetMinutes: number;
  originalMinutes: number;
  compressedMinutes: number;
  removedExercises: number;
  trimmedSets: number;
  restRecalibrated: boolean;
  label: string;
};

export type UserPreferences = {
  themeId: ThemeId;
  appearance: AppearanceMode;
  soundPreset: SoundPreset;
  hapticsEnabled: boolean;
  language: LanguageCode;
  unit: WeightUnit;
  fontScale: FontScale;
  onboardingDone: boolean;
  goalOnboardingDone: boolean;
  trainingGoal: TrainingGoal;
  focusMuscles: string[];
  targetRpe: number;
  liveNotificationsEnabled: boolean;
  weeklyGoalDays: number;
  exerciseRestOverrides: Record<string, number>;
  trialStartedAt: number | null;
  trialDays: 7 | 14;
};

export type LibraryExercise = {
  name: string;
  group: string;
  custom?: boolean;
  equipment?: string;
  trackingMode?: ExerciseTrackingMode;
  isCompound?: boolean;
  defaultRestSeconds?: number;
  mediaUrl?: string;
  defaultNotes?: string;
  muscles?: string[];
};

export type TemplateExercise = { name: string; sets: number; targetReps?: string };
export type WorkoutTemplate = {
  id: string;
  name: string;
  exercises: TemplateExercise[];
  scheduleDay?: number;
};

export type VoiceNote = {
  id: string;
  createdAt: string;
  durationSec: number;
  dataUrl: string;
};

export type SetData = {
  id: number;
  weight: string;
  reps: string;
  durationSec?: string;
  rest: string;
  rpe: string;
  completed?: boolean;
  toFailure?: boolean;
};

export type Exercise = {
  id: number;
  name: string;
  sets: SetData[];
  notes?: string;
  voiceNotes?: VoiceNote[];
};

export type WorkoutSession = {
  id: string;
  name: string;
  date: string;
  durationSeconds: number;
  restSecondsTotal?: number;
  templateId?: string;
  exercises: Exercise[];
};

export type BodyMetricEntry = {
  id: string;
  date: string;
  weight: string;
  bodyFat: string;
  waist: string;
  arms?: string;
  thighs?: string;
};

export type ActiveWorkoutDraft = {
  workoutName: string;
  exercises: Exercise[];
  nextId: number;
  startedAt: number | null;
  editingSessionId: string | null;
  defaultRestSeconds: number;
  restSecondsTotal: number;
  templateId?: string | null;
  savedAt: number;
};

export type NewPRRecord = {
  exerciseName: string;
  weightKg: number;
  reps: number;
  previousWeightKg: number;
  prLabel?: string;
};

export type SessionSummary = {
  session: WorkoutSession;
  durationSeconds: number;
  restSeconds: number;
  executionSeconds: number;
  totalSets: number;
  completedSets: number;
  totalVolumeKg: number;
  bodyweightRepsTotal?: number;
  isometricSecondsTotal?: number;
  newPRs: NewPRRecord[];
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

export type SocialProfile = {
  displayName: string;
  handle: string;
  bio: string;
  avatarEmoji: string;
  isPublic: boolean;
  shareWorkouts: boolean;
  sharePRs: boolean;
  shareBadges: boolean;
};

export type SocialComment = {
  id: string;
  author: string;
  text: string;
  createdAt: string;
};

export type SocialPost = {
  id: string;
  authorName: string;
  authorEmoji: string;
  isSelf?: boolean;
  workoutName: string;
  date: string;
  volumeKg: number;
  setsCount: number;
  durationSeconds: number;
  prHighlight?: string;
  reactions: Record<string, number>;
  myReaction?: string;
  comments: SocialComment[];
};

export type SocialChallenge = {
  id: string;
  title: string;
  metric: 'workouts' | 'volume' | 'streak';
  target: number;
  unit: string;
  joined: boolean;
  participants: Array<{ name: string; score: number; isSelf?: boolean }>;
};

export type FeedbackReport = {
  id: string;
  category: 'bug' | 'feature' | 'other';
  message: string;
  createdAt: string;
  meta: Record<string, string>;
};
