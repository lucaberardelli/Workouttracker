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
    totalSets,
    pickerSuggestions,
    restRemaining,
    setRestRemaining,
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
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, maxWidth: '65%', justifyContent: 'flex-end' }}>
              {[30, 60, 90, 120, 180, 240].map(sec => (
                <Pressable
                  key={sec}
                  style={[styles.chip, { paddingHorizontal: 8, paddingVertical: 4 }]}
                  onPress={() => setRestRemaining(sec)}
                >
                  <Text style={[styles.chipText, { fontSize: 11 }]}>{sec >= 60 ? `${sec/60}m` : `${sec}s`}</Text>
                </Pressable>
              ))}
              {restRemaining !== null && (
                <Pressable
                  style={[styles.chip, { paddingHorizontal: 8, paddingVertical: 4, borderColor: '#EF4444' }]}
                  onPress={() => setRestRemaining(null)}
                >
                  <Text style={[styles.chipText, { color: '#EF4444', fontSize: 11 }]}>Stop</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>

        {/* Sezione Esercizi */}
        {exercises.map((ex, exIdx) => (
          <View key={exIdx} style={styles.exerciseCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={styles.exerciseTitle}>{ex.name}</Text>
              <Pressable onPress={() => setExercises(exercises.filter((_, i) => i !== exIdx))}>
                <Text style={{ color: '#EF4444', fontWeight: '700' }}>Rimuovi</Text>
              </Pressable>
            </View>

            {ex.sets.map((set, setIdx) => (
              <View key={setIdx} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                <Text style={{ color: C.text, fontWeight: '700', width: 24 }}>{setIdx + 1}</Text>
                <TextInput
                  style={[styles.input, { flex: 1, padding: 8 }]}
                  placeholder="Kg"
                  placeholderTextColor={C.muted}
                  keyboardType="numeric"
                  value={String(set.weight || '')}
                  onChangeText={(val) => updateSet(exIdx, setIdx, 'weight', val)}
                />
                <TextInput
                  style={[styles.input, { flex: 1, padding: 8 }]}
                  placeholder="Reps"
                  placeholderTextColor={C.muted}
                  keyboardType="numeric"
                  value={String(set.reps || '')}
                  onChangeText={(val) => updateSet(exIdx, setIdx, 'reps', val)}
                />
                <Pressable onPress={() => removeSet(exIdx, setIdx)} style={{ padding: 6 }}>
                  <Text style={{ color: '#EF4444', fontWeight: '700' }}>✕</Text>
                </Pressable>
              </View>
            ))}

            <Pressable onPress={() => addSet(exIdx)} style={{ alignSelf: 'flex-start', marginTop: 4, paddingVertical: 6 }}>
              <Text style={{ color: C.accent, fontWeight: '700' }}>+ Aggiungi serie</Text>
            </Pressable>
          </View>
        ))}

        {/* Aggiunta nuovo esercizio */}
        <View style={[styles.exerciseCard, { marginTop: 16 }]}>
          <Text style={styles.label}>AGGIUNGI ESERCIZIO</Text>
          <TextInput
            style={[styles.input, { marginTop: 8 }]}
            value={exerciseName}
            onChangeText={setExerciseName}
            placeholder="Es. Panca piana"
            placeholderTextColor={C.muted}
          />
          <Pressable
            onPress={() => {
              if (exerciseName.trim()) {
                addTypedExercise(exerciseName);
                setExerciseName('');
              }
            }}
            style={{ backgroundColor: C.accent, borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 10 }}
          >
            <Text style={{ color: '#000', fontWeight: '800' }}>Aggiungi alla Sessione</Text>
          </Pressable>
        </View>

        {/* Pulsante Termina Allenamento */}
        <Pressable
          onPress={finishWorkout}
          style={{ backgroundColor: '#10B981', borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 24, marginBottom: 40 }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 16 }}>Termina e Salva Allenamento</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
