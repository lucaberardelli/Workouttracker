import { useEffect, useState } from 'react';
import { Platform, Share } from 'react-native';
import { DEFAULT_EXERCISES } from '../constants';
import { getLastExerciseSets, getSessionVolume, makeSet, newId } from '../logic/sessions';
import { computeExerciseStats } from '../logic/stats';
import type {
  Exercise,
  LibraryExercise,
  ScreenName,
  SetData,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';
import { Alert } from '../utils/alert';

import * as storage from '../storage/storage';
import { useCloudSync } from './useCloudSync';
import { FREE_TEMPLATE_LIMIT } from '../premium/premium';
import { fetchServerSubscription } from '../premium/subscription';

export function useWorkoutApp() {
  const [restEndAt, setRestEndAt] = useState<number | null>(null);
  const [restRemaining, setRestRemainingState] = useState<number | null>(null);

  function setRestRemaining(seconds: number | null) {
    if (seconds === null || seconds <= 0) {
      setRestEndAt(null);
      setRestRemainingState(null);
      return;
    }
    setRestEndAt(Date.now() + seconds * 1000);
    setRestRemainingState(Math.ceil(seconds));
  }

  useEffect(() => {
    if (restEndAt === null) return;
    const syncRemaining = () => {
      const left = Math.ceil((restEndAt - Date.now()) / 1000);
      if (left <= 0) {
        setRestEndAt(null);
        setRestRemainingState(null);
      } else {
        setRestRemainingState(left);
      }
    };
    syncRemaining();
    const interval = setInterval(syncRemaining, 500);
    return () => clearInterval(interval);
  }, [restEndAt]);

  const [screen, setScreen] = useState<ScreenName>('home');
  const [workoutName, setWorkoutName] = useState('Allenamento');
  const [exerciseName, setExerciseName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [nextId, setNextId] = useState(1);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [storageReady, setStorageReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | '7' | '30'>('all');
  const [historySort, setHistorySort] = useState<'newest' | 'oldest'>('newest');
  const [customExercises, setCustomExercises] = useState<LibraryExercise[]>([]);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [detailBack, setDetailBack] = useState<'home' | 'history'>('home');
  const [selectedStatName, setSelectedStatName] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<'maxWeight' | 'volume'>('maxWeight');
  // Premium: nelle versioni di sviluppo è attivo di default; nelle versioni pubblicate è disattivo finché non ci sono gli acquisti.
  const [devOverridePremium, setDevOverridePremium] = useState<boolean | null>(__DEV__ ? true : null);
  const [serverPremium, setServerPremium] = useState<boolean>(false);
  const isPremium = devOverridePremium !== null ? devOverridePremium : serverPremium;
  const setIsPremium = (v: boolean) => setDevOverridePremium(v);
  const [pickerGroup, setPickerGroup] = useState<string>('Tutti');
  const [libSearch, setLibSearch] = useState('');
  const [libGroup, setLibGroup] = useState<string>('Tutti');
  const [newExerciseName, setNewExerciseName] = useState('');
  const [newExerciseGroup, setNewExerciseGroup] = useState<string>('Petto');

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const data = await storage.loadAllData();
        if (!active) return;
        setSessions(data.sessions);
        setCustomExercises(data.customExercises);
        setTemplates(data.templates);
        if (data.sessionsError) {
          Alert.alert(
            'Attenzione',
            'Non è stato possibile caricare lo storico salvato. I dati originali sono stati conservati in una copia di sicurezza.'
          );
        }
      } catch (error) {
        console.error('Errore nel caricamento dei dati:', error);
        if (active) {
          Alert.alert('Attenzione', 'Non è stato possibile caricare i dati salvati.');
        }
      } finally {
        if (active) setStorageReady(true);
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, []);

  function startWorkout() {
    if (!storageReady) {
      Alert.alert('Attendi', 'Stiamo caricando i tuoi allenamenti.');
      return;
    }
    setWorkoutName('Allenamento');
    setEditingSessionId(null);
    setSelectedSessionId(null);
    setExercises([]);
    setExerciseName('');
    setNextId(1);
    setStartedAt(Date.now());
    setScreen('workout');
  }

  function addExercise(name?: string) {
    const cleanName = (name ?? exerciseName).trim();
    if (!cleanName) {
      Alert.alert('Nome mancante', 'Inserisci il nome dell’esercizio.');
      return;
    }

    const id = nextId;
    setExercises(old => [...old, {
      id,
      name: cleanName,
      sets: [makeSet(id * 100)],
    }]);
    setNextId(id + 1);
    setExerciseName('');
  }

  function updateSet(
    exerciseId: number,
    setId: number,
    field: keyof SetData,
    value: string
  ) {
    setExercises(old => old.map(ex => ex.id !== exerciseId ? ex : {
      ...ex,
      sets: ex.sets.map(s => s.id !== setId ? s : { ...s, [field]: value }),
    }));
  }

  function addSet(exerciseId: number) {
    setExercises(old => old.map(ex => {
      if (ex.id !== exerciseId) return ex;
      const maxSetId = ex.sets.reduce((max, s) => Math.max(max, s.id), 0);
      const id = Math.max(nextId * 1000 + exerciseId, maxSetId + 1);
      return {
        ...ex,
        sets: [...ex.sets, makeSet(id)],
      };
    }));
    setNextId(n => n + 1);
  }

  function removeSet(exerciseId: number, setId: number) {
    setExercises(old => old.map(ex => ex.id !== exerciseId ? ex : {
      ...ex, sets: ex.sets.filter(s => s.id !== setId),
    }));
  }

  function openSession(sessionId: string) {
    setDetailBack(screen === 'history' ? 'history' : 'home');
    setSelectedSessionId(sessionId);
    setScreen('detail');
  }

  function editSession(session: WorkoutSession) {
    setWorkoutName(session.name);
    setExercises(session.exercises.map(ex => ({
      ...ex,
      sets: ex.sets.map(set => ({ ...set })),
    })));
    setExerciseName('');
    setNextId(Math.max(0, ...session.exercises.map(ex => ex.id)) + 1);
    setEditingSessionId(session.id);
    setStartedAt(null);
    setScreen('workout');
  }

  async function performDeleteSession(sessionId: string) {
    try {
      const updated = sessions.filter(session => session.id !== sessionId);
      await storage.saveSessions(updated);
      setSessions(updated);
      setSelectedSessionId(null);
      setScreen(detailBack);
    } catch (error) {
      console.error('Errore eliminazione sessione:', error);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert('Non è stato possibile eliminare la sessione.');
      } else {
        Alert.alert('Errore', 'Non è stato possibile eliminare la sessione.');
      }
    }
  }

  function deleteSession(sessionId: string) {
    const message = 'Questa operazione eliminerà definitivamente la sessione salvata.';

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const confirmed = window.confirm('Eliminare allenamento?\n\n' + message);
      if (confirmed) {
        void performDeleteSession(sessionId);
      }
      return;
    }

    Alert.alert(
      'Eliminare allenamento?',
      message,
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: () => {
            void performDeleteSession(sessionId);
          },
        },
      ]
    );
  }

  async function persistTemplates(list: WorkoutTemplate[]): Promise<boolean> {
    try {
      await storage.saveTemplates(list);
      setTemplates(list);
      return true;
    } catch (error) {
      console.error('Errore salvataggio schede:', error);
      Alert.alert('Errore', 'Non è stato possibile salvare le schede.');
      return false;
    }
  }

  async function saveWorkoutAsTemplate() {
    const valid = exercises.filter(ex => ex.name.trim());
    if (valid.length === 0) {
      Alert.alert('Scheda vuota', 'Aggiungi almeno un esercizio prima di salvare la scheda.');
      return;
    }
    const name = workoutName.trim() || 'Scheda';
    const nameKey = name.toLocaleLowerCase('it-IT');
    const existing = templates.find(t => t.name.toLocaleLowerCase('it-IT') === nameKey);
    if (!existing && !isPremium && templates.length >= FREE_TEMPLATE_LIMIT) {
      Alert.alert(
        'Limite della versione gratuita',
        `Con la versione gratuita puoi salvare fino a ${FREE_TEMPLATE_LIMIT} schede. Elimina una scheda esistente oppure passa a Premium per averne illimitate.`
      );
      return;
    }
    const template: WorkoutTemplate = {
      id: existing ? existing.id : newId(),
      name,
      exercises: valid.map(ex => ({ name: ex.name, sets: Math.max(1, ex.sets.length) })),
    };
    const updated = existing
      ? templates.map(t => (t.id === existing.id ? template : t))
      : [template, ...templates];
    const ok = await persistTemplates(updated);
    if (ok) {
      Alert.alert(
        existing ? 'Scheda aggiornata' : 'Scheda salvata',
        `“${name}” è nella sezione Schede della dashboard.`
      );
    }
  }

  function startFromTemplate(template: WorkoutTemplate) {
    startWorkoutFromTemplate(template);
  }

  function deleteTemplate(id: string) {
    Alert.alert(
      'Eliminare la scheda?',
      'La scheda verrà rimossa. Gli allenamenti già registrati non cambiano.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: () => {
            void persistTemplates(templates.filter(t => t.id !== id));
          },
        },
      ]
    );
  }

  function saveCustomExercises(list: LibraryExercise[]) {
    setCustomExercises(list);
    storage.saveCustomExercises(list).catch(error => {
      console.error('Errore salvataggio esercizi personalizzati:', error);
      Alert.alert('Errore', 'Non è stato possibile salvare gli esercizi personalizzati.');
    });
  }

  function addCustomExercise(name: string, group: string): boolean {
    const clean = name.trim();
    if (!clean) {
      Alert.alert('Nome mancante', 'Inserisci il nome dell’esercizio.');
      return false;
    }
    const key = clean.toLocaleLowerCase('it-IT');
    if (allExercises.some(e => e.name.toLocaleLowerCase('it-IT') === key)) {
      Alert.alert('Esercizio già presente', 'Esiste già un esercizio con questo nome nella libreria.');
      return false;
    }
    saveCustomExercises([...customExercises, { name: clean, group, custom: true }]);
    return true;
  }

  function removeCustomExercise(name: string) {
    Alert.alert(
      'Eliminare l’esercizio?',
      'L’esercizio verrà rimosso dalla libreria. Gli allenamenti già registrati non cambiano.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: () => saveCustomExercises(customExercises.filter(e => e.name !== name)),
        },
      ]
    );
  }

  function addTypedExercise() {
    const clean = exerciseName.trim();
    if (!clean) {
      Alert.alert('Nome mancante', 'Inserisci il nome dell’esercizio.');
      return;
    }
    const key = clean.toLocaleLowerCase('it-IT');
    if (!allExercises.some(e => e.name.toLocaleLowerCase('it-IT') === key)) {
      addCustomExercise(clean, pickerGroup === 'Tutti' ? 'Altro' : pickerGroup);
    }
    addExercise(clean);
  }

  async function exportData() {
    const payload = {
      app: 'Workout Tracker Pro',
      version: 1,
      schemaVersion: storage.CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      sessions,
      customExercises,
      templates,
      overwrittenVersions: cloud.user ? await storage.loadConflicts(cloud.user.id) : [],
    };
    const json = JSON.stringify(payload, null, 2);
    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `workout-tracker-pro-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ message: json, title: 'Workout Tracker Pro - esportazione dati' });
      }
    } catch (error) {
      console.error('Errore esportazione:', error);
      Alert.alert('Errore', 'Non è stato possibile esportare i dati.');
    }
  }

  async function performDeleteAll() {
    try {
      await cloud.deleteAllData();
      setSessions([]);
      setCustomExercises([]);
      setTemplates([]);
      setSelectedSessionId(null);
      setSelectedStatName(null);
      setScreen('home');
      Alert.alert('Dati cancellati', 'Tutti i dati salvati sono stati eliminati.');
    } catch (error) {
      console.error('Errore cancellazione dati:', error);
      Alert.alert('Errore', 'Non è stato possibile cancellare i dati.');
    }
  }

  function deleteAllData() {
    Alert.alert(
      'Cancellare tutti i dati?',
      'Verranno eliminati definitivamente allenamenti, schede ed esercizi personalizzati salvati su questo dispositivo' + (cloud.user ? ' e nel cloud del tuo account' : '') + '. Se vuoi una copia, esporta prima i dati.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Cancella tutto',
          style: 'destructive',
          onPress: () => {
            void performDeleteAll();
          },
        },
      ]
    );
  }

  async function finishWorkout() {
    if (saving) return;

    if (exercises.length === 0 || exercises.every(ex => ex.sets.length === 0)) {
      Alert.alert('Allenamento vuoto', 'Aggiungi almeno un esercizio e una serie.');
      return;
    }

    if (!storageReady) {
      Alert.alert('Attendi', 'Lo storico non è ancora pronto.');
      return;
    }

    const now = Date.now();
    const session: WorkoutSession = {
      id: editingSessionId ?? newId(now),
      name: workoutName.trim() || 'Allenamento',
      date: editingSessionId
        ? (sessions.find(s => s.id === editingSessionId)?.date ?? new Date(now).toISOString())
        : new Date(now).toISOString(),
      durationSeconds: editingSessionId
        ? (sessions.find(s => s.id === editingSessionId)?.durationSeconds ?? 0)
        : (startedAt ? Math.floor((now - startedAt) / 1000) : 0),
      exercises: exercises.map(ex => ({
        ...ex,
        sets: ex.sets.map(set => ({ ...set })),
      })),
    };

    const updatedSessions = editingSessionId
      ? sessions.map(old => old.id === editingSessionId ? session : old)
      : [session, ...sessions];

    try {
      setSaving(true);
      await storage.saveSessions(updatedSessions);

      setSessions(updatedSessions);
      setExercises([]);
      setStartedAt(null);
      setRestRemaining(null);
      setEditingSessionId(null);
      setSelectedSessionId(null);
      setScreen('home');

      Alert.alert(
        editingSessionId ? 'Modifiche salvate!' : 'Allenamento salvato!',
        `${editingSessionId ? 'La sessione è stata aggiornata.' : 'La sessione è stata salvata sul dispositivo.'}\n\n${session.exercises.length} esercizi · ${session.exercises.reduce((n, ex) => n + ex.sets.length, 0)} serie`
      );
    } catch (error) {
      console.error('Errore nel salvataggio:', error);
      Alert.alert(
        'Errore di salvataggio',
        'Non siamo riusciti a salvare l’allenamento. I dati sono ancora presenti nella schermata: riprova.'
      );
    } finally {
      setSaving(false);
    }
  }

  function exitWorkout() {
    Alert.alert(
      'Uscire dall’allenamento?',
      'Se esci adesso, la sessione non verrà salvata.',
      [
        { text: 'Continua', style: 'cancel' },
        {
          text: 'Esci',
          style: 'destructive',
          onPress: () => {
            setExercises([]);
            setStartedAt(null);
            setRestRemaining(null);
            if (editingSessionId) {
              setEditingSessionId(null);
              setScreen('detail');
            } else {
              setScreen('home');
            }
          },
        },
      ]
    );
  }

  const totalSets = exercises.reduce((n, ex) => n + ex.sets.length, 0);
  const totalVolume = sessions.reduce((sum, session) => sum + getSessionVolume(session), 0);
  const totalDuration = sessions.reduce((sum, session) => sum + session.durationSeconds, 0);
  const totalMinutes = Math.floor(totalDuration / 60);
  const selectedSession = sessions.find(s => s.id === selectedSessionId) ?? null;

  const filteredHistorySessions = [...sessions]
    .filter(session => {
      const search = historySearch.trim().toLocaleLowerCase('it-IT');
      if (!session.name.toLocaleLowerCase('it-IT').includes(search)) return false;
      if (historyFilter === 'all') return true;

      const timestamp = new Date(session.date).getTime();
      if (!Number.isFinite(timestamp)) return false;

      return timestamp >= Date.now() - Number(historyFilter) * 24 * 60 * 60 * 1000;
    })
    .sort((a, b) => {
      const aDate = new Date(a.date).getTime();
      const bDate = new Date(b.date).getTime();
      const aSafe = Number.isFinite(aDate) ? aDate : 0;
      const bSafe = Number.isFinite(bDate) ? bDate : 0;
      return historySort === 'newest' ? bSafe - aSafe : aSafe - bSafe;
    });

  const allExercises: LibraryExercise[] = [...DEFAULT_EXERCISES, ...customExercises]
    .sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const exerciseStats = computeExerciseStats(sessions);
  const recordCount = exerciseStats.filter(s => s.maxWeight > 0).length;
  const selectedStat = exerciseStats.find(s => s.name === selectedStatName) ?? null;
  const pickerSuggestions = allExercises
    .filter(e =>
      (pickerGroup === 'Tutti' || e.group === pickerGroup) &&
      e.name.toLocaleLowerCase('it-IT').includes(exerciseName.trim().toLocaleLowerCase('it-IT'))
    )
    .slice(0, 12);
  const libraryFiltered = allExercises.filter(e =>
    (libGroup === 'Tutti' || e.group === libGroup) &&
    e.name.toLocaleLowerCase('it-IT').includes(libSearch.trim().toLocaleLowerCase('it-IT'))
  );

  const cloud = useCloudSync({
    sessions, templates, customExercises, storageReady,
    setSessions, setTemplates, setCustomExercises,
    enabled: isPremium,
  });

  async function refreshSubscription() {
    if (!cloud.user) {
      setServerPremium(false);
      return;
    }
    const sub = await fetchServerSubscription(cloud.user.id);
    setServerPremium(sub.isPremium);
  }

  useEffect(() => {
    void refreshSubscription();
  }, [cloud.user?.id]);

  
  function startWorkoutFromTemplate(template: WorkoutTemplate) {
    if (!storageReady) {
      Alert.alert('Attendi', 'Stiamo caricando i tuoi allenamenti.');
      return;
    }
    const fromTemplate: Exercise[] = (template.exercises || []).map((te, idx) => {
      const exId = idx + 1;
      const prev = getLastExerciseSets(sessions, te.name);
      return {
        id: exId,
        name: te.name,
        sets: Array.from({ length: Math.max(1, te.sets || 1) }, (_, i) => ({
          id: exId * 100 + i,
          weight: prev && prev[i] ? prev[i].weight : (prev && prev[0] ? prev[0].weight : ''),
          reps: prev && prev[i] ? prev[i].reps : (prev && prev[0] ? prev[0].reps : ''),
          rest: prev && prev[i] ? prev[i].rest : '90',
          rpe: '',
        })),
      };
    });
    setWorkoutName(template.name);
    setEditingSessionId(null);
    setSelectedSessionId(null);
    setExercises(fromTemplate);
    setExerciseName('');
    setNextId(fromTemplate.length + 1);
    setStartedAt(Date.now());
    setScreen('workout');
  }

  
  return {
    restRemaining,
    setRestRemaining,
    cloud,
    isPremium,
    setIsPremium,
    refreshSubscription,
    screen,
    setScreen,
    workoutName,
    setWorkoutName,
    exerciseName,
    setExerciseName,
    exercises,
    setExercises,
    nextId,
    setNextId,
    sessions,
    setSessions,
    startedAt,
    setStartedAt,
    storageReady,
    setStorageReady,
    saving,
    setSaving,
    selectedSessionId,
    setSelectedSessionId,
    editingSessionId,
    setEditingSessionId,
    historySearch,
    setHistorySearch,
    historyFilter,
    setHistoryFilter,
    historySort,
    setHistorySort,
    customExercises,
    setCustomExercises,
    templates,
    setTemplates,
    detailBack,
    setDetailBack,
    selectedStatName,
    setSelectedStatName,
    chartMode,
    setChartMode,
    pickerGroup,
    setPickerGroup,
    libSearch,
    setLibSearch,
    libGroup,
    setLibGroup,
    newExerciseName,
    setNewExerciseName,
    newExerciseGroup,
    setNewExerciseGroup,
    startWorkout,
    startWorkoutFromTemplate,
    addExercise,
    updateSet,
    addSet,
    removeSet,
    openSession,
    editSession,
    performDeleteSession,
    deleteSession,
    persistTemplates,
    saveWorkoutAsTemplate,
    startFromTemplate,
    deleteTemplate,
    saveCustomExercises,
    addCustomExercise,
    removeCustomExercise,
    addTypedExercise,
    exportData,
    performDeleteAll,
    deleteAllData,
    finishWorkout,
    exitWorkout,
    totalSets,
    totalVolume,
    totalDuration,
    totalMinutes,
    selectedSession,
    filteredHistorySessions,
    allExercises,
    exerciseStats,
    recordCount,
    selectedStat,
    pickerSuggestions,
    libraryFiltered,
  };
}

export type WorkoutApp = ReturnType<typeof useWorkoutApp>;
