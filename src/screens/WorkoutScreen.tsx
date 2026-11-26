// @ts-nocheck
import React from 'react';
import { ScrollView, Text, View, Pressable, TextInput } from 'react-native';
import { Chip } from '../components/Chip';
import { GROUPS } from '../constants';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles } from '../styles';
import { C } from '../theme';
import { getLastExercisePerformance, estimateOneRepMax } from '../logic/sessions';

export function WorkoutScreen({ app }: { app: WorkoutApp }) {
  const {
    sessions,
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
    addSet,
    removeSet,
    saveWorkoutAsTemplate,
    addTypedExercise,
    finishWorkout,
    exitWorkout,
    totalSets,
    pickerSuggestions,
    restRemaining,
    setRestRemaining,
  } = app;

  return () => clearTimeout(timer);
  const {
    sessions,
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
    addSet,
    removeSet,
    saveWorkoutAsTemplate,
    addTypedExercise,
    finishWorkout,
    exitWorkout,
    totalSets,
    pickerSuggestions,
  } = app;

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => app.setScreen('home')}>
            <Text style={styles.back}>← Torna alla Home</Text>
          </Pressable>
          <Text style={styles.brandPro}>NUOVA SESSIONE</Text>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>REGISTRAZIONE</Text>
          <Text style={styles.heading}>Il tuo allenamento.</Text>
          <Text style={styles.subtitle}>
            Registra ogni serie, senza perdere dettagli.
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

        <View style={[
          styles.exerciseCard,
          {
            marginTop: 14,
            marginBottom: 8,
            paddingVertical: 14,
            borderColor: restRemaining !== null ? C.accent : C.border,
            borderWidth: restRemaining !== null ? 1.5 : 1,
          }
        ]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={styles.label}>TIMER RECUPERO</Text>
              <Text style={[styles.exerciseTitle, { fontSize: 24, fontWeight: '800', color: restRemaining !== null ? C.accent : C.text, marginTop: 2 }]}>
                {restRemaining !== null
                  ? `${Math.floor(restRemaining / 60)}:${String(restRemaining % 60).padStart(2, '0')}`
                  : 'Pronto'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[30, 60, 90, 120, 180, 240].map(sec => (
                <Pressable
                  key={sec}
                  style={[styles.chip, { paddingHorizontal: 10, paddingVertical: 6 }]}
                  onPress={() => setRestRemaining(sec)}
                >
                  <Text style={styles.chipText}>{sec}s</Text>
                </Pressable>
              ))}
              {restRemaining !== null ? (
                <Pressable
                  style={[styles.chip, { paddingHorizontal: 10, paddingVertical: 6, borderColor: '#EF4444' }]}
                  onPress={() => setRestRemaining(null)}
                >
                  <Text style={[styles.chipText, { color: '#EF4444' }]}>Stop</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Esercizi</Text>
          <Text style={styles.mutedSmall}>
            {exercises.length} ESERCIZI · {totalSets} SERIE
          </Text>
        </View>

        {exercises.map((ex, index) => (
          <View style={styles.exerciseCard} key={ex.id}>
            <View style={styles.exerciseHeader}>
              <View style={styles.exerciseTitleRow}>
                <Text style={styles.exerciseNumber}>
                  {String(index + 1).padStart(2, '0')}
                </Text>
                <View>
                  <Text style={styles.exerciseTitle}>{ex.name}</Text>
                  {getLastExercisePerformance && (() => {
                    const lastPerf = getLastExercisePerformance(sessions, ex.name);
                    const e1rm = estimateOneRepMax(ex.sets);
                    return (
                      <>
                        {lastPerf ? (
                          <Text style={[styles.activityDate, { color: C.accent, marginTop: 2 }]}>
                            Ultima volta: {lastPerf}
                          </Text>
                        ) : null}
                        {e1rm ? (
                          <Text style={[styles.activityDate, { marginTop: 2 }]}>
                            1RM stimato oggi: {e1rm} kg
                          </Text>
                        ) : null}
                      </>
                    );
                  })()}
                </View>
              </View>
              <Pressable
                onPress={() => setExercises(old => old.filter(x => x.id !== ex.id))}
              >
                <Text style={styles.delete}>Rimuovi</Text>
              </Pressable>
            </View>

            <View style={styles.tableHeader}>
              <Text style={styles.tableLabel}>SERIE</Text>
              <Text style={styles.tableLabel}>KG</Text>
              <Text style={styles.tableLabel}>REPS</Text>
              <Text style={styles.tableLabel}>RPE</Text>
              <Text style={styles.tableLabel}>REC. SEC</Text>
              <Text style={styles.tableLabel}> </Text>
            </View>

            {ex.sets.map((s, i) => (
              <View style={styles.setRow} key={s.id}>
                <Text style={styles.setNumber}>{i + 1}</Text>
                <TextInput
                  style={styles.setInput}
                  value={s.weight}
                  onChangeText={v => updateSet(ex.id, s.id, 'weight', v)}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={C.muted}
                />
                <TextInput
                  style={styles.setInput}
                  value={s.reps}
                  onChangeText={v => updateSet(ex.id, s.id, 'reps', v)}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={C.muted}
                />
                <TextInput
                  style={styles.setInput}
                  value={s.rpe}
                  onChangeText={v => updateSet(ex.id, s.id, 'rpe', v)}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={C.muted}
                />
                <TextInput
                  style={styles.setInput}
                  value={s.rest}
                  onChangeText={v => updateSet(ex.id, s.id, 'rest', v)}
                  keyboardType="number-pad"
                  placeholder="90"
                  placeholderTextColor={C.muted}
                />
                <Pressable onPress={() => removeSet(ex.id, s.id)}>
                  <Text style={styles.delete}>×</Text>
                </Pressable>
              </View>
            ))}

            <Pressable style={styles.addSet} onPress={() => addSet(ex.id)}>
              <Text style={styles.addSetText}>+ Aggiungi serie</Text>
            </Pressable>
          </View>
        ))}

        <View style={styles.addExerciseCard}>
          <Text style={styles.label}>AGGIUNGI ESERCIZIO</Text>
          <TextInput
            style={styles.input}
            value={exerciseName}
            onChangeText={setExerciseName}
            placeholder="Es. Panca piana"
            placeholderTextColor={C.muted}
            onSubmitEditing={() => addExercise()}
            returnKeyType="done"
          />

          <View style={styles.quickExercises}>
            {['Tutti', ...GROUPS].map(g => (
              <Chip key={g} label={g} active={pickerGroup === g} onPress={() => setPickerGroup(g)} />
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

          <Pressable
            style={styles.secondaryButton}
            onPress={addTypedExercise}
          >
            <Text style={styles.secondaryButtonText}>
              Aggiungi esercizio personalizzato
            </Text>
          </Pressable>
        </View>

        <Pressable
          style={[styles.secondaryButton, { marginTop: 18 }]}
          onPress={saveWorkoutAsTemplate}
        >
          <Text style={styles.secondaryButtonText}>Salva come scheda</Text>
        </Pressable>

        <Pressable
          style={[styles.finishButton, saving && styles.disabledButton]}
          onPress={finishWorkout}
          disabled={saving}
        >
          <Text style={styles.finishText}>
            {saving ? 'Salvataggio in corso...' : 'Termina e salva allenamento →'}
          </Text>
        </Pressable>

        <Text style={styles.footer}>
          SALVATAGGIO LOCALE ATTIVO · I TUOI DATI VENGONO CONSERVATI
        </Text>
      </View>
    </ScrollView>
  );
}
