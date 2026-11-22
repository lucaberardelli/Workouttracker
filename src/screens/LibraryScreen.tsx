import React from 'react';
import { ScrollView, Text, View, Pressable, TextInput } from 'react-native';
import { Chip } from '../components/Chip';
import { GROUPS } from '../constants';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles } from '../styles';
import { C } from '../theme';

export function LibraryScreen({ app }: { app: WorkoutApp }) {
  const {
    setScreen,
    libSearch,
    setLibSearch,
    libGroup,
    setLibGroup,
    newExerciseName,
    setNewExerciseName,
    newExerciseGroup,
    setNewExerciseGroup,
    addCustomExercise,
    removeCustomExercise,
    libraryFiltered,
  } = app;

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setScreen('home')}>
            <Text style={styles.back}>← Dashboard</Text>
          </Pressable>
          <Text style={styles.brandPro}>LIBRERIA ESERCIZI</Text>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>I TUOI ESERCIZI</Text>
          <Text style={styles.heading}>Libreria.</Text>
          <Text style={styles.subtitle}>
            Esercizi predefiniti e personalizzati. Quelli personalizzati si possono eliminare.
          </Text>
        </View>

        <TextInput
          style={styles.input}
          value={libSearch}
          onChangeText={setLibSearch}
          placeholder="Cerca esercizio..."
          placeholderTextColor={C.muted}
          autoCapitalize="none"
        />

        <View style={styles.quickExercises}>
          {['Tutti', ...GROUPS].map(g => (
            <Chip key={g} label={g} active={libGroup === g} onPress={() => setLibGroup(g)} />
          ))}
        </View>

        <View style={styles.addExerciseCard}>
          <Text style={styles.label}>NUOVO ESERCIZIO PERSONALIZZATO</Text>
          <TextInput
            style={styles.input}
            value={newExerciseName}
            onChangeText={setNewExerciseName}
            placeholder="Es. Panca con pausa"
            placeholderTextColor={C.muted}
          />
          <View style={styles.quickExercises}>
            {GROUPS.map(g => (
              <Chip key={g} label={g} active={newExerciseGroup === g} onPress={() => setNewExerciseGroup(g)} />
            ))}
          </View>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => {
              if (addCustomExercise(newExerciseName, newExerciseGroup)) setNewExerciseName('');
            }}
          >
            <Text style={styles.secondaryButtonText}>Salva esercizio</Text>
          </Pressable>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Esercizi</Text>
          <Text style={styles.mutedSmall}>{libraryFiltered.length} TROVATI</Text>
        </View>

        <View style={styles.list}>
          {libraryFiltered.length === 0 ? (
            <Text style={styles.empty}>Nessun esercizio trovato.</Text>
          ) : (
            libraryFiltered.map(e => (
              <View key={`${e.group}-${e.name}`} style={styles.recentItem}>
                <View style={styles.activityInfo}>
                  <Text style={styles.activityName}>{e.name}</Text>
                  <Text style={styles.activityDate}>
                    {e.group.toUpperCase()}{e.custom ? ' · PERSONALIZZATO' : ''}
                  </Text>
                </View>
                {e.custom ? (
                  <Pressable onPress={() => removeCustomExercise(e.name)}>
                    <Text style={styles.delete}>Elimina</Text>
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}
