// @ts-nocheck
import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { C } from '../theme';

export function PRScreen({ app }: { app: any }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Pressable onPress={() => app.setScreen('home')} style={{ alignSelf: 'flex-start', backgroundColor: '#18181B', borderWidth: 1, borderColor: '#27272A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginBottom: 8 }}>
        <Text style={{ color: '#FAFAFA', fontWeight: '700', fontSize: 13 }}>← Torna alla Home</Text>
      </Pressable>
      <Text style={styles.headerTitle}>🏆 Record Personali (PR)</Text>
      <Text style={styles.headerSubtitle}>I tuoi massimali storici per ogni esercizio</Text>

      <View style={styles.card}>
        <Text style={styles.exerciseName}>Panca Piana</Text>
        <Text style={styles.prValue}>120 kg <Text style={styles.prSub}>× 1 rep</Text></Text>
        <Text style={styles.dateText}>Stabilito il: 15 Nov 2026</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.exerciseName}>Squat</Text>
        <Text style={styles.prValue}>150 kg <Text style={styles.prSub}>× 3 reps</Text></Text>
        <Text style={styles.dateText}>Stabilito il: 18 Nov 2026</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.exerciseName}>Stacco da Terra</Text>
        <Text style={styles.prValue}>180 kg <Text style={styles.prSub}>× 1 rep</Text></Text>
        <Text style={styles.dateText}>Stabilito il: 20 Nov 2026</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, padding: 16 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 10 },
  headerSubtitle: { fontSize: 14, color: C.muted, marginBottom: 20 },
  card: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 14 },
  exerciseName: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 6 },
  prValue: { fontSize: 22, fontWeight: '800', color: C.accent },
  prSub: { fontSize: 14, fontWeight: '500', color: C.muted },
  dateText: { fontSize: 12, color: C.muted, marginTop: 6 },
});
