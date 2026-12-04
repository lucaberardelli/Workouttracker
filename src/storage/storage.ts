import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STORAGE_KEY, CUSTOM_EXERCISES_KEY, TEMPLATES_KEY,
  BODY_METRICS_KEY, WORKOUT_DRAFT_KEY, PREFERENCES_KEY, GOALS_KEY,
  DEFAULT_PREFERENCES,
  SCHEMA_VERSION_KEY, PRE_MIGRATION_BACKUP_KEY, CORRUPT_BACKUP_KEY,
} from '../constants';
import type {
  ActiveWorkoutDraft,
  BodyMetricEntry,
  Exercise,
  GoalRoadmapItem,
  LibraryExercise,
  SetData,
  UserPreferences,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';
import { normalizeSessions } from '../logic/sessions';
import { emptyMeta } from '../cloud/syncEngine';
import type { SyncMeta } from '../cloud/syncEngine';

// Unico punto dell’app che parla con AsyncStorage.
// In futuro (Supabase / sincronizzazione) basterà cambiare questo file.

// Versione del formato dei dati salvati. Quando il formato cambia, aumenta questo numero
// e aggiungi il passaggio corrispondente in migrate().
export const CURRENT_SCHEMA_VERSION = 2;

export type LoadedData = {
  sessions: WorkoutSession[];
  customExercises: LibraryExercise[];
  templates: WorkoutTemplate[];
  bodyMetrics: BodyMetricEntry[];
  goals: GoalRoadmapItem[];
  workoutDraft: ActiveWorkoutDraft | null;
  preferences: UserPreferences;
  sessionsError: boolean;
};

// Aggiornamento dei dati salvati: prima di toccare qualcosa si conserva una copia dell’originale.
async function migrate(): Promise<void> {
  const storedVersion = Number(await AsyncStorage.getItem(SCHEMA_VERSION_KEY)) || 0;
  if (storedVersion >= CURRENT_SCHEMA_VERSION) return;

  // Dalla versione 0/1 alla 2: i dati vengono ripuliti e salvati in formato sicuro.
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw) {
    const existingBackup = await AsyncStorage.getItem(PRE_MIGRATION_BACKUP_KEY);
    if (!existingBackup) {
      await AsyncStorage.setItem(PRE_MIGRATION_BACKUP_KEY, raw);
    }
    try {
      const cleaned = normalizeSessions(JSON.parse(raw));
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    } catch (error) {
      // Dati illeggibili: non si segna la migrazione come fatta, si riprova al prossimo avvio.
      console.error('Migrazione dati non riuscita:', error);
      return;
    }
  }
  await AsyncStorage.setItem(SCHEMA_VERSION_KEY, String(CURRENT_SCHEMA_VERSION));
}

async function loadSessions(): Promise<WorkoutSession[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return normalizeSessions(JSON.parse(raw));
  } catch (error) {
    // Dati illeggibili: li conserviamo prima che un nuovo salvataggio li sovrascriva.
    try {
      await AsyncStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    } catch (backupError) {
      console.error('Copia di sicurezza non riuscita:', backupError);
    }
    throw error;
  }
}

async function loadCustomExercises(): Promise<LibraryExercise[]> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_EXERCISES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(e => !!e && typeof e.name === 'string' && typeof e.group === 'string')
      .map(e => ({
        name: String(e.name),
        group: String(e.group),
        custom: true,
        equipment: typeof e.equipment === 'string' ? e.equipment : undefined,
        trackingMode:
          e.trackingMode === 'weight' ||
          e.trackingMode === 'bodyweight_reps' ||
          e.trackingMode === 'bodyweight_weighted' ||
          e.trackingMode === 'bodyweight_time'
            ? e.trackingMode
            : undefined,
        isCompound: typeof e.isCompound === 'boolean' ? e.isCompound : undefined,
        defaultRestSeconds:
          typeof e.defaultRestSeconds === 'number' && e.defaultRestSeconds > 0
            ? e.defaultRestSeconds
            : undefined,
        mediaUrl: typeof e.mediaUrl === 'string' ? e.mediaUrl : undefined,
        defaultNotes: typeof e.defaultNotes === 'string' ? e.defaultNotes : undefined,
      }));
  } catch (error) {
    console.error('Errore nel caricamento degli esercizi personalizzati:', error);
    return [];
  }
}

async function loadTemplates(): Promise<WorkoutTemplate[]> {
  try {
    const raw = await AsyncStorage.getItem(TEMPLATES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(t => !!t && typeof t.id === 'string' && typeof t.name === 'string' && Array.isArray(t.exercises))
      .map(t => ({
        id: String(t.id),
        name: String(t.name),
        exercises: (t.exercises as unknown[])
          .filter((e): e is { name: string; sets?: unknown } =>
            !!e && typeof (e as { name?: unknown }).name === 'string')
          .map(e => ({ name: e.name, sets: Math.max(1, Number(e.sets) || 1) })),
      }));
  } catch (error) {
    console.error('Errore nel caricamento delle schede:', error);
    return [];
  }
}

export function normalizeBodyMetrics(raw: unknown): BodyMetricEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(item => !!item && typeof item === 'object')
    .map((item, idx) => {
      const m = item as Partial<BodyMetricEntry>;
      return {
        id: typeof m.id === 'string' && m.id ? m.id : `metric-${idx}`,
        date: typeof m.date === 'string' && m.date ? m.date : new Date().toISOString(),
        weight: String(m.weight ?? ''),
        bodyFat: String(m.bodyFat ?? ''),
        waist: String(m.waist ?? ''),
        arms: typeof m.arms === 'string' ? m.arms : '',
        thighs: typeof m.thighs === 'string' ? m.thighs : '',
      };
    });
}

async function loadBodyMetrics(): Promise<BodyMetricEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(BODY_METRICS_KEY);
    if (!raw) return [];
    return normalizeBodyMetrics(JSON.parse(raw));
  } catch (error) {
    console.error('Errore nel caricamento delle misure corporee:', error);
    return [];
  }
}

async function loadWorkoutDraft(): Promise<ActiveWorkoutDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(WORKOUT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveWorkoutDraft>;
    if (!parsed || typeof parsed !== 'object') return null;
    const rawExercises = Array.isArray(parsed.exercises) ? parsed.exercises : [];
    const exercises: Exercise[] = rawExercises.map((rawEx, exIdx) => {
      const ex = (rawEx ?? {}) as Partial<Exercise>;
      const rawSets = Array.isArray(ex.sets) ? ex.sets : [];
      return {
        id: typeof ex.id === 'number' ? ex.id : exIdx + 1,
        name: typeof ex.name === 'string' && ex.name ? ex.name : 'Esercizio',
        notes: typeof ex.notes === 'string' ? ex.notes : undefined,
        voiceNotes: Array.isArray(ex.voiceNotes) ? ex.voiceNotes : undefined,
        sets: rawSets.map((rawSet, setIdx) => {
          const st = (rawSet ?? {}) as Partial<SetData>;
          return {
            id: typeof st.id === 'number' ? st.id : (exIdx + 1) * 100 + setIdx,
            weight: String(st.weight ?? ''),
            reps: String(st.reps ?? ''),
            durationSec: st.durationSec !== undefined ? String(st.durationSec) : '',
            rest: String(st.rest ?? '90'),
            rpe: String(st.rpe ?? ''),
            completed: Boolean(st.completed),
            toFailure: Boolean(st.toFailure),
          };
        }),
      };
    });
    if (exercises.length === 0 && !parsed.startedAt && !parsed.editingSessionId) {
      return null;
    }
    return {
      workoutName: typeof parsed.workoutName === 'string' && parsed.workoutName ? parsed.workoutName : 'Allenamento',
      exercises,
      nextId: typeof parsed.nextId === 'number' && parsed.nextId > 0 ? parsed.nextId : exercises.length + 1,
      startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
      editingSessionId: typeof parsed.editingSessionId === 'string' ? parsed.editingSessionId : null,
      defaultRestSeconds: typeof parsed.defaultRestSeconds === 'number' && parsed.defaultRestSeconds > 0 ? parsed.defaultRestSeconds : 90,
      restSecondsTotal: typeof parsed.restSecondsTotal === 'number' ? parsed.restSecondsTotal : 0,
      templateId: typeof parsed.templateId === 'string' ? parsed.templateId : null,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
    };
  } catch (error) {
    console.error('Errore nel caricamento della bozza allenamento:', error);
    return null;
  }
}

async function loadPreferences(): Promise<UserPreferences> {
  try {
    const raw = await AsyncStorage.getItem(PREFERENCES_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...(parsed ?? {}),
      exerciseRestOverrides: {
        ...DEFAULT_PREFERENCES.exerciseRestOverrides,
        ...(parsed?.exerciseRestOverrides ?? {}),
      },
    };
  } catch (error) {
    console.error('Errore nel caricamento delle preferenze:', error);
    return DEFAULT_PREFERENCES;
  }
}

export async function savePreferences(prefs: UserPreferences): Promise<void> {
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
}

async function loadGoals(): Promise<GoalRoadmapItem[]> {
  try {
    const raw = await AsyncStorage.getItem(GOALS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(g => !!g && typeof g === 'object' && typeof (g as { exerciseName?: unknown }).exerciseName === 'string')
      .map((g, idx) => {
        const item = g as Partial<GoalRoadmapItem>;
        return {
          id: typeof item.id === 'string' && item.id ? item.id : `goal-${idx}`,
          exerciseName: String(item.exerciseName),
          metric:
            item.metric === 'weight' ||
            item.metric === 'reps' ||
            item.metric === 'duration' ||
            item.metric === 'added_weight'
              ? item.metric
              : 'weight',
          targetValue: Number(item.targetValue) || 100,
          stepSize: Number(item.stepSize) || 2.5,
          createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        };
      });
  } catch (error) {
    console.error('Errore nel caricamento degli obiettivi:', error);
    return [];
  }
}

export async function saveGoals(list: GoalRoadmapItem[]): Promise<void> {
  await AsyncStorage.setItem(GOALS_KEY, JSON.stringify(list));
}

export async function loadAllData(): Promise<LoadedData> {
  try {
    await migrate();
  } catch (error) {
    console.error('Errore durante l’aggiornamento dei dati:', error);
  }

  let sessions: WorkoutSession[] = [];
  let sessionsError = false;
  try {
    sessions = await loadSessions();
  } catch (error) {
    console.error('Errore nel caricamento degli allenamenti:', error);
    sessionsError = true;
  }
  const customExercises = await loadCustomExercises();
  const templates = await loadTemplates();
  const bodyMetrics = await loadBodyMetrics();
  const goals = await loadGoals();
  const workoutDraft = await loadWorkoutDraft();
  const preferences = await loadPreferences();
  return {
    sessions,
    customExercises,
    templates,
    bodyMetrics,
    goals,
    workoutDraft,
    preferences,
    sessionsError,
  };
}

export async function saveSessions(list: WorkoutSession[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export async function saveCustomExercises(list: LibraryExercise[]): Promise<void> {
  await AsyncStorage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(list));
}

export async function saveTemplates(list: WorkoutTemplate[]): Promise<void> {
  await AsyncStorage.setItem(TEMPLATES_KEY, JSON.stringify(list));
}

export async function saveBodyMetrics(list: BodyMetricEntry[]): Promise<void> {
  await AsyncStorage.setItem(BODY_METRICS_KEY, JSON.stringify(list));
}

export async function saveWorkoutDraft(draft: ActiveWorkoutDraft | null): Promise<void> {
  if (!draft) {
    await AsyncStorage.removeItem(WORKOUT_DRAFT_KEY);
    return;
  }
  await AsyncStorage.setItem(WORKOUT_DRAFT_KEY, JSON.stringify(draft));
}

// Cancella tutto, comprese le copie di sicurezza.
export async function clearAllData(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(STORAGE_KEY),
    AsyncStorage.removeItem(CUSTOM_EXERCISES_KEY),
    AsyncStorage.removeItem(TEMPLATES_KEY),
    AsyncStorage.removeItem(BODY_METRICS_KEY),
    AsyncStorage.removeItem(GOALS_KEY),
    AsyncStorage.removeItem(WORKOUT_DRAFT_KEY),
    AsyncStorage.removeItem(SCHEMA_VERSION_KEY),
    AsyncStorage.removeItem(PRE_MIGRATION_BACKUP_KEY),
    AsyncStorage.removeItem(CORRUPT_BACKUP_KEY),
  ]);
}

// ---- Stato della sincronizzazione (per account) ----
const SYNC_META_PREFIX = '@workout_tracker_pro_sync_meta_';
const LAST_USER_KEY = '@workout_tracker_pro_last_user_id';

export async function loadSyncMeta(userId: string): Promise<SyncMeta> {
  try {
    const raw = await AsyncStorage.getItem(SYNC_META_PREFIX + userId);
    if (!raw) return emptyMeta();
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.sessions === 'object' && typeof parsed.templates === 'object'
      && typeof parsed.customExercises === 'object') {
      return parsed as SyncMeta;
    }
  } catch (error) {
    console.error('Errore lettura stato sincronizzazione:', error);
  }
  return emptyMeta();
}

export async function saveSyncMeta(userId: string, meta: SyncMeta): Promise<void> {
  await AsyncStorage.setItem(SYNC_META_PREFIX + userId, JSON.stringify(meta));
}

export async function clearSyncMeta(userId: string): Promise<void> {
  await AsyncStorage.removeItem(SYNC_META_PREFIX + userId);
}

// Ricorda a quale account appartengono i dati di questo dispositivo.
export async function getLastUserId(): Promise<string | null> {
  return AsyncStorage.getItem(LAST_USER_KEY);
}

export async function setLastUserId(userId: string): Promise<void> {
  await AsyncStorage.setItem(LAST_USER_KEY, userId);
}

// ---- Versioni sostituite durante la sincronizzazione (copia di sicurezza) ----
const CONFLICTS_PREFIX = '@workout_tracker_pro_conflicts_';

export type ConflictRecord = { collection: string; key: string; at: number; data: unknown };

export async function loadConflicts(userId: string): Promise<ConflictRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(CONFLICTS_PREFIX + userId);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ConflictRecord[]) : [];
  } catch (error) {
    console.error('Errore lettura versioni conservate:', error);
    return [];
  }
}

// Aggiunge le versioni sostituite (ne teniamo al massimo 100) e ritorna quante sono conservate.
export async function appendConflicts(userId: string, entries: ConflictRecord[]): Promise<number> {
  const current = await loadConflicts(userId);
  const next = [...current, ...entries].slice(-100);
  await AsyncStorage.setItem(CONFLICTS_PREFIX + userId, JSON.stringify(next));
  return next.length;
}

export async function clearConflicts(userId: string): Promise<void> {
  await AsyncStorage.removeItem(CONFLICTS_PREFIX + userId);
}

// Dimentica a quale account appartenevano i dati di questo dispositivo (dopo l'eliminazione dell'account).
export async function clearLastUserId(): Promise<void> {
  await AsyncStorage.removeItem(LAST_USER_KEY);
}
