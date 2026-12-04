import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { calculateWeeklyMuscleVolume, getRecoveryStatus } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { C } from '../theme';

export function MuscleHeatmapScreen({ app }: { app: WorkoutApp }) {
  const sessions = app.sessions || [];
  const volumeMap = calculateWeeklyMuscleVolume(sessions, app.allExercises);
  const totalSets = Object.values(volumeMap).reduce((sum, count) => sum + count, 0);
  const recovery = getRecoveryStatus(totalSets);

  const muscles = [
    { name: 'Petto', sets: volumeMap.Petto || 0, color: '#10B981' },
    { name: 'Dorso', sets: volumeMap.Dorso || 0, color: '#10B981' },
    { name: 'Gambe', sets: volumeMap.Gambe || 0, color: '#F59E0B' },
    { name: 'Spalle', sets: volumeMap.Spalle || 0, color: '#6366F1' },
    { name: 'Braccia', sets: volumeMap.Braccia || 0, color: '#F59E0B' },
    { name: 'Core', sets: volumeMap.Core || 0, color: '#38BDF8' },
  ];

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={appStyles.header}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={appStyles.back}>← Torna alla Home</Text>
          </Pressable>
          <Text style={appStyles.brandPro}>MAPPA MUSCOLI</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={appStyles.eyebrow}>ANALISI SETTIMANALE</Text>
          <Text style={appStyles.heading}>🔥 Mappa & Recupero</Text>
          <Text style={appStyles.subtitle}>
            Volume degli ultimi 7 giorni basato sui tuoi allenamenti reali.
          </Text>
        </View>

        {/* Box di stato recupero */}
        <View
          style={[
            localStyles.card,
            { backgroundColor: `${recovery.color}15`, borderColor: recovery.color },
          ]}
        >
          <Text style={[localStyles.cardTitle, { color: recovery.color }]}>
            Stato: {recovery.status}
          </Text>
          <Text style={localStyles.adviceText}>{recovery.advice}</Text>
          <Text style={localStyles.setsTotalText}>
            Serie totali negli ultimi 7 giorni:{' '}
            <Text style={{ fontWeight: '800', color: C.text }}>{totalSets}</Text>
          </Text>
        </View>

        <Text style={localStyles.sectionTitle}>Volume per Distretto</Text>

        {muscles.map(m => {
          const fillPercent = `${Math.min(m.sets * 5, 100)}%` as `${number}%`;
          return (
            <View
              key={m.name}
              style={[localStyles.muscleCard, { borderLeftColor: m.color }]}
            >
              <View style={localStyles.muscleRow}>
                <Text style={localStyles.muscleName}>{m.name}</Text>
                <Text style={[localStyles.setsBadge, { color: m.color }]}>
                  {m.sets} {m.sets === 1 ? 'serie' : 'serie'}
                </Text>
              </View>
              <View style={localStyles.track}>
                <View
                  style={[
                    localStyles.fill,
                    { width: fillPercent, backgroundColor: m.color },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  adviceText: {
    fontSize: 13,
    color: C.text,
    marginBottom: 10,
    lineHeight: 19,
  },
  setsTotalText: {
    fontSize: 12,
    color: C.muted,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: C.text,
    marginBottom: 12,
  },
  muscleCard: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderLeftWidth: 5,
  },
  muscleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  muscleName: {
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
    flexShrink: 1,
  },
  setsBadge: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 0,
  },
  track: {
    height: 8,
    backgroundColor: C.light,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 4,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
});
