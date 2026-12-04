import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import type { User } from '@supabase/supabase-js';
import { isCloudConfigured, supabase } from '../cloud/supabase';
import { subscribeToConnectivity } from '../cloud/connectivity';
import { createSupabaseRemote, deleteAllCloudRows } from '../cloud/remote';
import {
  countPending, detectLocalChanges, emptyMeta, fetchRemoteData, markPushed, mergeAll,
  pushChanges, retryDelayMs,
} from '../cloud/syncEngine';
import type { SyncMeta, SyncState } from '../cloud/syncEngine';
import * as storage from '../storage/storage';
import type { LibraryExercise, WorkoutSession, WorkoutTemplate } from '../types';
import { Alert } from '../utils/alert';

type Params = {
  sessions: WorkoutSession[];
  templates: WorkoutTemplate[];
  customExercises: LibraryExercise[];
  storageReady: boolean;
  setSessions: (v: WorkoutSession[]) => void;
  setTemplates: (v: WorkoutTemplate[]) => void;
  setCustomExercises: (v: LibraryExercise[]) => void;
  enabled: boolean; // il cloud è una funzione Premium
};

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';
export type AuthResult = { ok: boolean; message: string };

function friendlyError(error: unknown): string {
  const text = String((error as { message?: unknown })?.message ?? error ?? '');
  if (/Invalid login credentials/i.test(text)) return 'Email o password non corrette.';
  if (/Email not confirmed/i.test(text)) return 'Devi prima confermare l’email (controlla la posta).';
  if (/rate limit/i.test(text)) return 'Troppe richieste: riprova tra qualche minuto.';
  if (/already registered/i.test(text)) return 'Esiste già un account con questa email.';
  if (/network|fetch|failed to/i.test(text)) {
    return 'Non riesco a raggiungere il cloud. I dati restano sul dispositivo e verranno sincronizzati più tardi.';
  }
  return text || 'Errore sconosciuto.';
}

function confirmAsync(title: string, message: string, confirmText: string): Promise<boolean> {
  return new Promise(resolve => {
    Alert.alert(title, message, [
      { text: 'Annulla', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

const modifiche = (n: number) => `${n} ${n === 1 ? 'modifica' : 'modifiche'}`;

export function useCloudSync(params: Params) {
  const {
    sessions, templates, customExercises, storageReady,
    setSessions, setTemplates, setCustomExercises, enabled,
  } = params;

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [status, setStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [online, setOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [conflictCount, setConflictCount] = useState(0);

  const latest = useRef<SyncState>({ sessions, templates, customExercises });
  latest.current = { sessions, templates, customExercises };
  const metaRef = useRef<SyncMeta>(emptyMeta());
  const metaReady = useRef(false);
  const userRef = useRef<User | null>(null);
  const onlineRef = useRef(true);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const attemptRef = useRef(0);
  const syncing = useRef(false);
  const rerun = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncNowRef = useRef<() => Promise<void>>(async () => {});

  function setMeta(meta: SyncMeta) {
    metaRef.current = meta;
    setPendingCount(countPending(meta));
  }

  // --- sessione di accesso ---
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      userRef.current = data.session?.user ?? null;
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    }).catch(error => {
      console.error('Errore lettura sessione:', error);
      if (active) setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
      }
      userRef.current = session?.user ?? null;
      if (!session) {
        metaReady.current = false;
        setPendingCount(0);
        setConflictCount(0);
      }
      setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // --- connessione internet: quando torna, la sincronizzazione riparte da sola ---
  useEffect(() => {
    return subscribeToConnectivity(isOnline => {
      const wasOnline = onlineRef.current;
      onlineRef.current = isOnline;
      setOnline(isOnline);
      if (isOnline && !wasOnline) {
        attemptRef.current = 0;
        scheduleSync(800);
      }
    });
  }, []);

  function scheduleSync(delayMs: number) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void syncNowRef.current();
    }, delayMs);
  }

  async function syncNow(): Promise<void> {
    const client = supabase;
    const currentUser = userRef.current;
    if (!client || !currentUser || !metaReady.current) return;
    if (!onlineRef.current) return; // offline: si riprende quando torna la connessione
    if (!enabledRef.current) return; // senza Premium la sincronizzazione è sospesa
    if (syncing.current) {
      rerun.current = true;
      return;
    }
    syncing.current = true;
    setStatus('syncing');
    setSyncError(null);
    let outcome: SyncStatus = 'synced';

    try {
      const remote = createSupabaseRemote(client, currentUser.id);
      const start = latest.current;
      const remoteData = await fetchRemoteData(remote);

      const now = latest.current;
      if (now.sessions !== start.sessions || now.templates !== start.templates
        || now.customExercises !== start.customExercises) {
        // L’utente ha modificato qualcosa mentre scaricavamo: si riparte con i dati aggiornati.
        rerun.current = true;
        outcome = 'idle';
        return;
      }

      const plan = mergeAll(start, metaRef.current, remoteData, Date.now());
      setMeta(plan.meta);

      if (plan.overwritten.length > 0) {
        // Modifiche locali non inviate sostituite da versioni più recenti: le conserviamo.
        const total = await storage.appendConflicts(
          currentUser.id,
          plan.overwritten.map(o => ({ ...o, at: Date.now() }))
        );
        setConflictCount(total);
      }

      if (plan.changedLocal) {
        await Promise.all([
          storage.saveSessions(plan.state.sessions),
          storage.saveTemplates(plan.state.templates),
          storage.saveCustomExercises(plan.state.customExercises),
        ]);
        setSessions(plan.state.sessions);
        setTemplates(plan.state.templates);
        setCustomExercises(plan.state.customExercises);
      }
      await storage.saveSyncMeta(currentUser.id, metaRef.current);

      await pushChanges(remote, plan.push);
      setMeta(markPushed(metaRef.current, plan.push));
      await storage.saveSyncMeta(currentUser.id, metaRef.current);
      attemptRef.current = 0;
      setLastSyncAt(Date.now());
    } catch (error) {
      console.error('Errore di sincronizzazione:', error);
      outcome = 'error';
      setSyncError(friendlyError(error));
      // Nuovo tentativo automatico con attesa crescente.
      scheduleSync(retryDelayMs(attemptRef.current));
      attemptRef.current += 1;
    } finally {
      syncing.current = false;
      setStatus(outcome);
      if (rerun.current) {
        rerun.current = false;
        scheduleSync(500);
      }
    }
  }
  syncNowRef.current = syncNow;

  // --- all’accesso: controllo dell’account e prima sincronizzazione ---
  useEffect(() => {
    if (!user || !storageReady || !supabase) return;
    let cancelled = false;

    async function start(currentUser: User) {
      try {
        const lastUserId = await storage.getLastUserId();
        if (lastUserId && lastUserId !== currentUser.id) {
          const otherMeta = await storage.loadSyncMeta(lastUserId);
          const lost = countPending(otherMeta);
          const ok = await confirmAsync(
            'Dati di un altro account',
            'Su questo dispositivo ci sono dati di un altro account. Per continuare verranno rimossi da questo dispositivo (restano nel cloud di quell’account).'
              + (lost > 0
                ? ` Attenzione: ${modifiche(lost)} di quell’account non ${lost === 1 ? 'è stata' : 'sono state'} ancora sincronizzat${lost === 1 ? 'a' : 'e'} e andrebbero perse.`
                : ''),
            'Continua'
          );
          if (!ok) {
            await supabase?.auth.signOut();
            return;
          }
          await storage.clearAllData();
          await storage.clearConflicts(lastUserId);
          setSessions([]);
          setTemplates([]);
          setCustomExercises([]);
        }
        await storage.setLastUserId(currentUser.id);
        const meta = await storage.loadSyncMeta(currentUser.id);
        if (cancelled) return;
        setMeta(meta);
        setConflictCount((await storage.loadConflicts(currentUser.id)).length);
        metaReady.current = true;
        await syncNowRef.current();
      } catch (error) {
        console.error('Errore avvio sincronizzazione:', error);
        setStatus('error');
        setSyncError(friendlyError(error));
      }
    }

    void start(user);
    return () => {
      cancelled = true;
    };
  }, [user?.id, storageReady]);

  // --- ad ogni modifica locale: registra l’ora della modifica e programma la sincronizzazione ---
  useEffect(() => {
    if (!user || !metaReady.current) return;
    const result = detectLocalChanges(latest.current, metaRef.current, Date.now());
    if (result.changed) {
      setMeta(result.meta);
      void storage.saveSyncMeta(user.id, result.meta).catch(error =>
        console.error('Errore salvataggio stato sincronizzazione:', error));
      scheduleSync(2500);
    }
  }, [sessions, templates, customExercises]);

  // --- quando l’app torna in primo piano ---
  useEffect(() => {
    if (!user) return;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') scheduleSync(300);
    });
    return () => {
      sub.remove();
    };
  }, [user?.id]);

  // --- quando Premium si attiva, la sincronizzazione riparte ---
  useEffect(() => {
    if (enabled && user) scheduleSync(500);
  }, [enabled]);

  // --- azioni usate dall’interfaccia ---
  async function signIn(email: string, password: string): Promise<AuthResult> {
    if (!supabase) return { ok: false, message: 'Il cloud non è configurato.' };
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false, message: friendlyError(error) };
    return { ok: true, message: 'Accesso eseguito.' };
  }

  async function signUp(email: string, password: string): Promise<AuthResult> {
    if (!supabase) return { ok: false, message: 'Il cloud non è configurato.' };
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    if (error) return { ok: false, message: friendlyError(error) };
    if (data.session) return { ok: true, message: 'Account creato: sei connesso.' };
    return { ok: true, message: 'Account creato. Controlla l’email per confermarlo, poi accedi.' };
  }

  async function signInWithProvider(provider: 'google' | 'apple'): Promise<AuthResult> {
    if (!supabase) return { ok: false, message: 'Il cloud non è configurato.' };
    try {
      const redirectTo =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.origin
          : 'workouttrackerpro://auth-callback';
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      if (error) return { ok: false, message: friendlyError(error) };
      return {
        ok: true,
        message: `Reindirizzamento a ${provider === 'google' ? 'Google' : 'Apple'} in corso…`,
      };
    } catch (error) {
      return { ok: false, message: friendlyError(error) };
    }
  }

  async function clearSavedConflicts(): Promise<void> {
    const currentUser = userRef.current;
    if (!currentUser) return;
    await storage.clearConflicts(currentUser.id);
    setConflictCount(0);
  }

  async function getSavedConflicts(): Promise<storage.ConflictRecord[]> {
    const currentUser = userRef.current;
    if (!currentUser) return [];
    return storage.loadConflicts(currentUser.id);
  }

  async function resetPassword(email: string): Promise<AuthResult> {
    if (!supabase) return { ok: false, message: 'Il cloud non è configurato.' };
    const clean = email.trim();
    if (!clean.includes('@')) return { ok: false, message: 'Inserisci prima la tua email.' };
    const redirectTo = Platform.OS === 'web' && typeof window !== 'undefined'
      ? window.location.origin
      : 'workouttrackerpro://reset-password';
    const { error } = await supabase.auth.resetPasswordForEmail(clean, { redirectTo });
    if (error) return { ok: false, message: friendlyError(error) };
    return {
      ok: true,
      message: 'Ti abbiamo inviato un’email con il link per reimpostare la password. Controlla anche lo spam.',
    };
  }

  async function updatePassword(newPassword: string): Promise<AuthResult> {
    if (!supabase) return { ok: false, message: 'Il cloud non è configurato.' };
    if (newPassword.length < 6) {
      return { ok: false, message: 'La nuova password deve avere almeno 6 caratteri.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, message: friendlyError(error) };
    setPasswordRecovery(false);
    return { ok: true, message: 'Password aggiornata con successo.' };
  }

  async function signOut(): Promise<void> {
    if (!supabase) return;
    // Prima di uscire proviamo a inviare le modifiche rimaste in sospeso.
    if (countPending(metaRef.current) > 0 && onlineRef.current) {
      if (timer.current) clearTimeout(timer.current);
      await syncNowRef.current();
    }
    const pending = countPending(metaRef.current);
    if (pending > 0) {
      const ok = await confirmAsync(
        'Modifiche non sincronizzate',
        `Ci sono ${modifiche(pending)} non ancora inviate al cloud. Restano su questo dispositivo, ma andrebbero perse se accedessi con un altro account. Uscire comunque?`,
        'Esci'
      );
      if (!ok) return;
    }
    if (timer.current) clearTimeout(timer.current);
    attemptRef.current = 0;
    await supabase.auth.signOut();
    setStatus('idle');
    setSyncError(null);
  }

  // Cancella i dati sul dispositivo e, se sei connesso, anche quelli nel cloud.
  async function deleteAllData(): Promise<void> {
    const currentUser = userRef.current;
    if (currentUser && supabase) {
      await deleteAllCloudRows(supabase, currentUser.id);
      await storage.clearSyncMeta(currentUser.id);
      await storage.clearConflicts(currentUser.id);
      setMeta(emptyMeta());
      setConflictCount(0);
    }
    await storage.clearAllData();
  }

  // Elimina l’account e tutti i dati nel cloud (richiesto dagli store). I dati sul dispositivo restano.
  async function deleteAccount(): Promise<AuthResult & { cancelled?: boolean }> {
    const currentUser = userRef.current;
    if (!supabase || !currentUser) return { ok: false, message: 'Non sei connesso.' };
    if (!onlineRef.current) {
      return { ok: false, message: 'Per eliminare l’account serve una connessione internet.' };
    }
    const ok = await confirmAsync(
      'Eliminare l’account?',
      'Verranno cancellati definitivamente il tuo account e tutti i dati nel cloud. I dati su questo dispositivo restano. L’operazione non si può annullare.',
      'Elimina account'
    );
    if (!ok) return { ok: false, message: '', cancelled: true };

    const { error } = await supabase.rpc('delete_my_account');
    if (error) return { ok: false, message: friendlyError(error) };

    if (timer.current) clearTimeout(timer.current);
    metaReady.current = false;
    await storage.clearSyncMeta(currentUser.id);
    await storage.clearConflicts(currentUser.id);
    await storage.clearLastUserId();
    setMeta(emptyMeta());
    setConflictCount(0);
    await supabase.auth.signOut({ scope: 'local' });
    setStatus('idle');
    setSyncError(null);
    return { ok: true, message: 'Account eliminato. I dati restano su questo dispositivo.' };
  }

  let statusLabel = 'Non connesso';
  if (user) {
    if (!online) {
      statusLabel = pendingCount > 0
        ? `Offline · ${modifiche(pendingCount)} in attesa`
        : 'Offline · i dati restano sul dispositivo';
    } else if (!enabled) {
      statusLabel = 'Sincronizzazione sospesa · serve Premium';
    } else if (status === 'syncing') {
      statusLabel = 'Sincronizzazione in corso…';
    } else if (status === 'error') {
      statusLabel = 'Sincronizzazione non riuscita · riprovo da solo';
    } else if (pendingCount > 0) {
      statusLabel = `${modifiche(pendingCount)} in attesa di sincronizzazione`;
    } else if (lastSyncAt) {
      statusLabel = 'Sincronizzato alle ' + new Date(lastSyncAt).toLocaleTimeString('it-IT', {
        hour: '2-digit', minute: '2-digit',
      });
    } else {
      statusLabel = 'Connesso';
    }
  }

  return {
    configured: isCloudConfigured,
    authReady,
    user,
    status,
    statusLabel,
    syncError,
    lastSyncAt,
    online,
    pendingCount,
    conflictCount,
    passwordRecovery,
    signIn,
    signUp,
    signInWithProvider,
    clearSavedConflicts,
    getSavedConflicts,
    resetPassword,
    updatePassword,
    signOut,
    syncNow,
    deleteAllData,
    deleteAccount,
  };
}
