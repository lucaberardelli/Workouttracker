// @ts-nocheck
import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { C } from '../theme';
import { calculateWeeklyMuscleVolume, getRecoveryStatus } from '../logic/sessions';

export function MuscleHeatmapScreen({ app }: { app: any }) {
  const sessions = app.sessions || [];
  const volumeMap = calculateWeeklyMuscleVolume(sessions);
  const totalSets = Object.values(volumeMap).reduce((a: any, b: any) => a + b, 0);
  const recovery = getRecoveryStatus(totalSets);

  const muscles = [
    { name: 'Petto', sets: volumeMap['Petto'] || 0, color: '#10B981' },
    { name: 'Dorso', sets: volumeMap['Dorso'] || 0, color: '#10B981' },
    { name: 'Gambe', sets: volumeMap['Gambe'] || 0, color: '#F59E0B' },
    { name: 'Spalle', sets: volumeMap['Spalle'] || 0, color: '#6366F1' },
    { name: 'Braccia', sets: volumeMap['Braccia'] || 0, color: '#F59E0B' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Pressable onPress={() => app.setScreen('home')} style={styles.backBtn}>
        <Text style={styles.backText}>← Torna alla Home</Text>
      </Pressable>

      <Text style={styles.headerTitle}>🔥 Mappa Termica & Recupero</Text>
      <Text style={styles.headerSubtitle}>Analisi in tempo reale basata sui tuoi allenamenti reali</Text>

      {/* Box di stato recupero */}
      <View style={[styles.card, { backgroundColor: recovery.color + '15', borderColor: recovery.color }]}>
        <Text style={[styles.cardTitle, { color: recovery.color }]}>Stato: {recovery.status}</Text>
        <Text style={styles.adviceText}>{recovery.advice}</Text>
        <Text style={styles.setsTotalText}>Serie totali questa settimana: <Text style={{ fontWeight: '800', color: C.text }}>{totalSets}</Text></Text>
      </View>

      <Text style={styles.sectionTitle}>Volume per Distretto</Text>

      {muscles.map((m, idx) => (
        <View key={idx} style={[styles.muscleCard, { borderLeftColor: m.color }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={styles.muscleName}>{m.name}</Text>
            <Text style={[styles.setsBadge, { color: m.color }]}>{m.sets} serie</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(m.sets * 3, 100)}%`, backgroundColor: m.color }]} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, padding: 16 },
  backBtn: { alignSelf: 'flex-start', backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginBottom: 12 },
  backText: { color: C.text, fontWeight: '700', fontSize: 13 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 4 },
  headerSubtitle: { fontSize: 14, color: C.muted, marginBottom: 16 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 20 },
  cardTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  adviceText: { fontSize: 13, color: C.text, marginBottom: 10, lineHeight: 18 },
  setsTotalText: { fontSize: 12, color: C.muted },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 12 },
  muscleCard: { backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.border, borderLeftWidth: 6 },
  muscleName: { fontSize: 15, fontWeight: '700', color: C.text },
  setsBadge: { fontSize: 13, fontWeight: '700' },
  track: { height: 8, backgroundColor: C.light, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  fill: { height: '100%', borderRadius: 4 },
});
