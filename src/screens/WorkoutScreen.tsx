import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Chip } from '../components/Chip';
import { GROUPS } from '../constants';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import {
  estimateOneRepMax,
  formatRestTime,
  getLastExercisePerformance,
} from '../logic/sessions';
import { styles } from '../styles';
import { C } from '../theme';

const REST_PRESETS = [
  { sec: 30, label: '30s' },
  { sec: 60, label: '1m' },
  { sec: 90, label: '1m30' },
  { sec: 120, label: '2m' },
  { sec: 180, label: '3m' },
  { sec: 240, label: '4m' },
];

export function WorkoutScreen({ app }: { app: WorkoutApp }) {
  const [openNotesIds, setOpenNotesIds] = useState<Record<number, boolean>>({});

  const {
    sessions,
    editingSessionId,
    workoutName,
    setWorkoutName,
    exerciseName,
    setExerciseName,
    exercises,
    setExercises,
    saving,
    pickerGroup,
    setPickerGroup,
    addExercise,
    updateSet,
    toggleSetCompleted,
    updateExerciseNotes,
    moveExercise,
    addSet,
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
    setScreen,
  } = app;

  const previousSessions = editingSessionId
    ? sessions.filter(s => s.id !== editingSessionId)
    : sessions;

  const toggleNotesVisibility = (exId: number) => {
    setOpenNotesIds(old => ({ ...old, [exId]: !old[exId] }));
  };

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={styles.back}>← Torna alla Home</Text>
          </Pressable>
          <Text style={styles.brandPro}>
            {editingSessionId ? 'MODIFICA SESSIONE' : 'NUOVA SESSIONE'}
          </Text>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>REGISTRAZIONE · SALVATAGGIO BOZZA ATTIVO</Text>
          <Text style={styles.heading}>Il tuo allenamento.</Text>
          <Text style={styles.subtitle}>
            Spunta ✓ ogni serie completata per avviare il recupero automatico.
          </Text>
        </View>

        <Text style={styles.label}>NOME ALLENAMENTO</Text>
        <TextInput
          style={styles.input}
          value={workoutName}
          onChangeText={setWorkoutName}
          placeholder="Es. Petto e tricipiti"
          placeholderTextColor={C.muted}
        />

        {/* Timer di recupero globale (con avviso sonoro + auto-avvio al ✓) */}
        <View
          style={[
            styles.exerciseCard,
            {
              marginTop: 2,
              marginBottom: 8,
              paddingVertical: 14,
              borderColor: restRemaining !== null ? C.accent : C.border,
              borderWidth: restRemaining !== null ? 1.5 : 1,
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
              <Text style={[styles.label, { marginBottom: 4 }]}>TIMER RECUPERO</Text>
              <Text
                style={[
                  styles.exerciseTitle,
                  {
                    fontSize: 26,
                    fontWeight: '800',
                    color: restRemaining !== null ? C.accent : C.text,
                  },
                ]}
              >
                {restRemaining !== null ? formatRestTime(restRemaining) : 'Pronto'}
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
                    borderColor: autoStartRest ? C.accent : C.border,
                    backgroundColor: autoStartRest ? 'rgba(16, 185, 129, 0.14)' : C.light,
                  },
                ]}
                onPress={() => setAutoStartRest(v => !v)}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: autoStartRest ? C.accent : C.muted,
                      fontWeight: '800',
                      fontSize: 11,
                    },
                  ]}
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
                  <Text
                    style={[
                      styles.chipText,
                      { color: '#EF4444', fontWeight: '800', fontSize: 11 },
                    ]}
                  >
                    Stop
                  </Text>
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
                      paddingHorizontal: 11,
                      paddingVertical: 7,
                      borderWidth: 1,
                      borderColor: isSelected ? C.accent : C.border,
                      backgroundColor: isSelected ? 'rgba(16, 185, 129, 0.18)' : C.light,
                    },
                  ]}
                  onPress={() => setRestRemaining(preset.sec)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        fontSize: 12,
                        fontWeight: '700',
                        color: isSelected ? C.accent : C.text,
                      },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Esercizi</Text>
          <Text style={styles.mutedSmall}>
            {exercises.length} ESERCIZI · {completedSets}/{totalSets} SERIE ✓
          </Text>
        </View>

        {/* Lista esercizi della sessione */}
        {exercises.map((ex, index) => {
          const lastPerf = getLastExercisePerformance(previousSessions, ex.name);
          const e1rm = estimateOneRepMax(ex.sets);
          const showNotes = Boolean(openNotesIds[ex.id] || (ex.notes && ex.notes.trim().length > 0));

          return (
            <View key={ex.id} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <View style={styles.exerciseTitleRow}>
                  <Text style={styles.exerciseNumber}>
                    {String(index + 1).padStart(2, '0')}
                  </Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.exerciseTitle}>{ex.name}</Text>
                    {lastPerf ? (
                      <Text style={[styles.activityDate, { color: C.accent, marginTop: 4 }]}>
                        Ultima volta: {lastPerf}
                      </Text>
                    ) : null}
                    {e1rm !== null ? (
                      <Text style={[styles.activityDate, { marginTop: 2 }]}>
                        1RM stimato oggi: {e1rm.toLocaleString('it-IT')} kg
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.exerciseActionRow}>
                  {exercises.length > 1 ? (
                    <>
                      <Pressable
                        onPress={() => moveExercise(ex.id, 'up')}
                        disabled={index === 0}
                        style={[styles.iconBtn, index === 0 && { opacity: 0.35 }]}
                        hitSlop={4}
                        accessibilityLabel="Sposta esercizio su"
                      >
                        <Text style={styles.iconBtnText}>↑</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => moveExercise(ex.id, 'down')}
                        disabled={index === exercises.length - 1}
                        style={[
                          styles.iconBtn,
                          index === exercises.length - 1 && { opacity: 0.35 },
                        ]}
                        hitSlop={4}
                        accessibilityLabel="Sposta esercizio giù"
                      >
                        <Text style={styles.iconBtnText}>↓</Text>
                      </Pressable>
                    </>
                  ) : null}
                  <Pressable
                    onPress={() => toggleNotesVisibility(ex.id)}
                    style={[
                      styles.iconBtn,
                      showNotes && { borderColor: C.accent },
                    ]}
                    hitSlop={4}
                    accessibilityLabel="Note esercizio"
                  >
                    <Text
                      style={[
                        styles.iconBtnText,
                        showNotes && { color: C.accent },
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
                    accessibilityLabel={`Rimuovi ${ex.name}`}
                  >
                    <Text style={[styles.iconBtnText, { color: '#EF4444' }]}>✕</Text>
                  </Pressable>
                </View>
              </View>

              {showNotes ? (
                <TextInput
                  style={styles.notesInput}
                  value={ex.notes ?? ''}
                  onChangeText={v => updateExerciseNotes(ex.id, v)}
                  placeholder="Note (es. panca 30°, fermo 1s, presa media...)"
                  placeholderTextColor={C.muted}
                />
              ) : null}

              {/* Intestazione colonne allineata alla singola riga serie */}
              <View style={styles.tableHeader}>
                <Text style={[styles.tableLabel, { flex: 0, width: 24 }]}>#</Text>
                <Text style={[styles.tableLabel, { flex: 1.25 }]}>KG</Text>
                <Text style={[styles.tableLabel, { flex: 1 }]}>REPS</Text>
                <Text style={[styles.tableLabel, { flex: 0.85 }]}>RPE</Text>
                <Text style={[styles.tableLabel, { flex: 0, width: 32 }]}>✓</Text>
                <View style={{ width: 26, flexShrink: 0 }} />
              </View>

              {/* Righe serie: #1 | Kg | Reps | RPE | ✓ | ✕ */}
              {ex.sets.map((s, setIdx) => (
                <View
                  key={s.id}
                  style={[styles.setRow, s.completed && styles.setRowCompleted]}
                >
                  <Text style={styles.setNumber}>#{setIdx + 1}</Text>
                  <TextInput
                    style={[
                      styles.setInput,
                      { flex: 1.25 },
                      s.completed && styles.setInputCompleted,
                    ]}
                    value={s.weight}
                    onChangeText={v => updateSet(ex.id, s.id, 'weight', v)}
                    keyboardType="decimal-pad"
                    placeholder="Kg"
                    placeholderTextColor={C.muted}
                    selectTextOnFocus
                  />
                  <TextInput
                    style={[
                      styles.setInput,
                      { flex: 1 },
                      s.completed && styles.setInputCompleted,
                    ]}
                    value={s.reps}
                    onChangeText={v => updateSet(ex.id, s.id, 'reps', v)}
                    keyboardType="number-pad"
                    placeholder="Reps"
                    placeholderTextColor={C.muted}
                    selectTextOnFocus
                  />
                  <TextInput
                    style={[
                      styles.setInput,
                      { flex: 0.85 },
                      s.completed && styles.setInputCompleted,
                    ]}
                    value={s.rpe}
                    onChangeText={v => updateSet(ex.id, s.id, 'rpe', v)}
                    keyboardType="decimal-pad"
                    placeholder="1-10"
                    placeholderTextColor={C.muted}
                    maxLength={4}
                    selectTextOnFocus
                  />
                  <Pressable
                    onPress={() => toggleSetCompleted(ex.id, s.id)}
                    style={[
                      styles.setCheckBtn,
                      s.completed && styles.setCheckBtnDone,
                    ]}
                    hitSlop={4}
                    accessibilityLabel={`Segna serie ${setIdx + 1} completata`}
                  >
                    <Text
                      style={[
                        styles.setCheckText,
                        s.completed && styles.setCheckTextDone,
                      ]}
                    >
                      ✓
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => removeSet(ex.id, s.id)}
                    style={styles.setRemoveBtn}
                    hitSlop={4}
                    accessibilityLabel={`Rimuovi serie ${setIdx + 1}`}
                  >
                    <Text style={styles.setRemoveText}>✕</Text>
                  </Pressable>
                </View>
              ))}

              <Pressable style={styles.addSet} onPress={() => addSet(ex.id)}>
                <Text style={styles.addSetText}>+ Aggiungi serie</Text>
              </Pressable>
            </View>
          );
        })}

        {/* Aggiunta esercizio con filtri muscolari e suggerimenti rapidi */}
        <View style={styles.addExerciseCard}>
          <Text style={styles.label}>AGGIUNGI ESERCIZIO</Text>
          <TextInput
            style={styles.input}
            value={exerciseName}
            onChangeText={setExerciseName}
            placeholder="Cerca o scrivi esercizio (es. Panca piana)"
            placeholderTextColor={C.muted}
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
                style={styles.chip}
                onPress={() => addExercise(e.name)}
              >
                <Text style={styles.chipText}>+ {e.name}</Text>
              </Pressable>
            ))}
            {pickerSuggestions.length === 0 ? (
              <Text style={styles.empty}>
                Nessun esercizio trovato: usa «Aggiungi esercizio personalizzato» per crearlo.
              </Text>
            ) : null}
          </View>

          <Pressable style={styles.secondaryButton} onPress={addTypedExercise}>
            <Text style={styles.secondaryButtonText}>
              Aggiungi esercizio personalizzato
            </Text>
          </Pressable>
        </View>

        {/* Salva come scheda (Template) */}
        <Pressable
          style={[styles.secondaryButton, { marginTop: 18 }]}
          onPress={() => {
            void saveWorkoutAsTemplate();
          }}
        >
          <Text style={styles.secondaryButtonText}>Salva come scheda (Template)</Text>
        </Pressable>

        {/* Termina e salva allenamento */}
        <Pressable
          style={[styles.finishButton, saving && styles.disabledButton]}
          onPress={() => {
            void finishWorkout();
          }}
          disabled={saving}
        >
          <Text style={styles.finishText}>
            {saving
              ? 'Salvataggio in corso...'
              : editingSessionId
              ? 'Salva modifiche →'
              : 'Termina e salva allenamento →'}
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

        <Text style={styles.footer}>
          BOZZA SALVATA AUTOMATICAMENTE · I TUOI DATI SONO AL SICURO
        </Text>
      </View>
    </ScrollView>
  );
}
