// @ts-nocheck
import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { C } from '../theme';

export function MuscleHeatmapScreen({ app }: { app: any }) {
  const muscleGroups = [
    { name: 'Petto', intensity: 'Alto', sets: 18, color: '#10B981' },
    { name: 'Dorso', intensity: 'Alto', sets: 20, color: '#10B981' },
    { name: 'Gambe (Quadricipiti)', intensity: 'Medio', sets: 12, color: '#F59E0B' },
    { name: 'Spalle', intensity: 'Basso', sets: 8, color: '#6366F1' },
    { name: 'Bicipiti / Tricipiti', intensity: 'Medio', sets: 10, color: '#F59E0B' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.headerTitle}>🔥 Mappa Termica Muscolare</Text>
      <Text style={styles.headerSubtitle}>Volume e frequenza di allenamento per gruppo muscolare</Text>

      {muscleGroups.map((group, idx) => (
        <View key={idx} style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={styles.groupName}>{group.name}</Text>
            <View style={[styles.badge, { backgroundColor: group.color + '20', borderColor: group.color }]}>
              <Text style={[styles.badgeText, { color: group.color }]}>{group.intensity}</Text>
            </View>
          </View>
          <Text style={styles.setsText}>Serie totali settimanali: <Text style={{ fontWeight: '700', color: C.text }}>{group.sets} serie</Text></Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, padding: 16 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 10 },
  headerSubtitle: { fontSize: 14, color: C.muted, marginBottom: 20 },
  card: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 14 },
  groupName: { fontSize: 16, fontWeight: '700', color: C.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  setsText: { fontSize: 13, color: C.muted },
});
