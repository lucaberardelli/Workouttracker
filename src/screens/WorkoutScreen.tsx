import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Chip } from '../components/Chip';
import { ExerciseGuideModal } from '../components/ExerciseGuideModal';
import { GROUPS } from '../constants';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import {
  getExerciseDefaultRest,
  getExerciseRecentHistory,
  getSmartLoadSuggestion,
} from '../logic/coaching';
import { resolveTrackingMode } from '../logic/bodyweight';
import {
  estimateOneRepMax,
  formatRestTime,
  getLastExercisePerformance,
} from '../logic/sessions';
import { styles } from '../styles';
import { useTheme } from '../theme';
import type { LibraryExercise } from '../types';
import { Alert } from '../utils/alert';
import {
  formatWeight,
  inputToKgString,
  kgStringToInput,
  kgToDisplay,
} from '../utils/units';
import {
  isVoiceRecordingSupported,
  playVoiceNote,
  startVoiceRecording,
  type ActiveRecorder,
} from '../utils/voiceNote';

const REST_PRESETS = [
  { sec: 30, label: '30s' },
  { sec: 60, label: '1m' },
  { sec: 90, label: '1m30' },
  { sec: 120, label: '2m' },
  { sec: 180, label: '3m' },
  { sec: 240, label: '4m' },
];

const EXERCISE_REST_CYCLE = [45, 60, 90, 120, 150, 180];

export function WorkoutScreen({ app }: { app: WorkoutApp }) {
  const { palette, fs } = useTheme();
  const [openNotesIds, setOpenNotesIds] = useState<Record<number, boolean>>({});
  const [openChartIds, setOpenChartIds] = useState<Record<number, boolean>>({});
  const [trainerMode, setTrainerMode] = useState(false);
  const [guideExercise, setGuideExercise] = useState<LibraryExercise | null>(null);
  const [recordingExId, setRecordingExId] = useState<number | null>(null);
  const [playingNoteId, setPlayingNoteId] = useState<string | null>(null);
  const recorderRef = useRef<ActiveRecorder | null>(null);

  const {
    preferences,
    setExerciseRestOverride,
    sessions,
    editingSessionId,
    workoutName,
    setWorkoutName,
    exerciseName,
    setExerciseName,
    exercises,
    setExercises,
    allExercises,
    saving,
    pickerGroup,
    setPickerGroup,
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
    saveWorkoutAsTemplate,
    addTypedExercise,
    finishWorkout,
    exitWorkout,
    totalSets,
    completedSets,
    pickerSuggestions,
    restRemaining,
    setRestRemaining,
    defaultRestSeconds,
    autoStartRest,
    setAutoStartRest,
    livePrBanner,
    compressionSummary,
    estimatedActiveMinutes,
    applyTimeCompression,
    restoreFullWorkout,
    setScreen,
    t,
  } = app;

  const unit = preferences.unit;
  const previousSessions = editingSessionId
    ? sessions.filter(s => s.id !== editingSessionId)
    : sessions;

  const toggleNotesVisibility = (exId: number) => {
    setOpenNotesIds(old => ({ ...old, [exId]: !old[exId] }));
  };

  const toggleChartVisibility = (exId: number) => {
    setOpenChartIds(old => ({ ...old, [exId]: !old[exId] }));
  };

  const openGuideFor = (exName: string) => {
    const found = allExercises.find(
      e => e.name.trim().toLocaleLowerCase('it-IT') === exName.trim().toLocaleLowerCase('it-IT')
    );
    setGuideExercise(found ?? { name: exName, group: 'Altro' });
  };

  const cycleExerciseRest = (exName: string, currentRest: number) => {
    const idx = EXERCISE_REST_CYCLE.indexOf(currentRest);
    const next = EXERCISE_REST_CYCLE[(idx + 1) % EXERCISE_REST_CYCLE.length];
    setExerciseRestOverride(exName, next);
  };

  const handleVoiceToggle = async (exId: number) => {
    if (recordingExId === exId && recorderRef.current) {
      const note = await recorderRef.current.stop();
      recorderRef.current = null;
      setRecordingExId(null);
      if (note) addVoiceNote(exId, note);
      return;
    }

    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
      setRecordingExId(null);
    }

    if (!isVoiceRecordingSupported()) {
      Alert.alert(
        'Microfono non disponibile',
        'La registrazione vocale rapida richiede un browser compatibile con accesso al microfono (Safari/Chrome HTTPS).'
      );
      return;
    }

    try {
      const rec = await startVoiceRecording();
      if (rec) {
        recorderRef.current = rec;
        setRecordingExId(exId);
      }
    } catch {
      Alert.alert('Permesso negato', 'Consenti l’accesso al microfono per registrare note vocali.');
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.container}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[styles.back, { color: palette.accent }]}>{t('backHome')}</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {/* #9 Modalità specchio / Vista Trainer */}
            <Pressable
              onPress={() => setTrainerMode(v => !v)}
              style={{
                backgroundColor: trainerMode ? palette.accent : palette.light,
                borderWidth: 1,
                borderColor: trainerMode ? palette.accent : palette.border,
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <Text
                style={{
                  color: trainerMode ? palette.accentText : palette.text,
                  fontSize: 11,
                  fontWeight: '800',
                }}
              >
                👁 {trainerMode ? t('normalMode') : t('trainerMode')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Banner celebrazione PR live (#17) */}
        {livePrBanner ? (
          <View
            style={{
              backgroundColor: `${palette.accent}24`,
              borderColor: palette.accent,
              borderWidth: 1.5,
              borderRadius: 14,
              padding: 12,
              marginTop: 12,
            }}
          >
            <Text
              style={{
                color: palette.accent,
                fontWeight: '900',
                fontSize: 14,
                textAlign: 'center',
              }}
            >
              {livePrBanner}
            </Text>
          </View>
        ) : null}

        {!trainerMode ? (
          <>
            <View style={styles.greeting}>
              <Text style={[styles.eyebrow, { color: palette.accent }]}>
                {editingSessionId ? 'MODIFICA SESSIONE' : 'REGISTRAZIONE · BOZZA ATTIVA'}
              </Text>
              <Text style={[styles.heading, { color: palette.text, fontSize: fs(30) }]}>
                Il tuo allenamento.
              </Text>
              <Text style={[styles.subtitle, { color: palette.muted }]}>
                Spunta ✓ per completare e avviare il recupero · 🔥 segna il cedimento.
              </Text>
            </View>

            <Text style={[styles.label, { color: palette.muted }]}>NOME ALLENAMENTO</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              value={workoutName}
              onChangeText={setWorkoutName}
              placeholder="Es. Petto e tricipiti"
              placeholderTextColor={palette.muted}
            />
          </>
        ) : (
          <View style={{ paddingTop: 14, paddingBottom: 8 }}>
            <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1.4 }}>
              VISTA TRAINER · ALTA LEGGIBILITÀ
            </Text>
            <Text style={{ color: palette.text, fontSize: 26, fontWeight: '900', marginTop: 4 }}>
              {workoutName}
            </Text>
          </View>
        )}

        {/* Timer di recupero globale */}
        <View
          style={[
            styles.exerciseCard,
            {
              backgroundColor: palette.surface,
              marginTop: 2,
              marginBottom: 8,
              paddingVertical: trainerMode ? 18 : 14,
              borderColor: restRemaining !== null ? palette.accent : palette.border,
              borderWidth: restRemaining !== null ? 2 : 1,
            },
          ]}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              gap: 8,
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.label, { color: palette.muted, marginBottom: 4 }]}>
                {t('restTimer')}
              </Text>
              <Text
                style={{
                  fontSize: trainerMode ? 48 : 28,
                  fontWeight: '900',
                  color: restRemaining !== null ? palette.accent : palette.text,
                }}
              >
                {restRemaining !== null ? formatRestTime(restRemaining) : t('ready')}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <Pressable
                style={[
                  styles.chip,
                  {
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderWidth: 1,
                    borderColor: autoStartRest ? palette.accent : palette.border,
                    backgroundColor: autoStartRest ? `${palette.accent}22` : palette.light,
                  },
                ]}
                onPress={() => setAutoStartRest(v => !v)}
              >
                <Text
                  style={{
                    color: autoStartRest ? palette.accent : palette.muted,
                    fontWeight: '800',
                    fontSize: 11,
                  }}
                >
                  Auto ✓ {autoStartRest ? 'ON' : 'OFF'}
                </Text>
              </Pressable>
              {restRemaining !== null ? (
                <Pressable
                  style={[
                    styles.chip,
                    {
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderWidth: 1,
                      borderColor: '#EF4444',
                      backgroundColor: 'rgba(239, 68, 68, 0.14)',
                    },
                  ]}
                  onPress={() => setRestRemaining(null)}
                >
                  <Text style={{ color: '#EF4444', fontWeight: '800', fontSize: 11 }}>Stop</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {REST_PRESETS.map(preset => {
              const isSelected = defaultRestSeconds === preset.sec;
              return (
                <Pressable
                  key={preset.sec}
                  style={[
                    styles.chip,
                    {
                      paddingHorizontal: trainerMode ? 14 : 11,
                      paddingVertical: trainerMode ? 9 : 7,
                      borderWidth: 1,
                      borderColor: isSelected ? palette.accent : palette.border,
                      backgroundColor: isSelected ? `${palette.accent}24` : palette.light,
                    },
                  ]}
                  onPress={() => setRestRemaining(preset.sec)}
                >
                  <Text
                    style={{
                      fontSize: trainerMode ? 14 : 12,
                      fontWeight: '800',
                      color: isSelected ? palette.accent : palette.text,
                    }}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* #2 Modalità "Ho solo X minuti" (Compressione intelligente non distruttiva) */}
        {exercises.length > 0 && !trainerMode ? (
          <View
            style={[
              styles.exerciseCard,
              {
                backgroundColor: palette.surface,
                borderColor: compressionSummary ? palette.accent : palette.border,
                marginTop: 4,
                marginBottom: 8,
                paddingVertical: 12,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
                gap: 8,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.label, { color: palette.muted, marginBottom: 2 }]}>
                  ⚡ HO SOLO X MINUTI
                </Text>
                <Text style={{ color: palette.text, fontSize: 12, fontWeight: '700' }}>
                  Durata stimata attuale: ~{estimatedActiveMinutes} min
                </Text>
              </View>
              {compressionSummary ? (
                <Pressable
                  onPress={restoreFullWorkout}
                  style={{
                    backgroundColor: palette.light,
                    borderColor: palette.accent,
                    borderWidth: 1,
                    borderRadius: 8,
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                  }}
                >
                  <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '800' }}>
                    Ripristina completa
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[20, 25, 30, 45].map(mins => {
                const active = compressionSummary?.targetMinutes === mins;
                return (
                  <Pressable
                    key={mins}
                    onPress={() => applyTimeCompression(mins)}
                    style={[
                      styles.chip,
                      {
                        paddingHorizontal: 11,
                        paddingVertical: 6,
                        borderWidth: 1,
                        borderColor: active ? palette.accent : palette.border,
                        backgroundColor: active ? `${palette.accent}24` : palette.light,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? palette.accent : palette.text,
                        fontSize: 11,
                        fontWeight: '800',
                      }}
                    >
                      {mins} min
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {compressionSummary ? (
              <Text
                style={{
                  color: palette.accent,
                  fontSize: 11,
                  fontWeight: '700',
                  marginTop: 8,
                  lineHeight: 16,
                }}
              >
                ✓ {compressionSummary.label}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: palette.text, fontSize: fs(17) }]}>
            Esercizi
          </Text>
          <Text style={[styles.mutedSmall, { color: palette.muted }]}>
            {exercises.length} ESERCIZI · {completedSets}/{totalSets} SERIE ✓
          </Text>
        </View>

        {/* Lista esercizi */}
        {exercises.map((ex, index) => {
          const mode = resolveTrackingMode(ex.name, allExercises);
          const lastPerf = getLastExercisePerformance(previousSessions, ex.name);
          const e1rm = mode === 'weight' ? estimateOneRepMax(ex.sets) : null;
          const suggestion = getSmartLoadSuggestion(
            previousSessions,
            ex.name,
            preferences.targetRpe,
            unit,
            allExercises
          );
          const historyPoints = getExerciseRecentHistory(previousSessions, ex.name, 8);
          const exRest = getExerciseDefaultRest(
            ex.name,
            allExercises,
            preferences.exerciseRestOverrides,
            defaultRestSeconds
          );
          const showNotes = Boolean(openNotesIds[ex.id] || (ex.notes && ex.notes.trim().length > 0));
          const showChart = Boolean(openChartIds[ex.id]);

          return (
            <View
              key={ex.id}
              style={[
                styles.exerciseCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.exerciseHeader}>
                <View style={styles.exerciseTitleRow}>
                  <Text style={[styles.exerciseNumber, { color: palette.accent }]}>
                    {String(index + 1).padStart(2, '0')}
                  </Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[
                        styles.exerciseTitle,
                        { color: palette.text, fontSize: trainerMode ? 22 : fs(15) },
                      ]}
                    >
                      {ex.name}
                    </Text>

                    {/* Soglia riposo personalizzabile per esercizio (#97) + guida (#64) + trend (#11) */}
                    {!trainerMode ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                        <Pressable
                          onPress={() => cycleExerciseRest(ex.name, exRest)}
                          style={{
                            backgroundColor: palette.light,
                            borderColor: palette.border,
                            borderWidth: 1,
                            borderRadius: 8,
                            paddingHorizontal: 7,
                            paddingVertical: 3,
                          }}
                        >
                          <Text style={{ color: palette.muted, fontSize: 10, fontWeight: '700' }}>
                            ⏱ Riposo: {exRest}s
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => openGuideFor(ex.name)}
                          style={{
                            backgroundColor: palette.light,
                            borderColor: palette.border,
                            borderWidth: 1,
                            borderRadius: 8,
                            paddingHorizontal: 7,
                            paddingVertical: 3,
                          }}
                        >
                          <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '700' }}>
                            ? Tecnica
                          </Text>
                        </Pressable>
                        {historyPoints.length > 0 ? (
                          <Pressable
                            onPress={() => toggleChartVisibility(ex.id)}
                            style={{
                              backgroundColor: showChart ? `${palette.accent}22` : palette.light,
                              borderColor: showChart ? palette.accent : palette.border,
                              borderWidth: 1,
                              borderRadius: 8,
                              paddingHorizontal: 7,
                              paddingVertical: 3,
                            }}
                          >
                            <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '700' }}>
                              📈 Trend ({historyPoints.length})
                            </Text>
                          </Pressable>
                        ) : null}
                        {isVoiceRecordingSupported() ? (
                          <Pressable
                            onPress={() => {
                              void handleVoiceToggle(ex.id);
                            }}
                            style={{
                              backgroundColor:
                                recordingExId === ex.id ? 'rgba(239,68,68,0.2)' : palette.light,
                              borderColor: recordingExId === ex.id ? '#EF4444' : palette.border,
                              borderWidth: 1,
                              borderRadius: 8,
                              paddingHorizontal: 7,
                              paddingVertical: 3,
                            }}
                          >
                            <Text
                              style={{
                                color: recordingExId === ex.id ? '#EF4444' : palette.muted,
                                fontSize: 10,
                                fontWeight: '700',
                              }}
                            >
                              {recordingExId === ex.id ? '⏹ Stop Rec' : '🎙 Vocale'}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    ) : null}

                    {lastPerf ? (
                      <Text style={[styles.activityDate, { color: palette.accent, marginTop: 5 }]}>
                        Ultima volta: {lastPerf}
                      </Text>
                    ) : null}
                    {e1rm !== null ? (
                      <Text style={[styles.activityDate, { color: palette.muted, marginTop: 2 }]}>
                        1RM stimato oggi: {formatWeight(e1rm, unit)}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {!trainerMode ? (
                  <View style={styles.exerciseActionRow}>
                    {exercises.length > 1 ? (
                      <>
                        <Pressable
                          onPress={() => moveExercise(ex.id, 'up')}
                          disabled={index === 0}
                          style={[
                            styles.iconBtn,
                            { backgroundColor: palette.light, borderColor: palette.border },
                            index === 0 && { opacity: 0.35 },
                          ]}
                          hitSlop={4}
                        >
                          <Text style={[styles.iconBtnText, { color: palette.muted }]}>↑</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => moveExercise(ex.id, 'down')}
                          disabled={index === exercises.length - 1}
                          style={[
                            styles.iconBtn,
                            { backgroundColor: palette.light, borderColor: palette.border },
                            index === exercises.length - 1 && { opacity: 0.35 },
                          ]}
                          hitSlop={4}
                        >
                          <Text style={[styles.iconBtnText, { color: palette.muted }]}>↓</Text>
                        </Pressable>
                      </>
                    ) : null}
                    <Pressable
                      onPress={() => toggleNotesVisibility(ex.id)}
                      style={[
                        styles.iconBtn,
                        {
                          backgroundColor: palette.light,
                          borderColor: showNotes ? palette.accent : palette.border,
                        },
                      ]}
                      hitSlop={4}
                    >
                      <Text
                        style={[
                          styles.iconBtnText,
                          { color: showNotes ? palette.accent : palette.muted },
                        ]}
                      >
                        ✎
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setExercises(old => old.filter(x => x.id !== ex.id))}
                      hitSlop={6}
                      style={[
                        styles.iconBtn,
                        {
                          borderColor: 'rgba(239, 68, 68, 0.35)',
                          backgroundColor: 'rgba(239, 68, 68, 0.12)',
                        },
                      ]}
                    >
                      <Text style={[styles.iconBtnText, { color: '#EF4444' }]}>✕</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>

              {/* #5 Auto-incremento intelligente & #96 Suggerimento RPE */}
              {suggestion && !trainerMode ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    backgroundColor:
                      suggestion.kind === 'increase'
                        ? `${palette.accent}18`
                        : suggestion.kind === 'deload'
                        ? 'rgba(245, 158, 11, 0.14)'
                        : palette.light,
                    borderColor:
                      suggestion.kind === 'increase'
                        ? palette.accent
                        : suggestion.kind === 'deload'
                        ? '#F59E0B'
                        : palette.border,
                    borderWidth: 1,
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    marginBottom: 10,
                  }}
                >
                  <Text style={{ color: palette.text, fontSize: 11, flex: 1, minWidth: 0, lineHeight: 16 }}>
                    ⚡ {suggestion.reason}
                  </Text>
                  {mode === 'weight' || mode === 'bodyweight_weighted' ? (
                    <Pressable
                      onPress={() => applySuggestedWeight(ex.id, suggestion.recommendedKg)}
                      style={{
                        backgroundColor: palette.accent,
                        borderRadius: 8,
                        paddingHorizontal: 9,
                        paddingVertical: 5,
                        flexShrink: 0,
                      }}
                    >
                      <Text style={{ color: palette.accentText, fontSize: 11, fontWeight: '900' }}>
                        Applica
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {/* #11 Mini-grafico integrato dell'andamento carico (ultime 8 sessioni) */}
              {showChart && historyPoints.length > 0 ? (
                <View
                  style={{
                    backgroundColor: palette.light,
                    borderColor: palette.border,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 10,
                    marginBottom: 10,
                  }}
                >
                  <Text style={{ color: palette.muted, fontSize: 10, fontWeight: '800', marginBottom: 8 }}>
                    PROGRESSIONE CARICO MAX ({unit.toUpperCase()}) · ULTIME {historyPoints.length} SESSIONI
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 84 }}>
                    {(() => {
                      const vals = historyPoints.map(p => kgToDisplay(p.maxWeightKg, unit));
                      const maxV = Math.max(1, ...vals);
                      return historyPoints.map((pt, i) => (
                        <View key={`${pt.date}-${i}`} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                          <Text style={{ color: palette.text, fontSize: 9, fontWeight: '700', marginBottom: 3 }}>
                            {vals[i]}
                          </Text>
                          <View
                            style={{
                              width: '72%',
                              height: Math.max(8, Math.round((vals[i] / maxV) * 46)),
                              backgroundColor: palette.accent,
                              borderRadius: 4,
                            }}
                          />
                          <Text style={{ color: palette.muted, fontSize: 8, marginTop: 3 }}>
                            {new Date(pt.date).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })}
                          </Text>
                        </View>
                      ));
                    })()}
                  </View>
                </View>
              ) : null}

              {/* #2 Appunti persistenti per esercizio */}
              {showNotes && !trainerMode ? (
                <TextInput
                  style={[
                    styles.notesInput,
                    {
                      backgroundColor: palette.light,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={ex.notes ?? ''}
                  onChangeText={v => updateExerciseNotes(ex.id, v)}
                  placeholder="Appunti esercizio (presa, panca 30°, sensazione muscolare...)"
                  placeholderTextColor={palette.muted}
                />
              ) : null}

              {/* #7 Note vocali registrate per questo esercizio */}
              {ex.voiceNotes && ex.voiceNotes.length > 0 && !trainerMode ? (
                <View style={{ gap: 6, marginBottom: 10 }}>
                  {ex.voiceNotes.map(vn => (
                    <View
                      key={vn.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: palette.light,
                        borderColor: palette.border,
                        borderWidth: 1,
                        borderRadius: 10,
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                      }}
                    >
                      <Pressable
                        onPress={() => {
                          setPlayingNoteId(vn.id);
                          playVoiceNote(vn.dataUrl, () => setPlayingNoteId(null));
                        }}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}
                      >
                        <Text style={{ color: palette.accent, fontWeight: '900', fontSize: 13 }}>
                          {playingNoteId === vn.id ? '🔊 In riproduzione...' : '▶ Nota vocale'}
                        </Text>
                        <Text style={{ color: palette.muted, fontSize: 11 }}>{vn.durationSec}s</Text>
                      </Pressable>
                      <Pressable onPress={() => removeVoiceNote(ex.id, vn.id)} hitSlop={8}>
                        <Text style={{ color: '#EF4444', fontSize: 11, fontWeight: '800' }}>✕</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}

              {/* Intestazione colonne adattata a pesi vs corpo libero / isometrici */}
              {!trainerMode ? (
                <View style={[styles.tableHeader, { gap: 4 }]}>
                  <Text style={[styles.tableLabel, { color: palette.muted, flex: 0, width: 22 }]}>#</Text>
                  <Text style={[styles.tableLabel, { color: palette.muted, flex: 1.2 }]}>
                    {mode === 'bodyweight_time'
                      ? 'HOLD'
                      : mode === 'bodyweight_reps'
                      ? 'CORPO'
                      : mode === 'bodyweight_weighted'
                      ? `±${unit.toUpperCase()}`
                      : unit.toUpperCase()}
                  </Text>
                  <Text style={[styles.tableLabel, { color: palette.muted, flex: 0.95 }]}>
                    {mode === 'bodyweight_time' ? 'SEC' : 'REPS'}
                  </Text>
                  <Text style={[styles.tableLabel, { color: palette.muted, flex: 0.8 }]}>RPE</Text>
                  <Text style={[styles.tableLabel, { color: palette.muted, flex: 0, width: 26 }]}>🔥</Text>
                  <Text style={[styles.tableLabel, { color: palette.muted, flex: 0, width: 30 }]}>✓</Text>
                  <View style={{ width: 24, flexShrink: 0 }} />
                </View>
              ) : null}

              {/* Righe serie */}
              {ex.sets.map((s, setIdx) =>
                trainerMode ? (
                  /* Vista Trainer: caratteri grandi ad alta leggibilità (#9) */
                  <View
                    key={s.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: s.completed ? `${palette.accent}22` : palette.light,
                      borderColor: s.completed ? palette.accent : palette.border,
                      borderWidth: 1,
                      borderRadius: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      marginBottom: 8,
                      gap: 10,
                    }}
                  >
                    <Text style={{ color: palette.accent, fontSize: 18, fontWeight: '900', width: 36 }}>
                      #{setIdx + 1}
                    </Text>
                    <Text style={{ color: palette.text, fontSize: 22, fontWeight: '900', flex: 1 }}>
                      {mode === 'bodyweight_time'
                        ? `${s.durationSec || s.reps || '0'}s hold`
                        : mode === 'bodyweight_reps'
                        ? `BW × ${s.reps || '0'} reps`
                        : `${kgStringToInput(s.weight, unit) || (mode === 'bodyweight_weighted' ? 'BW' : '0')} ${mode === 'bodyweight_weighted' && !s.weight ? '' : unit} × ${s.reps || '0'}`}
                      {s.toFailure ? ' 🔥' : ''}
                    </Text>
                    <Pressable
                      onPress={() => toggleSetCompleted(ex.id, s.id)}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        backgroundColor: s.completed ? palette.accent : palette.surface,
                        borderColor: s.completed ? palette.accent : palette.border,
                        borderWidth: 1.5,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text
                        style={{
                          color: s.completed ? palette.accentText : palette.muted,
                          fontSize: 20,
                          fontWeight: '900',
                        }}
                      >
                        ✓
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  /* Vista Standard compatta mobile: #1 | Carico/BW | Reps/Sec | RPE | 🔥 | ✓ | ✕ */
                  <View
                    key={s.id}
                    style={[
                      styles.setRow,
                      { gap: 4 },
                      s.completed && { backgroundColor: `${palette.accent}18` },
                    ]}
                  >
                    <Text style={[styles.setNumber, { color: palette.accent, width: 22 }]}>
                      #{setIdx + 1}
                    </Text>
                    {mode === 'bodyweight_reps' || mode === 'bodyweight_time' ? (
                      <View
                        style={[
                          styles.setInput,
                          {
                            flex: 1.2,
                            backgroundColor: palette.light,
                            borderColor: palette.border,
                            justifyContent: 'center',
                            alignItems: 'center',
                          },
                        ]}
                      >
                        <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '800' }}>
                          {mode === 'bodyweight_time' ? '⏱ BW' : 'BW'}
                        </Text>
                      </View>
                    ) : (
                      <TextInput
                        style={[
                          styles.setInput,
                          {
                            flex: 1.2,
                            backgroundColor: palette.light,
                            borderColor: s.completed ? `${palette.accent}70` : palette.border,
                            color: palette.text,
                          },
                        ]}
                        value={kgStringToInput(s.weight, unit)}
                        onChangeText={v =>
                          updateSet(ex.id, s.id, 'weight', inputToKgString(v, unit))
                        }
                        keyboardType={
                          mode === 'bodyweight_weighted'
                            ? 'numbers-and-punctuation'
                            : 'decimal-pad'
                        }
                        placeholder={mode === 'bodyweight_weighted' ? '±0' : unit}
                        placeholderTextColor={palette.muted}
                        selectTextOnFocus
                      />
                    )}
                    <TextInput
                      style={[
                        styles.setInput,
                        {
                          flex: 0.95,
                          backgroundColor: palette.light,
                          borderColor: s.completed ? `${palette.accent}70` : palette.border,
                          color: palette.text,
                        },
                      ]}
                      value={mode === 'bodyweight_time' ? s.durationSec ?? s.reps : s.reps}
                      onChangeText={v =>
                        updateSet(
                          ex.id,
                          s.id,
                          mode === 'bodyweight_time' ? 'durationSec' : 'reps',
                          v
                        )
                      }
                      keyboardType="number-pad"
                      placeholder={mode === 'bodyweight_time' ? 'Sec' : 'Reps'}
                      placeholderTextColor={palette.muted}
                      selectTextOnFocus
                    />
                    <TextInput
                      style={[
                        styles.setInput,
                        {
                          flex: 0.8,
                          backgroundColor: palette.light,
                          borderColor: s.completed ? `${palette.accent}70` : palette.border,
                          color: palette.text,
                        },
                      ]}
                      value={s.rpe}
                      onChangeText={v => updateSet(ex.id, s.id, 'rpe', v)}
                      keyboardType="decimal-pad"
                      placeholder="RPE"
                      placeholderTextColor={palette.muted}
                      maxLength={4}
                      selectTextOnFocus
                    />
                    {/* #13 Flag cedimento muscolare */}
                    <Pressable
                      onPress={() => toggleSetFailure(ex.id, s.id)}
                      style={{
                        width: 26,
                        height: 36,
                        borderRadius: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: s.toFailure ? 'rgba(245, 158, 11, 0.25)' : palette.light,
                        borderWidth: 1,
                        borderColor: s.toFailure ? '#F59E0B' : palette.border,
                        flexShrink: 0,
                      }}
                      hitSlop={4}
                      accessibilityLabel={`Cedimento serie ${setIdx + 1}`}
                    >
                      <Text style={{ fontSize: 12, opacity: s.toFailure ? 1 : 0.45 }}>🔥</Text>
                    </Pressable>
                    {/* Check completamento serie */}
                    <Pressable
                      onPress={() => toggleSetCompleted(ex.id, s.id)}
                      style={[
                        styles.setCheckBtn,
                        {
                          width: 30,
                          backgroundColor: s.completed ? palette.accent : palette.light,
                          borderColor: s.completed ? palette.accent : palette.border,
                        },
                      ]}
                      hitSlop={4}
                      accessibilityLabel={`Segna serie ${setIdx + 1} completata`}
                    >
                      <Text
                        style={[
                          styles.setCheckText,
                          { color: s.completed ? palette.accentText : palette.muted },
                        ]}
                      >
                        ✓
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => removeSet(ex.id, s.id)}
                      style={[styles.setRemoveBtn, { width: 24 }]}
                      hitSlop={4}
                      accessibilityLabel={`Rimuovi serie ${setIdx + 1}`}
                    >
                      <Text style={styles.setRemoveText}>✕</Text>
                    </Pressable>
                  </View>
                )
              )}

              {/* Azioni serie: + Aggiungi serie & #14 + Duplica serie */}
              <View
                style={[
                  styles.addSet,
                  {
                    borderTopColor: palette.border,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  },
                ]}
              >
                <Pressable onPress={() => addSet(ex.id)} hitSlop={6}>
                  <Text style={[styles.addSetText, { color: palette.accent }]}>
                    {t('addSet')}
                  </Text>
                </Pressable>
                {ex.sets.length > 0 ? (
                  <Pressable onPress={() => duplicateLastSet(ex.id)} hitSlop={6}>
                    <Text style={[styles.addSetText, { color: palette.muted }]}>
                      {t('duplicateSet')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        })}

        {/* Aggiunta esercizio */}
        {!trainerMode ? (
          <View
            style={[
              styles.addExerciseCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.label, { color: palette.muted }]}>AGGIUNGI ESERCIZIO</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.light,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              value={exerciseName}
              onChangeText={setExerciseName}
              placeholder="Cerca o scrivi esercizio (es. Panca piana)"
              placeholderTextColor={palette.muted}
              onSubmitEditing={addTypedExercise}
              returnKeyType="done"
            />

            <View style={styles.quickExercises}>
              {['Tutti', ...GROUPS].map(g => (
                <Chip
                  key={g}
                  label={g}
                  active={pickerGroup === g}
                  onPress={() => setPickerGroup(g)}
                />
              ))}
            </View>

            <View style={styles.quickExercises}>
              {pickerSuggestions.map(e => (
                <Pressable
                  key={`${e.group}-${e.name}`}
                  style={[styles.chip, { backgroundColor: palette.light }]}
                  onPress={() => addExercise(e.name)}
                >
                  <Text style={[styles.chipText, { color: palette.text }]}>+ {e.name}</Text>
                </Pressable>
              ))}
              {pickerSuggestions.length === 0 ? (
                <Text style={[styles.empty, { color: palette.muted }]}>
                  Nessun esercizio trovato: usa «Aggiungi esercizio personalizzato» per crearlo.
                </Text>
              ) : null}
            </View>

            <Pressable
              style={[styles.secondaryButton, { borderColor: palette.accent }]}
              onPress={addTypedExercise}
            >
              <Text style={[styles.secondaryButtonText, { color: palette.accent }]}>
                Aggiungi esercizio personalizzato
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Salva come scheda */}
        <Pressable
          style={[styles.secondaryButton, { marginTop: 18, borderColor: palette.accent }]}
          onPress={() => {
            void saveWorkoutAsTemplate();
          }}
        >
          <Text style={[styles.secondaryButtonText, { color: palette.accent }]}>
            {t('saveTemplate')}
          </Text>
        </Pressable>

        {/* Termina e salva allenamento */}
        <Pressable
          style={[
            styles.finishButton,
            { backgroundColor: palette.accent },
            saving && styles.disabledButton,
          ]}
          onPress={() => {
            void finishWorkout();
          }}
          disabled={saving}
        >
          <Text style={[styles.finishText, { color: palette.accentText }]}>
            {saving
              ? 'Salvataggio in corso...'
              : editingSessionId
              ? 'Salva modifiche →'
              : t('finishSave')}
          </Text>
        </Pressable>

        {exercises.length > 0 || editingSessionId ? (
          <Pressable
            style={[
              styles.secondaryButton,
              { marginTop: 12, borderColor: '#E58A8A' },
            ]}
            onPress={exitWorkout}
          >
            <Text style={[styles.secondaryButtonText, { color: '#E58A8A' }]}>
              Annulla allenamento
            </Text>
          </Pressable>
        ) : null}

        <Text style={[styles.footer, { color: palette.muted }]}>
          BOZZA SALVATA AUTOMATICAMENTE · OFFLINE-FIRST ATTIVO
        </Text>
      </View>

      <ExerciseGuideModal
        exercise={guideExercise}
        onClose={() => setGuideExercise(null)}
      />
    </ScrollView>
  );
}
