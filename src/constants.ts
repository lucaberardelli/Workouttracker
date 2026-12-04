import type { LibraryExercise } from './types';

export const STORAGE_KEY = '@workout_tracker_pro_sessions_v1';
export const CUSTOM_EXERCISES_KEY = '@workout_tracker_pro_custom_exercises_v1';
export const TEMPLATES_KEY = '@workout_tracker_pro_templates_v1';
export const BODY_METRICS_KEY = '@workout_tracker_pro_body_metrics_v1';
export const WORKOUT_DRAFT_KEY = '@workout_tracker_pro_active_draft_v1';

export const SCHEMA_VERSION_KEY = '@workout_tracker_pro_schema_version';
export const PRE_MIGRATION_BACKUP_KEY = '@workout_tracker_pro_sessions_backup_pre_v2';
export const CORRUPT_BACKUP_KEY = '@workout_tracker_pro_sessions_corrupt_backup';

export const GROUPS = ['Petto', 'Schiena', 'Gambe', 'Spalle', 'Braccia', 'Core', 'Altro'];

export const DEFAULT_EXERCISES: LibraryExercise[] = [
  { name: 'Panca piana', group: 'Petto' },
  { name: 'Panca inclinata', group: 'Petto' },
  { name: 'Panca declinata', group: 'Petto' },
  { name: 'Distensioni manubri', group: 'Petto' },
  { name: 'Croci ai cavi', group: 'Petto' },
  { name: 'Chest press', group: 'Petto' },
  { name: 'Piegamenti', group: 'Petto' },
  { name: 'Lat machine', group: 'Schiena' },
  { name: 'Trazioni alla sbarra', group: 'Schiena' },
  { name: 'Rematore con bilanciere', group: 'Schiena' },
  { name: 'Rematore con manubrio', group: 'Schiena' },
  { name: 'Pulley basso', group: 'Schiena' },
  { name: 'Stacco da terra', group: 'Schiena' },
  { name: 'Squat', group: 'Gambe' },
  { name: 'Leg press', group: 'Gambe' },
  { name: 'Affondi', group: 'Gambe' },
  { name: 'Leg extension', group: 'Gambe' },
  { name: 'Leg curl', group: 'Gambe' },
  { name: 'Stacco rumeno', group: 'Gambe' },
  { name: 'Hip thrust', group: 'Gambe' },
  { name: 'Calf raise', group: 'Gambe' },
  { name: 'Military press', group: 'Spalle' },
  { name: 'Lento avanti manubri', group: 'Spalle' },
  { name: 'Alzate laterali', group: 'Spalle' },
  { name: 'Alzate posteriori', group: 'Spalle' },
  { name: 'Face pull', group: 'Spalle' },
  { name: 'Arnold press', group: 'Spalle' },
  { name: 'Curl manubri', group: 'Braccia' },
  { name: 'Curl bilanciere', group: 'Braccia' },
  { name: 'Curl a martello', group: 'Braccia' },
  { name: 'French press', group: 'Braccia' },
  { name: 'Push down ai cavi', group: 'Braccia' },
  { name: 'Dip alle parallele', group: 'Braccia' },
  { name: 'Crunch', group: 'Core' },
  { name: 'Plank', group: 'Core' },
  { name: 'Sollevamento gambe', group: 'Core' },
  { name: 'Russian twist', group: 'Core' },
  { name: 'Ab wheel', group: 'Core' },
];
