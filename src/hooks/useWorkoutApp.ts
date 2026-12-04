import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Share } from 'react-native';
import { DEFAULT_EXERCISES, DEFAULT_PREFERENCES } from '../constants';
import { createTranslator } from '../i18n';
import { buildAdaptiveMuscleReport } from '../logic/adaptiveMuscleMap';
import { computeBadges, computeDayStreak, computeWeeklyStreak } from '../logic/badges';
import {
  getLatestUserBodyWeightKg,
  isBodyweightMode,
  resolveTrackingMode,
  summarizeSessionBodyweight,
} from '../logic/bodyweight';
import {
  detectNewPRs,
  getExerciseDefaultRest,
  getLastExerciseNote,
  getNextScheduledTemplate,
} from '../logic/coaching';
import {
  getLastExerciseSets,
  getSessionVolume,
  makeSet,
  newId,
  normalizeSessions,
} from '../logic/sessions';
import { computeExerciseStats } from '../logic/stats';
import {
  compressWorkoutForTime,
  estimateWorkoutMinutes,
} from '../logic/timeCompressor';
import type {
  BodyMetricEntry,
  CompressionSummary,
  Exercise,
  ExerciseTrackingMode,
  GoalMetric,
  GoalRoadmapItem,
  LibraryExercise,
  ScreenName,
  SessionSummary,
  SetData,
  TemplateExercise,
  UserPreferences,
  VoiceNote,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';
import { Alert } from '../utils/alert';
import {
  playRestFinishedAlert,
  primeTimerAudio,
  triggerHaptic,
} from '../utils/sound';
import { parseNumeric } from '../utils/units';

import * as storage from '../storage/storage';
import { useCloudSync } from './useCloudSync';
import { FREE_TEMPLATE_LIMIT } from '../premium/premium';
import { fetchServerSubscription } from '../premium/subscription';

export function useWorkoutApp() {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const prefsRef = useRef<UserPreferences>(DEFAULT_PREFERENCES);
  prefsRef.current = preferences;

  const [restEndAt, setRestEndAt] = useState<number | null>(null);
  const [restStartedAt, setRestStartedAt] = useState<number | null>(null);
  const [restRemaining, setRestRemainingState] = useState<number | null>(null);
  const [defaultRestSeconds, setDefaultRestSeconds] = useState<number>(90);
  const [autoStartRest, setAutoStartRest] = useState<boolean>(true);
  const [restSecondsTotal, setRestSecondsTotal] = useState<number>(0);

  function commitElapsedRest() {
    if (restStartedAt !== null) {
      const elapsed = Math.max(0, Math.floor((Date.now() - restStartedAt) / 1000));
      setRestSecondsTotal(prev => prev + elapsed);
      setRestStartedAt(null);
    }
  }

  function setRestRemaining(seconds: number | null) {
    commitElapsedRest();
    if (seconds === null || seconds <= 0) {
      setRestEndAt(null);
      setRestRemainingState(null);
      return;
    }
    primeTimerAudio();
    const rounded = Math.ceil(seconds);
    setDefaultRestSeconds(rounded);
    setRestStartedAt(Date.now());
    setRestEndAt(Date.now() + rounded * 1000);
    setRestRemainingState(rounded);
  }

  useEffect(() => {
    if (restEndAt === null) return;
    let finished = false;
    const syncRemaining = () => {
      const left = Math.ceil((restEndAt - Date.now()) / 1000);
      if (left <= 0) {
        if (!finished) {
          finished = true;
          const p = prefsRef.current;
          playRestFinishedAlert(
            p.soundPreset,
            p.hapticsEnabled,
            p.liveNotificationsEnabled
          );
          if (restStartedAt !== null) {
            const elapsed = Math.max(0, Math.floor((Date.now() - restStartedAt) / 1000));
            setRestSecondsTotal(prev => prev + elapsed);
            setRestStartedAt(null);
          }
        }
        setRestEndAt(null);
        setRestRemainingState(null);
      } else {
        setRestRemainingState(left);
      }
    };
    syncRemaining();
    const interval = setInterval(syncRemaining, 400);
    return () => clearInterval(interval);
  }, [restEndAt]);

  const [screen, setScreen] = useState<ScreenName>('home');
  const [workoutName, setWorkoutName] = useState('Allenamento');
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [exerciseName, setExerciseName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [nextId, setNextId] = useState(1);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetricEntry[]>([]);
  const [goals, setGoals] = useState<GoalRoadmapItem[]>([]);
  const [uncompressedSnapshot, setUncompressedSnapshot] = useState<Exercise[] | null>(null);
  const [compressionSummary, setCompressionSummary] = useState<CompressionSummary | null>(null);
  const [showGoalOnboarding, setShowGoalOnboarding] = useState(false);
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
  const [showDraftResumeModal, setShowDraftResumeModal] = useState(false);
  const [lastSessionSummary, setLastSessionSummary] = useState<SessionSummary | null>(null);
  const [livePrBanner, setLivePrBanner] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  // Tutte le funzioni Pro sono sbloccate in beta / uso personale (incluso Vercel Web).
  const [devOverridePremium, setDevOverridePremium] = useState<boolean | null>(true);
  const [serverPremium, setServerPremium] = useState<boolean>(false);
  const trialRemainingDays = useMemo(() => {
    if (!preferences.trialStartedAt) return 0;
    const elapsedDays = (Date.now() - preferences.trialStartedAt) / (24 * 60 * 60 * 1000);
    return Math.max(0, Math.ceil(preferences.trialDays - elapsedDays));
  }, [preferences.trialStartedAt, preferences.trialDays]);
  const isPremium =
    devOverridePremium !== null
      ? devOverridePremium
      : serverPremium || trialRemainingDays > 0;
  const setIsPremium = (v: boolean) => setDevOverridePremium(v);
  const [pickerGroup, setPickerGroup] = useState<string>('Tutti');
  const [libSearch, setLibSearch] = useState('');
  const [libGroup, setLibGroup] = useState<string>('Tutti');
  const [newExerciseName, setNewExerciseName] = useState('');
  const [newExerciseGroup, setNewExerciseGroup] = useState<string>('Petto');

  function updatePreferences(patch: Partial<UserPreferences>) {
    setPreferences(old => {
      const next: UserPreferences = {
        ...old,
        ...patch,
        exerciseRestOverrides: patch.exerciseRestOverrides
          ? { ...old.exerciseRestOverrides, ...patch.exerciseRestOverrides }
          : old.exerciseRestOverrides,
      };
      void storage.savePreferences(next).catch(err =>
        console.error('Errore salvataggio preferenze:', err)
      );
      return next;
    });
  }

  function setExerciseRestOverride(name: string, seconds: number) {
    const key = name.trim().toLocaleLowerCase('it-IT');
    if (!key || seconds <= 0) return;
    updatePreferences({
      exerciseRestOverrides: {
        ...preferences.exerciseRestOverrides,
        [key]: seconds,
      },
    });
  }

  function startFreeTrial(days: 7 | 14 = 14) {
    updatePreferences({ trialStartedAt: Date.now(), trialDays: days });
    setDevOverridePremium(true);
    Alert.alert(
      'Prova gratuita attivata!',
      `Hai ${days} giorni di accesso completo a tutte le funzioni Workout Tracker Pro.`
    );
  }

  const t = useMemo(() => createTranslator(preferences.language), [preferences.language]);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const data = await storage.loadAllData();
        if (!active) return;
        setSessions(data.sessions);
        setCustomExercises(data.customExercises);
        setTemplates(data.templates);
        setBodyMetrics(data.bodyMetrics);
        setGoals(data.goals);
        setPreferences(data.preferences);
        if (!data.preferences.goalOnboardingDone) {
          setShowGoalOnboarding(true);
        }
        if (data.workoutDraft) {
          setWorkoutName(data.workoutDraft.workoutName);
          setExercises(data.workoutDraft.exercises);
          setNextId(data.workoutDraft.nextId);
          setStartedAt(data.workoutDraft.startedAt);
          setEditingSessionId(data.workoutDraft.editingSessionId);
          setDefaultRestSeconds(data.workoutDraft.defaultRestSeconds);
          setRestSecondsTotal(data.workoutDraft.restSecondsTotal ?? 0);
          setActiveTemplateId(data.workoutDraft.templateId ?? null);
          // #98 Rilevamento automatico della sessione incompleta all'avvio
          setShowDraftResumeModal(true);
        }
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

  // Salvataggio automatico della bozza di allenamento attivo (#98)
  useEffect(() => {
    if (!storageReady) return;
    const hasActiveDraft =
      exercises.length > 0 || startedAt !== null || editingSessionId !== null;
    if (!hasActiveDraft) {
      void storage.saveWorkoutDraft(null).catch(error =>
        console.error('Errore rimozione bozza allenamento:', error)
      );
      return;
    }
    void storage
      .saveWorkoutDraft({
        workoutName,
        exercises,
        nextId,
        startedAt,
        editingSessionId,
        defaultRestSeconds,
        restSecondsTotal,
        templateId: activeTemplateId,
        savedAt: Date.now(),
      })
      .catch(error => console.error('Errore salvataggio bozza allenamento:', error));
  }, [
    storageReady,
    workoutName,
    exercises,
    nextId,
    startedAt,
    editingSessionId,
    defaultRestSeconds,
    restSecondsTotal,
    activeTemplateId,
  ]);

  function startWorkout() {
    if (!storageReady) {
      Alert.alert('Attendi', 'Stiamo caricando i tuoi allenamenti.');
      return;
    }
    setWorkoutName('Allenamento');
    setActiveTemplateId(null);
    setEditingSessionId(null);
    setSelectedSessionId(null);
    setExercises([]);
    setUncompressedSnapshot(null);
    setCompressionSummary(null);
    setExerciseName('');
    setNextId(1);
    setRestSecondsTotal(0);
    setStartedAt(Date.now());
    setShowDraftResumeModal(false);
    setScreen('workout');
  }

  function discardDraftNow() {
    setExercises([]);
    setUncompressedSnapshot(null);
    setCompressionSummary(null);
    setStartedAt(null);
    setActiveTemplateId(null);
    setEditingSessionId(null);
    setRestRemaining(null);
    setRestSecondsTotal(0);
    setShowDraftResumeModal(false);
  }

  // #2 Modalità "Ho solo X minuti" — compressione effimera senza mutare la scheda salvata
  function applyTimeCompression(targetMinutes: number) {
    const baseExercises = uncompressedSnapshot ?? exercises;
    if (baseExercises.length === 0) return;
    if (!uncompressedSnapshot) {
      setUncompressedSnapshot(
        baseExercises.map(ex => ({
          ...ex,
          sets: ex.sets.map(s => ({ ...s })),
        }))
      );
    }
    const { exercises: compressed, summary } = compressWorkoutForTime({
      exercises: baseExercises,
      targetMinutes,
      library: allExercises,
      goals,
      restOverrides: preferences.exerciseRestOverrides,
    });
    setExercises(compressed);
    setCompressionSummary(summary);
    triggerHaptic('select', preferences.hapticsEnabled);
  }

  function restoreFullWorkout() {
    if (!uncompressedSnapshot) return;
    setExercises(uncompressedSnapshot);
    setUncompressedSnapshot(null);
    setCompressionSummary(null);
    triggerHaptic('select', preferences.hapticsEnabled);
  }

  // #1 Roadmap Obiettivi con ETA
  async function addGoal(
    exerciseNameInput: string,
    metric: GoalMetric,
    targetValue: number,
    stepSize: number
  ): Promise<boolean> {
    const clean = exerciseNameInput.trim();
    if (!clean || !Number.isFinite(targetValue) || targetValue <= 0) {
      Alert.alert('Dati incompleti', 'Seleziona un esercizio e un obiettivo valido.');
      return false;
    }
    const item: GoalRoadmapItem = {
      id: newId(),
      exerciseName: clean,
      metric,
      targetValue,
      stepSize: Math.max(0.5, stepSize),
      createdAt: new Date().toISOString(),
    };
    const updated = [item, ...goals];
    try {
      await storage.saveGoals(updated);
      setGoals(updated);
      return true;
    } catch (err) {
      console.error('Errore salvataggio obiettivo:', err);
      return false;
    }
  }

  function updateGoalStep(goalId: string, stepSize: number) {
    const updated = goals.map(g =>
      g.id === goalId ? { ...g, stepSize: Math.max(0.5, stepSize) } : g
    );
    setGoals(updated);
    void storage.saveGoals(updated);
  }

  function deleteGoal(goalId: string) {
    const updated = goals.filter(g => g.id !== goalId);
    setGoals(updated);
    void storage.saveGoals(updated);
  }

  function addExercise(name?: string) {
    const cleanName = (name ?? exerciseName).trim();
    if (!cleanName) {
      Alert.alert('Nome mancante', 'Inserisci il nome dell’esercizio.');
      return;
    }

    const id = nextId;
    const exRest = getExerciseDefaultRest(
      cleanName,
      allExercises,
      preferences.exerciseRestOverrides,
      defaultRestSeconds
    );
    const prev = getLastExerciseSets(sessions, cleanName);
    const lastNote = getLastExerciseNote(sessions, cleanName);
    const libDefaultNote = allExercises.find(
      e => e.name.trim().toLocaleLowerCase('it-IT') === cleanName.toLocaleLowerCase('it-IT')
    )?.defaultNotes;

    const firstSet =
      prev && prev[0]
        ? makeSet(id * 100, {
            weight: prev[0].weight,
            reps: prev[0].reps,
            rest: String(exRest),
          })
        : makeSet(id * 100, { rest: String(exRest) });

    setExercises(old => [
      ...old,
      {
        id,
        name: cleanName,
        notes: lastNote ?? libDefaultNote ?? undefined,
        sets: [firstSet],
      },
    ]);
    setNextId(id + 1);
    setExerciseName('');
    triggerHaptic('select', preferences.hapticsEnabled);
  }

  function updateSet(
    exerciseId: number,
    setId: number,
    field: Exclude<keyof SetData, 'id' | 'completed' | 'toFailure'>,
    value: string
  ) {
    setExercises(old =>
      old.map(ex =>
        ex.id !== exerciseId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map(s => (s.id !== setId ? s : { ...s, [field]: value })),
            }
      )
    );
  }

  function toggleSetCompleted(exerciseId: number, setId: number) {
    let restToStart: number | null = null;
    let prMessage: string | null = null;

    setExercises(old =>
      old.map(ex => {
        if (ex.id !== exerciseId) return ex;
        const exRest = getExerciseDefaultRest(
          ex.name,
          allExercises,
          preferences.exerciseRestOverrides,
          defaultRestSeconds
        );
        return {
          ...ex,
          sets: ex.sets.map(s => {
            if (s.id !== setId) return s;
            const nextCompleted = !s.completed;
            if (nextCompleted) {
              if (autoStartRest) restToStart = exRest;
              // Controllo PR live sulla serie appena completata (#17)
              const w = parseNumeric(s.weight);
              if (w > 0) {
                const prevStat = exerciseStats.find(
                  st =>
                    st.name.trim().toLocaleLowerCase('it-IT') ===
                    ex.name.trim().toLocaleLowerCase('it-IT')
                );
                if (!prevStat || w > prevStat.maxWeight) {
                  prMessage = `🏆 Nuovo PR su ${ex.name}: ${s.weight} kg!`;
                }
              }
            }
            return { ...s, completed: nextCompleted };
          }),
        };
      })
    );

    if (prMessage) {
      triggerHaptic('pr', preferences.hapticsEnabled);
      setLivePrBanner(prMessage);
      setTimeout(() => setLivePrBanner(cur => (cur === prMessage ? null : cur)), 3600);
    } else {
      triggerHaptic('setComplete', preferences.hapticsEnabled);
    }

    if (restToStart !== null) {
      setRestRemaining(restToStart);
    }
  }

  // #13 Gestione cedimento muscolare
  function toggleSetFailure(exerciseId: number, setId: number) {
    setExercises(old =>
      old.map(ex =>
        ex.id !== exerciseId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map(s =>
                s.id !== setId ? s : { ...s, toFailure: !s.toFailure }
              ),
            }
      )
    );
    triggerHaptic('select', preferences.hapticsEnabled);
  }

  // #5 / #96 Applicazione rapida del carico suggerito
  function applySuggestedWeight(exerciseId: number, weightKg: number) {
    const val = String(weightKg);
    setExercises(old =>
      old.map(ex =>
        ex.id !== exerciseId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map(s => (s.completed ? s : { ...s, weight: val })),
            }
      )
    );
    triggerHaptic('select', preferences.hapticsEnabled);
  }

  // #7 Note vocali rapide
  function addVoiceNote(exerciseId: number, note: VoiceNote) {
    setExercises(old =>
      old.map(ex =>
        ex.id !== exerciseId
          ? ex
          : { ...ex, voiceNotes: [...(ex.voiceNotes ?? []), note] }
      )
    );
  }

  function removeVoiceNote(exerciseId: number, noteId: string) {
    setExercises(old =>
      old.map(ex =>
        ex.id !== exerciseId
          ? ex
          : { ...ex, voiceNotes: (ex.voiceNotes ?? []).filter(n => n.id !== noteId) }
      )
    );
  }

  function updateExerciseNotes(exerciseId: number, notes: string) {
    setExercises(old =>
      old.map(ex => (ex.id !== exerciseId ? ex : { ...ex, notes }))
    );
  }

  function moveExercise(exerciseId: number, direction: 'up' | 'down') {
    setExercises(old => {
      const idx = old.findIndex(ex => ex.id === exerciseId);
      if (idx === -1) return old;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= old.length) return old;
      const next = [...old];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function addSet(exerciseId: number, includeRpe = false) {
    setExercises(old =>
      old.map(ex => {
        if (ex.id !== exerciseId) return ex;
        const maxSetId = ex.sets.reduce((max, s) => Math.max(max, s.id), 0);
        const id = Math.max(nextId * 1000 + exerciseId, maxSetId + 1);
        const lastSet = ex.sets[ex.sets.length - 1];
        const exRest = getExerciseDefaultRest(
          ex.name,
          allExercises,
          preferences.exerciseRestOverrides,
          defaultRestSeconds
        );
        const nextSet = lastSet
          ? makeSet(id, {
              weight: lastSet.weight,
              reps: lastSet.reps,
              rest: lastSet.rest || String(exRest),
              rpe: includeRpe ? lastSet.rpe : '',
              completed: false,
              toFailure: false,
            })
          : makeSet(id, { rest: String(exRest) });
        return {
          ...ex,
          sets: [...ex.sets, nextSet],
        };
      })
    );
    setNextId(n => n + 1);
  }

  // #14 Duplica serie (copia peso, reps, RPE e recupero)
  function duplicateLastSet(exerciseId: number) {
    addSet(exerciseId, true);
    triggerHaptic('select', preferences.hapticsEnabled);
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

  async function addTemplateDirect(
    name: string,
    templateExercises: TemplateExercise[]
  ): Promise<boolean> {
    const cleanName = name.trim() || 'Scheda importata';
    const cleanExercises = templateExercises
      .filter(e => e.name.trim().length > 0)
      .map(e => ({ name: e.name.trim(), sets: Math.max(1, e.sets || 3), targetReps: e.targetReps }));
    if (cleanExercises.length === 0) return false;

    const nameKey = cleanName.toLocaleLowerCase('it-IT');
    const existing = templates.find(t => t.name.toLocaleLowerCase('it-IT') === nameKey);
    const tpl: WorkoutTemplate = {
      id: existing ? existing.id : newId(),
      name: cleanName,
      exercises: cleanExercises,
    };
    const updated = existing
      ? templates.map(t => (t.id === existing.id ? tpl : t))
      : [tpl, ...templates];
    return persistTemplates(updated);
  }

  function saveCustomExercises(list: LibraryExercise[]) {
    setCustomExercises(list);
    storage.saveCustomExercises(list).catch(error => {
      console.error('Errore salvataggio esercizi personalizzati:', error);
      Alert.alert('Errore', 'Non è stato possibile salvare gli esercizi personalizzati.');
    });
  }

  function addCustomExercise(
    name: string,
    group: string,
    extra?: {
      equipment?: string;
      trackingMode?: ExerciseTrackingMode;
      isCompound?: boolean;
      defaultRestSeconds?: number;
      mediaUrl?: string;
      defaultNotes?: string;
    }
  ): boolean {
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
    saveCustomExercises([
      ...customExercises,
      {
        name: clean,
        group,
        custom: true,
        equipment: extra?.equipment?.trim() || undefined,
        trackingMode: extra?.trackingMode,
        isCompound: extra?.isCompound,
        defaultRestSeconds:
          extra?.defaultRestSeconds && extra.defaultRestSeconds > 0
            ? extra.defaultRestSeconds
            : undefined,
        mediaUrl: extra?.mediaUrl?.trim() || undefined,
        defaultNotes: extra?.defaultNotes?.trim() || undefined,
      },
    ]);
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

  async function addBodyMetric(
    weight: string,
    bodyFat: string,
    waist: string,
    arms = '',
    thighs = ''
  ): Promise<boolean> {
    const cleanWeight = weight.trim();
    const cleanFat = bodyFat.trim();
    const cleanWaist = waist.trim();
    const cleanArms = arms.trim();
    const cleanThighs = thighs.trim();
    if (!cleanWeight && !cleanFat && !cleanWaist && !cleanArms && !cleanThighs) {
      Alert.alert('Valori mancanti', 'Inserisci almeno un valore prima di salvare.');
      return false;
    }
    const entry: BodyMetricEntry = {
      id: newId(),
      date: new Date().toISOString(),
      weight: cleanWeight,
      bodyFat: cleanFat,
      waist: cleanWaist,
      arms: cleanArms,
      thighs: cleanThighs,
    };
    const updated = [entry, ...bodyMetrics];
    try {
      await storage.saveBodyMetrics(updated);
      setBodyMetrics(updated);
      return true;
    } catch (error) {
      console.error('Errore salvataggio misure corporee:', error);
      Alert.alert('Errore', 'Non è stato possibile salvare le misure corporee.');
      return false;
    }
  }

  function deleteBodyMetric(id: string) {
    Alert.alert(
      'Eliminare misurazione?',
      'La voce selezionata verrà rimossa dallo storico delle misure corporee.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: () => {
            const updated = bodyMetrics.filter(m => m.id !== id);
            setBodyMetrics(updated);
            void storage.saveBodyMetrics(updated).catch(error => {
              console.error('Errore eliminazione misura corporea:', error);
            });
          },
        },
      ]
    );
  }

  async function exportData() {
    const payload = {
      app: 'Workout Tracker Pro',
      version: 2,
      schemaVersion: storage.CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      sessions,
      customExercises,
      templates,
      bodyMetrics,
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

  async function importDataFromJson(
    rawJson: string
  ): Promise<{ ok: boolean; message: string }> {
    const trimmed = rawJson.trim();
    if (!trimmed) {
      return { ok: false, message: 'Nessun dato JSON da importare.' };
    }
    try {
      const parsed = JSON.parse(trimmed) as {
        sessions?: unknown;
        templates?: unknown;
        customExercises?: unknown;
        bodyMetrics?: unknown;
      };
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, message: 'Il file JSON non ha un formato valido.' };
      }

      const incomingSessions = Array.isArray(parsed.sessions)
        ? normalizeSessions(parsed.sessions)
        : [];
      const incomingTemplates: WorkoutTemplate[] = Array.isArray(parsed.templates)
        ? (parsed.templates as unknown[])
            .filter(
              (t): t is { id: string; name: string; exercises: unknown[] } =>
                !!t &&
                typeof (t as { id?: unknown }).id === 'string' &&
                typeof (t as { name?: unknown }).name === 'string' &&
                Array.isArray((t as { exercises?: unknown }).exercises)
            )
            .map(t => ({
              id: t.id,
              name: t.name,
              exercises: t.exercises
                .filter(
                  (e): e is { name: string; sets?: unknown } =>
                    !!e && typeof (e as { name?: unknown }).name === 'string'
                )
                .map(e => ({ name: e.name, sets: Math.max(1, Number(e.sets) || 1) })),
            }))
        : [];
      const incomingCustom: LibraryExercise[] = Array.isArray(parsed.customExercises)
        ? (parsed.customExercises as unknown[])
            .filter(
              (e): e is { name: string; group: string } =>
                !!e &&
                typeof (e as { name?: unknown }).name === 'string' &&
                typeof (e as { group?: unknown }).group === 'string'
            )
            .map(e => ({ name: e.name, group: e.group, custom: true }))
        : [];
      const incomingMetrics = Array.isArray(parsed.bodyMetrics)
        ? storage.normalizeBodyMetrics(parsed.bodyMetrics)
        : [];

      if (
        incomingSessions.length === 0 &&
        incomingTemplates.length === 0 &&
        incomingCustom.length === 0 &&
        incomingMetrics.length === 0
      ) {
        return {
          ok: false,
          message: 'Il backup non contiene allenamenti, schede, esercizi o misure da importare.',
        };
      }

      // Unione sicura per ID/nome (conserva i dati esistenti e aggiunge/aggiorna quelli del backup).
      const sessionMap = new Map<string, WorkoutSession>();
      sessions.forEach(s => sessionMap.set(s.id, s));
      incomingSessions.forEach(s => sessionMap.set(s.id, s));
      const mergedSessions = Array.from(sessionMap.values()).sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      const templateMap = new Map<string, WorkoutTemplate>();
      templates.forEach(t => templateMap.set(t.id, t));
      incomingTemplates.forEach(t => templateMap.set(t.id, t));
      const mergedTemplates = Array.from(templateMap.values());

      const customMap = new Map<string, LibraryExercise>();
      customExercises.forEach(e => customMap.set(e.name.toLocaleLowerCase('it-IT'), e));
      incomingCustom.forEach(e => customMap.set(e.name.toLocaleLowerCase('it-IT'), e));
      const mergedCustom = Array.from(customMap.values());

      const metricMap = new Map<string, BodyMetricEntry>();
      bodyMetrics.forEach(m => metricMap.set(m.id, m));
      incomingMetrics.forEach(m => metricMap.set(m.id, m));
      const mergedMetrics = Array.from(metricMap.values()).sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      await Promise.all([
        storage.saveSessions(mergedSessions),
        storage.saveTemplates(mergedTemplates),
        storage.saveCustomExercises(mergedCustom),
        storage.saveBodyMetrics(mergedMetrics),
      ]);

      setSessions(mergedSessions);
      setTemplates(mergedTemplates);
      setCustomExercises(mergedCustom);
      setBodyMetrics(mergedMetrics);

      return {
        ok: true,
        message: `Importazione completata: ${incomingSessions.length} sessioni, ${incomingTemplates.length} schede, ${incomingCustom.length} esercizi personalizzati e ${incomingMetrics.length} misure corporee.`,
      };
    } catch (error) {
      console.error('Errore importazione JSON:', error);
      return {
        ok: false,
        message: 'JSON non valido. Assicurati di selezionare un file esportato da Workout Tracker Pro.',
      };
    }
  }

  async function performDeleteAll() {
    try {
      await cloud.deleteAllData();
      setSessions([]);
      setCustomExercises([]);
      setTemplates([]);
      setBodyMetrics([]);
      setExercises([]);
      setStartedAt(null);
      setEditingSessionId(null);
      setRestRemaining(null);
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
    const extraRest =
      restStartedAt !== null
        ? Math.max(0, Math.floor((now - restStartedAt) / 1000))
        : 0;
    const totalRestForSession = restSecondsTotal + extraRest;
    const durationSeconds = editingSessionId
      ? (sessions.find(s => s.id === editingSessionId)?.durationSeconds ?? 0)
      : startedAt
      ? Math.max(1, Math.floor((now - startedAt) / 1000))
      : 0;

    const session: WorkoutSession = {
      id: editingSessionId ?? newId(now),
      name: workoutName.trim() || 'Allenamento',
      date: editingSessionId
        ? (sessions.find(s => s.id === editingSessionId)?.date ?? new Date(now).toISOString())
        : new Date(now).toISOString(),
      durationSeconds,
      restSecondsTotal: Math.min(durationSeconds, totalRestForSession),
      templateId: activeTemplateId ?? undefined,
      exercises: exercises.map(ex => ({
        ...ex,
        sets: ex.sets.map(set => ({ ...set })),
      })),
    };

    const previousSessions = editingSessionId
      ? sessions.filter(s => s.id !== editingSessionId)
      : sessions;
    const newPRs = detectNewPRs(
      previousSessions,
      session.exercises,
      allExercises,
      preferences.unit
    );
    const bwSummary = summarizeSessionBodyweight(session, allExercises);

    const updatedSessions = editingSessionId
      ? sessions.map(old => (old.id === editingSessionId ? session : old))
      : [session, ...sessions];

    try {
      setSaving(true);
      await storage.saveSessions(updatedSessions);

      const wasEditing = Boolean(editingSessionId);
      setSessions(updatedSessions);
      setExercises([]);
      setUncompressedSnapshot(null);
      setCompressionSummary(null);
      setStartedAt(null);
      setActiveTemplateId(null);
      setRestRemaining(null);
      setRestSecondsTotal(0);
      setEditingSessionId(null);
      setSelectedSessionId(null);
      setScreen('home');

      if (wasEditing) {
        Alert.alert(
          'Modifiche salvate!',
          `La sessione è stata aggiornata.\n\n${session.exercises.length} esercizi · ${session.exercises.reduce((n, ex) => n + ex.sets.length, 0)} serie`
        );
      } else {
        // #10 + #56 Schermata celebrativa di fine allenamento con breakdown tempi, bodyweight e PR
        const restSecs = Math.min(durationSeconds, totalRestForSession);
        const execSecs = Math.max(0, durationSeconds - restSecs);
        const sessionSets = session.exercises.reduce((n, ex) => n + ex.sets.length, 0);
        const sessionDoneSets = session.exercises.reduce(
          (n, ex) => n + ex.sets.filter(st => st.completed).length,
          0
        );
        triggerHaptic(newPRs.length > 0 ? 'pr' : 'setComplete', preferences.hapticsEnabled);
        setLastSessionSummary({
          session,
          durationSeconds,
          restSeconds: restSecs,
          executionSeconds: execSecs,
          totalSets: sessionSets,
          completedSets: sessionDoneSets > 0 ? sessionDoneSets : sessionSets,
          totalVolumeKg: getSessionVolume(session, latestUserBodyWeightKg, allExercises),
          bodyweightRepsTotal: bwSummary.bodyweightReps,
          isometricSecondsTotal: bwSummary.isometricSeconds,
          newPRs,
        });
      }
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
  const completedSets = exercises.reduce(
    (n, ex) => n + ex.sets.filter(s => s.completed).length,
    0
  );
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
  const latestUserBodyWeightKg = getLatestUserBodyWeightKg(bodyMetrics);
  const exerciseStats = computeExerciseStats(sessions);
  const recordCount = exerciseStats.filter(s => s.maxWeight > 0).length;
  const selectedStat = exerciseStats.find(s => s.name === selectedStatName) ?? null;
  const nextScheduledTemplate = getNextScheduledTemplate(templates, sessions);
  const badges = computeBadges({ sessions, templates, bodyMetrics });
  const dayStreak = computeDayStreak(sessions);
  const weekStreak = computeWeeklyStreak(sessions);
  const adaptiveMuscleReport = useMemo(
    () =>
      buildAdaptiveMuscleReport({
        sessions,
        library: allExercises,
        preferences,
        period: 7,
      }),
    [sessions, allExercises, preferences]
  );
  const estimatedActiveMinutes = estimateWorkoutMinutes(
    exercises,
    allExercises,
    preferences.exerciseRestOverrides
  );
  const matchesGroup = (e: LibraryExercise, grp: string) =>
    grp === 'Tutti' ||
    e.group === grp ||
    (grp === 'Corpo libero' && isBodyweightMode(resolveTrackingMode(e.name, allExercises)));
  const pickerSuggestions = allExercises
    .filter(
      e =>
        matchesGroup(e, pickerGroup) &&
        e.name.toLocaleLowerCase('it-IT').includes(exerciseName.trim().toLocaleLowerCase('it-IT'))
    )
    .slice(0, 14);
  const libraryFiltered = allExercises.filter(
    e =>
      matchesGroup(e, libGroup) &&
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
      const lastNote = getLastExerciseNote(sessions, te.name);
      const exRest = getExerciseDefaultRest(
        te.name,
        allExercises,
        preferences.exerciseRestOverrides,
        defaultRestSeconds
      );
      return {
        id: exId,
        name: te.name,
        notes: lastNote ?? undefined,
        sets: Array.from({ length: Math.max(1, te.sets || 1) }, (_, i) => ({
          id: exId * 100 + i,
          weight: prev && prev[i] ? prev[i].weight : prev && prev[0] ? prev[0].weight : '',
          reps: prev && prev[i] ? prev[i].reps : prev && prev[0] ? prev[0].reps : '',
          rest: String(exRest),
          rpe: '',
          completed: false,
          toFailure: false,
        })),
      };
    });
    setWorkoutName(template.name);
    setActiveTemplateId(template.id);
    setEditingSessionId(null);
    setSelectedSessionId(null);
    setExercises(fromTemplate);
    setUncompressedSnapshot(null);
    setCompressionSummary(null);
    setExerciseName('');
    setNextId(fromTemplate.length + 1);
    setRestSecondsTotal(0);
    setStartedAt(Date.now());
    setShowDraftResumeModal(false);
    setScreen('workout');
  }

  return {
    preferences,
    updatePreferences,
    setExerciseRestOverride,
    t,
    trialRemainingDays,
    startFreeTrial,
    showDraftResumeModal,
    setShowDraftResumeModal,
    discardDraftNow,
    lastSessionSummary,
    setLastSessionSummary,
    livePrBanner,
    showOnboarding,
    setShowOnboarding,
    showGoalOnboarding,
    setShowGoalOnboarding,
    goals,
    addGoal,
    updateGoalStep,
    deleteGoal,
    uncompressedSnapshot,
    compressionSummary,
    estimatedActiveMinutes,
    applyTimeCompression,
    restoreFullWorkout,
    adaptiveMuscleReport,
    latestUserBodyWeightKg,
    restRemaining,
    setRestRemaining,
    restSecondsTotal,
    defaultRestSeconds,
    setDefaultRestSeconds,
    autoStartRest,
    setAutoStartRest,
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
    bodyMetrics,
    addBodyMetric,
    deleteBodyMetric,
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
    toggleSetCompleted,
    toggleSetFailure,
    applySuggestedWeight,
    addVoiceNote,
    removeVoiceNote,
    updateExerciseNotes,
    moveExercise,
    addSet,
    duplicateLastSet,
    removeSet,
    openSession,
    editSession,
    performDeleteSession,
    deleteSession,
    persistTemplates,
    saveWorkoutAsTemplate,
    addTemplateDirect,
    startFromTemplate,
    deleteTemplate,
    saveCustomExercises,
    addCustomExercise,
    removeCustomExercise,
    addTypedExercise,
    exportData,
    importDataFromJson,
    performDeleteAll,
    deleteAllData,
    finishWorkout,
    exitWorkout,
    totalSets,
    completedSets,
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
    nextScheduledTemplate,
    badges,
    dayStreak,
    weekStreak,
  };
}

export type WorkoutApp = ReturnType<typeof useWorkoutApp>;
