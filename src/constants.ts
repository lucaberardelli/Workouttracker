import type { LibraryExercise, UserPreferences } from './types';

export const STORAGE_KEY = '@workout_tracker_pro_sessions_v1';
export const CUSTOM_EXERCISES_KEY = '@workout_tracker_pro_custom_exercises_v1';
export const TEMPLATES_KEY = '@workout_tracker_pro_templates_v1';
export const BODY_METRICS_KEY = '@workout_tracker_pro_body_metrics_v1';
export const WORKOUT_DRAFT_KEY = '@workout_tracker_pro_active_draft_v1';
export const PREFERENCES_KEY = '@workout_tracker_pro_preferences_v1';
export const SOCIAL_KEY = '@workout_tracker_pro_social_v1';
export const FEEDBACK_KEY = '@workout_tracker_pro_feedback_v1';

export const SCHEMA_VERSION_KEY = '@workout_tracker_pro_schema_version';
export const PRE_MIGRATION_BACKUP_KEY = '@workout_tracker_pro_sessions_backup_pre_v2';
export const CORRUPT_BACKUP_KEY = '@workout_tracker_pro_sessions_corrupt_backup';

export const GROUPS = ['Petto', 'Schiena', 'Gambe', 'Spalle', 'Braccia', 'Core', 'Altro'];

export const EQUIPMENT_OPTIONS = [
  'Bilanciere',
  'Manubri',
  'Cavi',
  'Macchina',
  'Corpo libero',
  'Kettlebell',
  'Altro',
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  themeId: 'emerald',
  appearance: 'dark',
  soundPreset: 'beep',
  hapticsEnabled: true,
  language: 'it',
  unit: 'kg',
  fontScale: 'normal',
  onboardingDone: true, // Non invasivo per utenti esistenti; apribile in 1 tap dalle Impostazioni o da Home
  targetRpe: 8,
  liveNotificationsEnabled: true,
  weeklyGoalDays: 4,
  exerciseRestOverrides: {},
  trialStartedAt: null,
  trialDays: 14,
};

export const DEFAULT_EXERCISES: LibraryExercise[] = [
  { name: 'Panca piana', group: 'Petto', equipment: 'Bilanciere', defaultRestSeconds: 120, muscles: ['Gran pettorale', 'Tricipiti', 'Deltoide anteriore'] },
  { name: 'Panca inclinata', group: 'Petto', equipment: 'Bilanciere', defaultRestSeconds: 120, muscles: ['Petto alto', 'Deltoide anteriore', 'Tricipiti'] },
  { name: 'Panca declinata', group: 'Petto', equipment: 'Bilanciere', defaultRestSeconds: 120, muscles: ['Petto basso', 'Tricipiti'] },
  { name: 'Distensioni manubri', group: 'Petto', equipment: 'Manubri', defaultRestSeconds: 90, muscles: ['Gran pettorale', 'Stabilizzatori spalla'] },
  { name: 'Croci ai cavi', group: 'Petto', equipment: 'Cavi', defaultRestSeconds: 60, muscles: ['Gran pettorale'] },
  { name: 'Chest press', group: 'Petto', equipment: 'Macchina', defaultRestSeconds: 90, muscles: ['Gran pettorale', 'Tricipiti'] },
  { name: 'Piegamenti', group: 'Petto', equipment: 'Corpo libero', defaultRestSeconds: 60, muscles: ['Gran pettorale', 'Core', 'Tricipiti'] },
  { name: 'Lat machine', group: 'Schiena', equipment: 'Cavi', defaultRestSeconds: 90, muscles: ['Gran dorsale', 'Bicipiti'] },
  { name: 'Trazioni alla sbarra', group: 'Schiena', equipment: 'Corpo libero', defaultRestSeconds: 150, muscles: ['Gran dorsale', 'Bicipiti', 'Trapezio'] },
  { name: 'Rematore con bilanciere', group: 'Schiena', equipment: 'Bilanciere', defaultRestSeconds: 120, muscles: ['Dorsali', 'Romboidi', 'Lombari'] },
  { name: 'Rematore con manubrio', group: 'Schiena', equipment: 'Manubri', defaultRestSeconds: 90, muscles: ['Gran dorsale', 'Romboidi'] },
  { name: 'Pulley basso', group: 'Schiena', equipment: 'Cavi', defaultRestSeconds: 90, muscles: ['Dorso centrale', 'Bicipiti'] },
  { name: 'Stacco da terra', group: 'Schiena', equipment: 'Bilanciere', defaultRestSeconds: 180, muscles: ['Catena posteriore', 'Glutei', 'Dorsali', 'Femorali'] },
  { name: 'Squat', group: 'Gambe', equipment: 'Bilanciere', defaultRestSeconds: 180, muscles: ['Quadricipiti', 'Glutei', 'Core'] },
  { name: 'Leg press', group: 'Gambe', equipment: 'Macchina', defaultRestSeconds: 120, muscles: ['Quadricipiti', 'Glutei'] },
  { name: 'Affondi', group: 'Gambe', equipment: 'Manubri', defaultRestSeconds: 90, muscles: ['Quadricipiti', 'Glutei'] },
  { name: 'Leg extension', group: 'Gambe', equipment: 'Macchina', defaultRestSeconds: 60, muscles: ['Quadricipiti'] },
  { name: 'Leg curl', group: 'Gambe', equipment: 'Macchina', defaultRestSeconds: 60, muscles: ['Femorali'] },
  { name: 'Stacco rumeno', group: 'Gambe', equipment: 'Bilanciere', defaultRestSeconds: 150, muscles: ['Femorali', 'Glutei', 'Lombari'] },
  { name: 'Hip thrust', group: 'Gambe', equipment: 'Bilanciere', defaultRestSeconds: 120, muscles: ['Glutei', 'Femorali'] },
  { name: 'Calf raise', group: 'Gambe', equipment: 'Macchina', defaultRestSeconds: 60, muscles: ['Polpacci'] },
  { name: 'Military press', group: 'Spalle', equipment: 'Bilanciere', defaultRestSeconds: 120, muscles: ['Deltoidi', 'Tricipiti', 'Core'] },
  { name: 'Lento avanti manubri', group: 'Spalle', equipment: 'Manubri', defaultRestSeconds: 90, muscles: ['Deltoidi', 'Tricipiti'] },
  { name: 'Alzate laterali', group: 'Spalle', equipment: 'Manubri', defaultRestSeconds: 60, muscles: ['Deltoide laterale'] },
  { name: 'Alzate posteriori', group: 'Spalle', equipment: 'Manubri', defaultRestSeconds: 60, muscles: ['Deltoide posteriore'] },
  { name: 'Face pull', group: 'Spalle', equipment: 'Cavi', defaultRestSeconds: 60, muscles: ['Deltoide posteriore', 'Extrarotatori'] },
  { name: 'Arnold press', group: 'Spalle', equipment: 'Manubri', defaultRestSeconds: 90, muscles: ['Deltoidi'] },
  { name: 'Curl manubri', group: 'Braccia', equipment: 'Manubri', defaultRestSeconds: 60, muscles: ['Bicipiti'] },
  { name: 'Curl bilanciere', group: 'Braccia', equipment: 'Bilanciere', defaultRestSeconds: 90, muscles: ['Bicipiti'] },
  { name: 'Curl a martello', group: 'Braccia', equipment: 'Manubri', defaultRestSeconds: 60, muscles: ['Brachiale', 'Bicipiti', 'Avambracci'] },
  { name: 'French press', group: 'Braccia', equipment: 'Bilanciere', defaultRestSeconds: 90, muscles: ['Tricipiti'] },
  { name: 'Push down ai cavi', group: 'Braccia', equipment: 'Cavi', defaultRestSeconds: 60, muscles: ['Tricipiti'] },
  { name: 'Dip alle parallele', group: 'Braccia', equipment: 'Corpo libero', defaultRestSeconds: 120, muscles: ['Tricipiti', 'Petto basso'] },
  { name: 'Crunch', group: 'Core', equipment: 'Corpo libero', defaultRestSeconds: 45, muscles: ['Retto addominale'] },
  { name: 'Plank', group: 'Core', equipment: 'Corpo libero', defaultRestSeconds: 60, muscles: ['Core profondo'] },
  { name: 'Sollevamento gambe', group: 'Core', equipment: 'Corpo libero', defaultRestSeconds: 60, muscles: ['Addome basso'] },
  { name: 'Russian twist', group: 'Core', equipment: 'Corpo libero', defaultRestSeconds: 45, muscles: ['Obliqui'] },
  { name: 'Ab wheel', group: 'Core', equipment: 'Altro', defaultRestSeconds: 60, muscles: ['Core completo'] },
];
