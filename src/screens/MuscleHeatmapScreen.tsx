// @ts-nocheck
import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { C } from '../theme';

export function MuscleHeatmapScreen({ app }: { app: any }) {
  // Dati di attivazione muscolare basati sugli allenamenti
  const muscleZones = [
    { name: 'Spalle / Deltoidi', load: 'Basso', level: 35, color: '#6366F1', side: 'Superiore' },
    { name: 'Petto (Pettorali)', load: 'Ottimale', level: 85, color: '#10B981', side: 'Anteriore' },
    { name: 'Dorso (Gran Dorsale)', load: 'Alto', level: 95, color: '#EF4444', side: 'Posteriore' },
    { name: 'Braccia (Bicipiti/Tricipiti)', load: 'Medio', level: 60, color: '#F59E0B', side: 'Arti' },
    { name: 'Gambe (Quadricipiti/Glutei)', load: 'Medio', level: 50, color: '#F59E0B', side: 'Inferiore' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Pressable onPress={() => app.setScreen('home')} style={{ alignSelf: 'flex-start', backgroundColor: '#18181B', borderWidth: 1, borderColor: '#27272A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginBottom: 8 }}>
        <Text style={{ color: '#FAFAFA', fontWeight: '700', fontSize: 13 }}>← Torna alla Home</Text>
      </Pressable>
      <Text style={styles.headerTitle}>🔥 Mappa Anatomica Termica</Text>
      <Text style={styles.headerSubtitle}>Visualizzazione visiva dello stress muscolare settimanale</Text>

      {/* Contenitore stile modello anatomico */}
      <View style={styles.anatomyCard}>
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#10B981' }]} /><Text style={styles.legendText}>Ottimale (Verde)</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#F59E0B' }]} /><Text style={styles.legendText}>Medio (Giallo)</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#EF4444' }]} /><Text style={styles.legendText}>Intenso (Rosso)</Text></View>
        </View>

        <Text style={styles.sectionHeading}>Stato dei Distretti Corporei</Text>

        {muscleZones.map((zone, idx) => (
          <View key={idx} style={styles.zoneRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.zoneHeader}>
                <Text style={styles.zoneName}>{zone.name}</Text>
                <View style={[styles.statusBadge, { backgroundColor: zone.color + '20', borderColor: zone.color }]}>
                  <Text style={[styles.statusText, { color: zone.color }]}>{zone.load}</Text>
                </View>
              </View>

              {/* Barra anatomica di attivazione colorata */}
              <View style={styles.heatmapTrack}>
                <View style={[styles.heatmapFill, { width: `${zone.level}%`, backgroundColor: zone.color }]} />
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
  anatomyCard: { backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.border, padding: 20 },
  legendContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: C.border },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  legendText: { fontSize: 11, color: C.muted },
  sectionHeading: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 16 },
  zoneRow: { backgroundColor: C.light, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  zoneHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  zoneName: { fontSize: 15, fontWeight: '700', color: C.text },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, borderWidth: 1 },
  statusText: { fontSize: 11, fontWeight: '700' },
  heatmapTrack: { height: 10, backgroundColor: '#27272A', borderRadius: 5, overflow: 'hidden' },
  heatmapFill: { height: '100%', borderRadius: 5 },
});
