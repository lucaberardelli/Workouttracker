import type { LibraryExercise, WorkoutSession, WorkoutTemplate } from '../types';

// Logica di sincronizzazione (senza rete): confronta i dati del dispositivo con quelli del cloud.
// Conflitti: vince la modifica più recente. Le eliminazioni diventano "lapidi" (deleted = true),
// così si propagano anche agli altri dispositivi.

export type MetaEntry = { hash: string; updatedAt: number; deleted: boolean; dirty: boolean };
export type CollectionMeta = Record<string, MetaEntry>;
export type RemoteRow<T> = { key: string; data: T | null; updatedAt: number; deleted: boolean };

export type TableName = 'workout_sessions' | 'workout_templates' | 'custom_exercises';

export type SyncState = {
  sessions: WorkoutSession[];
  templates: WorkoutTemplate[];
  customExercises: LibraryExercise[];
};
export type SyncMeta = {
  sessions: CollectionMeta;
  templates: CollectionMeta;
  customExercises: CollectionMeta;
};
export type RemoteData = {
  sessions: RemoteRow<WorkoutSession>[];
  templates: RemoteRow<WorkoutTemplate>[];
  customExercises: RemoteRow<LibraryExercise>[];
};

// Versione locale sostituita da una modifica più recente arrivata dal cloud (la conserviamo).
export type ConflictEntry = {
  collection: 'sessions' | 'templates' | 'customExercises';
  key: string;
  data: unknown;
};

export interface RemoteStore {
  fetchAll<T>(table: TableName): Promise<RemoteRow<T>[]>;
  upsertRows<T>(table: TableName, rows: RemoteRow<T>[]): Promise<void>;
}

export const emptyMeta = (): SyncMeta => ({ sessions: {}, templates: {}, customExercises: {} });

export const customExerciseKey = (e: LibraryExercise): string =>
  e.name.trim().toLocaleLowerCase('it-IT');

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  const obj = value as Record<string, unknown>;
  return '{' + Object.keys(obj)
    .filter(k => obj[k] !== undefined)
    .sort()
    .map(k => JSON.stringify(k) + ':' + stableStringify(obj[k]))
    .join(',') + '}';
}

// Impronta del contenuto (l’ordine delle chiavi non conta): serve a capire se un dato è cambiato.
export function hashOf(value: unknown): string {
  const str = stableStringify(value);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

// Registra le modifiche fatte in locale (nuovi dati, dati cambiati, dati eliminati).
function stampCollection<T>(
  local: T[], meta: CollectionMeta, getKey: (item: T) => string, now: number
): { meta: CollectionMeta; changed: boolean } {
  const next: CollectionMeta = {};
  let changed = false;
  const byKey = new Map<string, T>();
  local.forEach(item => byKey.set(getKey(item), item));
  const keys = new Set<string>([...Array.from(byKey.keys()), ...Object.keys(meta)]);

  keys.forEach(key => {
    const item = byKey.get(key);
    const m = meta[key];
    if (item !== undefined) {
      const hash = hashOf(item);
      if (!m || m.deleted || m.hash !== hash) {
        next[key] = { hash, updatedAt: now, deleted: false, dirty: true };
        changed = true;
      } else {
        next[key] = m;
      }
    } else if (m) {
      if (m.deleted) {
        next[key] = m;
      } else {
        next[key] = { hash: m.hash, updatedAt: now, deleted: true, dirty: true };
        changed = true;
      }
    }
  });
  return { meta: next, changed };
}

export function detectLocalChanges(
  state: SyncState, meta: SyncMeta, now: number
): { meta: SyncMeta; changed: boolean } {
  const s = stampCollection(state.sessions, meta.sessions, x => x.id, now);
  const t = stampCollection(state.templates, meta.templates, x => x.id, now);
  const c = stampCollection(state.customExercises, meta.customExercises, customExerciseKey, now);
  return {
    meta: { sessions: s.meta, templates: t.meta, customExercises: c.meta },
    changed: s.changed || t.changed || c.changed,
  };
}

type MergeResult<T> = {
  items: T[];
  meta: CollectionMeta;
  toPush: RemoteRow<T>[];
  changedLocal: boolean;
  overwritten: { key: string; data: T }[];
};

function mergeCollection<T>(
  local: T[],
  metaIn: CollectionMeta,
  remote: RemoteRow<T>[],
  getKey: (item: T) => string,
  now: number,
  sortItems?: (a: T, b: T) => number
): MergeResult<T> {
  const meta = stampCollection(local, metaIn, getKey, now).meta;
  const localByKey = new Map<string, T>();
  local.forEach(item => localByKey.set(getKey(item), item));
  const remoteByKey = new Map<string, RemoteRow<T>>();
  remote.forEach(r => remoteByKey.set(r.key, r));

  const items = new Map<string, T>(localByKey);
  const nextMeta: CollectionMeta = { ...meta };
  const toPush: RemoteRow<T>[] = [];
  const overwritten: { key: string; data: T }[] = [];
  let changedLocal = false;

  const keys = new Set<string>([...Object.keys(meta), ...Array.from(remoteByKey.keys())]);
  keys.forEach(key => {
    const lm = meta[key];
    const r = remoteByKey.get(key);

    if (r && (!lm || r.updatedAt > lm.updatedAt)) {
      // Il cloud è più recente (o il dato è nuovo per questo dispositivo): lo applichiamo.
      // Se qui c'era una modifica non ancora inviata, la versione locale viene conservata a parte.
      if (lm && lm.dirty && !lm.deleted) {
        const mine = localByKey.get(key);
        if (mine !== undefined && (r.deleted || r.data === null || hashOf(mine) !== hashOf(r.data))) {
          overwritten.push({ key, data: mine });
        }
      }
      if (r.deleted || r.data === null) {
        if (items.delete(key)) changedLocal = true;
        nextMeta[key] = { hash: '', updatedAt: r.updatedAt, deleted: true, dirty: false };
      } else {
        const current = localByKey.get(key);
        if (current === undefined || hashOf(current) !== hashOf(r.data)) changedLocal = true;
        items.set(key, r.data);
        nextMeta[key] = { hash: hashOf(r.data), updatedAt: r.updatedAt, deleted: false, dirty: false };
      }
    } else if (lm && lm.dirty) {
      // La versione di questo dispositivo è più recente (o il cloud non la conosce): la inviamo.
      toPush.push({
        key,
        data: lm.deleted ? null : (localByKey.get(key) as T),
        updatedAt: lm.updatedAt,
        deleted: lm.deleted,
      });
    }
  });

  let result = Array.from(items.values());
  if (sortItems) result = result.sort(sortItems);
  return { items: result, meta: nextMeta, toPush, changedLocal, overwritten };
}

const dateValue = (s: WorkoutSession): number => {
  const t = new Date(s.date).getTime();
  return Number.isFinite(t) ? t : 0;
};

export type MergePlan = {
  state: SyncState;
  meta: SyncMeta;
  push: RemoteData;
  changedLocal: boolean;
  overwritten: ConflictEntry[];
};

export function mergeAll(
  local: SyncState, meta: SyncMeta, remote: RemoteData, now: number
): MergePlan {
  const s = mergeCollection(local.sessions, meta.sessions, remote.sessions, x => x.id, now,
    (a, b) => dateValue(b) - dateValue(a));
  const t = mergeCollection(local.templates, meta.templates, remote.templates, x => x.id, now);
  const c = mergeCollection(local.customExercises, meta.customExercises, remote.customExercises,
    customExerciseKey, now);
  return {
    state: {
      sessions: s.changedLocal ? s.items : local.sessions,
      templates: t.changedLocal ? t.items : local.templates,
      customExercises: c.changedLocal ? c.items : local.customExercises,
    },
    meta: { sessions: s.meta, templates: t.meta, customExercises: c.meta },
    push: { sessions: s.toPush, templates: t.toPush, customExercises: c.toPush },
    changedLocal: s.changedLocal || t.changedLocal || c.changedLocal,
    overwritten: [
      ...s.overwritten.map(o => ({ collection: 'sessions' as const, key: o.key, data: o.data })),
      ...t.overwritten.map(o => ({ collection: 'templates' as const, key: o.key, data: o.data })),
      ...c.overwritten.map(o => ({ collection: 'customExercises' as const, key: o.key, data: o.data })),
    ],
  };
}

// Quante modifiche locali non sono ancora state inviate al cloud.
export function countPending(meta: SyncMeta): number {
  return [meta.sessions, meta.templates, meta.customExercises].reduce(
    (n, collection) => n + Object.values(collection).filter(e => e.dirty).length, 0
  );
}

// Attesa prima di riprovare dopo un errore: 5 s, 15 s, 45 s, 2 min, poi ogni 5 min.
export function retryDelayMs(attempt: number): number {
  const steps = [5000, 15000, 45000, 120000, 300000];
  return steps[Math.min(Math.max(attempt, 0), steps.length - 1)];
}

export async function fetchRemoteData(remote: RemoteStore): Promise<RemoteData> {
  const [sessions, templates, customExercises] = await Promise.all([
    remote.fetchAll<WorkoutSession>('workout_sessions'),
    remote.fetchAll<WorkoutTemplate>('workout_templates'),
    remote.fetchAll<LibraryExercise>('custom_exercises'),
  ]);
  return { sessions, templates, customExercises };
}

export async function pushChanges(remote: RemoteStore, push: RemoteData): Promise<void> {
  if (push.sessions.length) await remote.upsertRows('workout_sessions', push.sessions);
  if (push.templates.length) await remote.upsertRows('workout_templates', push.templates);
  if (push.customExercises.length) await remote.upsertRows('custom_exercises', push.customExercises);
}

function markCollectionPushed<T>(meta: CollectionMeta, pushed: RemoteRow<T>[]): CollectionMeta {
  const next: CollectionMeta = { ...meta };
  pushed.forEach(row => {
    const m = next[row.key];
    // Se nel frattempo il dato è stato modificato di nuovo, resta da inviare.
    if (m && m.updatedAt === row.updatedAt) next[row.key] = { ...m, dirty: false };
  });
  return next;
}

export function markPushed(meta: SyncMeta, push: RemoteData): SyncMeta {
  return {
    sessions: markCollectionPushed(meta.sessions, push.sessions),
    templates: markCollectionPushed(meta.templates, push.templates),
    customExercises: markCollectionPushed(meta.customExercises, push.customExercises),
  };
}
