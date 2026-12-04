import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Chip } from '../components/Chip';
import { ExerciseGuideModal } from '../components/ExerciseGuideModal';
import { EQUIPMENT_OPTIONS, GROUPS } from '../constants';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { getExerciseDefaultRest } from '../logic/coaching';
import { styles } from '../styles';
import { useTheme } from '../theme';
import type { ExerciseTrackingMode, LibraryExercise } from '../types';

export function LibraryScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const {
    preferences,
    setExerciseRestOverride,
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
    allExercises,
  } = app;

  const [equipment, setEquipment] = useState<string>('Bilanciere');
  const [trackingMode, setTrackingMode] = useState<ExerciseTrackingMode>('weight');
  const [defaultRest, setDefaultRest] = useState<string>('90');
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [defaultNotes, setDefaultNotes] = useState<string>('');
  const [guideExercise, setGuideExercise] = useState<LibraryExercise | null>(null);

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.container}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[styles.back, { color: palette.accent }]}>← Dashboard</Text>
          </Pressable>
          <Text style={[styles.brandPro, { color: palette.accent }]}>LIBRERIA ESERCIZI</Text>
        </View>

        <View style={styles.greeting}>
          <Text style={[styles.eyebrow, { color: palette.accent }]}>I TUOI ESERCIZI</Text>
          <Text style={[styles.heading, { color: palette.text }]}>Libreria.</Text>
          <Text style={[styles.subtitle, { color: palette.muted }]}>
            Consulta le guide tecniche (?), imposta riposi personalizzati (#97) o crea esercizi custom (#82).
          </Text>
        </View>

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
          value={libSearch}
          onChangeText={setLibSearch}
          placeholder="Cerca esercizio..."
          placeholderTextColor={palette.muted}
          autoCapitalize="none"
        />

        <View style={styles.quickExercises}>
          {['Tutti', ...GROUPS].map(g => (
            <Chip key={g} label={g} active={libGroup === g} onPress={() => setLibGroup(g)} />
          ))}
        </View>

        {/* #82 Creazione esercizio personalizzato avanzato */}
        <View
          style={[
            styles.addExerciseCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.label, { color: palette.muted }]}>
            NUOVO ESERCIZIO PERSONALIZZATO (#82)
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: palette.light,
                borderColor: palette.border,
                color: palette.text,
                marginBottom: 12,
              },
            ]}
            value={newExerciseName}
            onChangeText={setNewExerciseName}
            placeholder="Nome esercizio (es. Panca con fermo)"
            placeholderTextColor={palette.muted}
          />

          <Text style={[styles.label, { color: palette.muted }]}>GRUPPO MUSCOLARE</Text>
          <View style={styles.quickExercises}>
            {GROUPS.map(g => (
              <Chip
                key={g}
                label={g}
                active={newExerciseGroup === g}
                onPress={() => setNewExerciseGroup(g)}
              />
            ))}
          </View>

          <Text style={[styles.label, { color: palette.muted }]}>ATTREZZATURA</Text>
          <View style={styles.quickExercises}>
            {EQUIPMENT_OPTIONS.map(eq => (
              <Chip
                key={eq}
                label={eq}
                active={equipment === eq}
                onPress={() => {
                  setEquipment(eq);
                  if (eq === 'Corpo libero') setTrackingMode('bodyweight_reps');
                  else if (eq === 'Corpo libero + zavorra') setTrackingMode('bodyweight_weighted');
                  else setTrackingMode('weight');
                }}
              />
            ))}
          </View>

          <Text style={[styles.label, { color: palette.muted }]}>MODALITÀ TRACCIAMENTO (#5)</Text>
          <View style={styles.quickExercises}>
            {(
              [
                { id: 'weight', label: 'Carico (kg/lbs)' },
                { id: 'bodyweight_reps', label: 'Corpo libero (Reps)' },
                { id: 'bodyweight_weighted', label: 'BW ± Zavorra' },
                { id: 'bodyweight_time', label: 'Isometrico (Sec)' },
              ] as Array<{ id: ExerciseTrackingMode; label: string }>
            ).map(m => (
              <Chip
                key={m.id}
                label={m.label}
                active={trackingMode === m.id}
                onPress={() => setTrackingMode(m.id)}
              />
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.label, { color: palette.muted }]}>RIPOSO (SEC)</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.light,
                    borderColor: palette.border,
                    color: palette.text,
                    marginBottom: 0,
                  },
                ]}
                value={defaultRest}
                onChangeText={setDefaultRest}
                keyboardType="number-pad"
                placeholder="90"
                placeholderTextColor={palette.muted}
              />
            </View>
            <View style={{ flex: 1.8, minWidth: 0 }}>
              <Text style={[styles.label, { color: palette.muted }]}>URL GIF / VIDEO (OPZ.)</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.light,
                    borderColor: palette.border,
                    color: palette.text,
                    marginBottom: 0,
                  },
                ]}
                value={mediaUrl}
                onChangeText={setMediaUrl}
                placeholder="https://..."
                placeholderTextColor={palette.muted}
                autoCapitalize="none"
              />
            </View>
          </View>

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: palette.light,
                borderColor: palette.border,
                color: palette.text,
                marginBottom: 12,
              },
            ]}
            value={defaultNotes}
            onChangeText={setDefaultNotes}
            placeholder="Note tecniche predefinite (es. presa larghezza spalle)"
            placeholderTextColor={palette.muted}
          />

          <Pressable
            style={[styles.secondaryButton, { borderColor: palette.accent }]}
            onPress={() => {
              const restSec = parseInt(defaultRest, 10) || 90;
              if (
                addCustomExercise(newExerciseName, newExerciseGroup, {
                  equipment,
                  trackingMode,
                  defaultRestSeconds: restSec,
                  mediaUrl,
                  defaultNotes,
                })
              ) {
                setNewExerciseName('');
                setMediaUrl('');
                setDefaultNotes('');
              }
            }}
          >
            <Text style={[styles.secondaryButtonText, { color: palette.accent }]}>
              Salva esercizio personalizzato
            </Text>
          </Pressable>
        </View>

        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>Esercizi</Text>
          <Text style={[styles.mutedSmall, { color: palette.muted }]}>
            {libraryFiltered.length} TROVATI
          </Text>
        </View>

        <View
          style={[
            styles.list,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {libraryFiltered.length === 0 ? (
            <Text style={[styles.empty, { color: palette.muted }]}>Nessun esercizio trovato.</Text>
          ) : (
            libraryFiltered.map(e => {
              const restSec = getExerciseDefaultRest(
                e.name,
                allExercises,
                preferences.exerciseRestOverrides,
                90
              );
              return (
                <View
                  key={`${e.group}-${e.name}`}
                  style={[styles.recentItem, { borderBottomColor: palette.border }]}
                >
                  <View style={styles.activityInfo}>
                    <Text style={[styles.activityName, { color: palette.text }]}>{e.name}</Text>
                    <Text style={[styles.activityDate, { color: palette.muted }]}>
                      {e.group.toUpperCase()}
                      {e.equipment ? ` · ${e.equipment.toUpperCase()}` : ''}
                      {` · ⏱ ${restSec}s`}
                      {e.custom ? ' · CUSTOM' : ''}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <Pressable
                      onPress={() => {
                        const steps = [45, 60, 90, 120, 150, 180];
                        const next = steps[(steps.indexOf(restSec) + 1) % steps.length];
                        setExerciseRestOverride(e.name, next);
                      }}
                      style={{
                        backgroundColor: palette.light,
                        borderColor: palette.border,
                        borderWidth: 1,
                        borderRadius: 7,
                        paddingHorizontal: 7,
                        paddingVertical: 4,
                      }}
                    >
                      <Text style={{ color: palette.muted, fontSize: 10, fontWeight: '700' }}>
                        {restSec}s
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setGuideExercise(e)}
                      style={{
                        backgroundColor: palette.light,
                        borderColor: palette.border,
                        borderWidth: 1,
                        borderRadius: 7,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                      }}
                    >
                      <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '800' }}>
                        ? Guida
                      </Text>
                    </Pressable>
                    {e.custom ? (
                      <Pressable onPress={() => removeCustomExercise(e.name)} hitSlop={6}>
                        <Text style={styles.delete}>✕</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </View>

      <ExerciseGuideModal
        exercise={guideExercise}
        onClose={() => setGuideExercise(null)}
      />
    </ScrollView>
  );
}
