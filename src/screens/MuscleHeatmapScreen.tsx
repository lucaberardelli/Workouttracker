// @ts-nocheck
import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { C } from '../theme';

export function MuscleHeatmapScreen({ app }: { app: any }) {
  // Simuliamo o calcoliamo i dati muscolari dai dati reali dell'app se disponibili
  const bodyParts = [
    { id: 'chest', name: 'Petto', sets: 18, status: 'Ottimale', color: '#10B981', desc: 'Ottimo volume settimanale' },
    { id: 'back', name: 'Dorso', sets: 20, status: 'Intenso', color: '#10B981', desc: 'Focus su trazioni e rematori' },
    { id: 'legs', name: 'Gambe (Quadricipiti/Femorali)', sets: 14, status: 'Medio', color: '#F59E0B', desc: 'In crescita costante' },
    { id: 'shoulders', name: 'Spalle', sets: 10, status: 'Recupero', color: '#6366F1', desc: 'Volume di mantenimento' },
    { id: 'arms', name: 'Bicipiti / Tricipiti', sets: 12, status: 'Medio', color: '#F59E0B', desc: 'Stimolati dai multiarticolari' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.headerTitle}>🔥 Mappa Corporea & Muscoli</Text>
      <Text style={styles.headerSubtitle}>Stato visivo del carico di lavoro e attivazione muscolare</Text>

      {/* Rappresentazione visiva stilizzata del corpo */}
      <View style={styles.bodyContainer}>
        <View style={styles.bodyCardTop}>
          <Text style={styles.bodyTitle}>Anatomia & Heatmap Settimanale</Text>
          <Text style={styles.bodySub}>Le aree evidenziate mostrano il livello di stress accumulato</Text>
        </View>

        {bodyParts.map((item, idx) => (
          <View key={idx} style={[styles.muscleBarCard, { borderLeftColor: item.color }]}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={styles.muscleName}>{item.name}</Text>
                <Text style={[styles.badgeText, { color: item.color }]}>{item.status}</Text>
              </View>
              <Text style={styles.muscleDesc}>{item.desc} — <Text style={{ color: C.text, fontWeight: '700' }}>{item.sets} serie</Text></Text>
              
              {/* Barra di riempimento visiva */}
              <View style={styles.progressBg}>
                <View style={[styles.progressFill, { width: `${Math.min(item.sets * 4, 100)}%`, backgroundColor: item.color }]} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, padding: 16 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 10 },
  headerSubtitle: { fontSize: 14, color: C.muted, marginBottom: 20 },
  bodyContainer: { backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.border, padding: 16 },
  bodyCardTop: { marginBottom: 16, borderBottomWidth: 1, borderBottomColor: C.border, paddingBottom: 12 },
  bodyTitle: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 4 },
  bodySub: { fontSize: 12, color: C.muted },
  muscleBarCard: { backgroundColor: C.light, borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: C.border, borderLeftWidth: 6 },
  muscleName: { fontSize: 15, fontWeight: '700', color: C.text },
  badgeText: { fontSize: 12, fontWeight: '700' },
  muscleDesc: { fontSize: 13, color: C.muted, marginBottom: 8 },
  progressBg: { height: 8, backgroundColor: '#27272A', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
});
