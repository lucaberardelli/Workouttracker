// @ts-nocheck
import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { C } from '../theme';

export function PRScreen({ app }: { app: any }) {
  const sessions = app.sessions || [];
  
  // Estraiamo i record massimi di peso per esercizio dalle sessioni salvate
  const prs: { [key: string]: { weight: number; reps: number; date: string } } = {};
  
  for (const s of sessions) {
    for (const ex of s.exercises || []) {
      const name = ex.name || 'Esercizio';
      for (const set of ex.sets || []) {
        const w = parseFloat(set.weight) || 0;
        const r = parseInt(set.reps) || 0;
        if (w > 0) {
          if (!prs[name] || w > prs[name].weight) {
            prs[name] = { weight: w, reps: r, date: s.date ? new Date(s.date).toLocaleDateString() : 'Recente' };
          }
        }
      }
    }
  }

  const prList = Object.keys(prs).map(name => ({ name, ...prs[name] }));

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Pressable onPress={() => app.setScreen('home')} style={styles.backBtn}>
        <Text style={styles.backText}>← Torna alla Home</Text>
      </Pressable>

      <Text style={styles.headerTitle}>🏆 Record Personali (PR)</Text>
      <Text style={styles.headerSubtitle}>I tuoi massimali storici calcolati dai tuoi allenamenti</Text>

      {prList.length === 0 ? (
        <View style={styles.card}>
          <Text style={{ color: C.muted, textAlign: 'center' }}>Nessun PR registrato. Completa un allenamento inserendo peso e ripetizioni!</Text>
        </View>
      ) : (
        prList.map((pr, idx) => (
          <View key={idx} style={styles.card}>
            <Text style={styles.exerciseName}>{pr.name}</Text>
            <Text style={styles.prValue}>{pr.weight} kg <Text style={styles.prSub}>× {pr.reps} reps</Text></Text>
            <Text style={styles.dateText}>Stabilito il: {pr.date}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, padding: 16 },
  backBtn: { alignSelf: 'flex-start', backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginBottom: 12 },
  backText: { color: C.text, fontWeight: '700', fontSize: 13 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 4 },
  headerSubtitle: { fontSize: 14, color: C.muted, marginBottom: 16 },
  card: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 14 },
  exerciseName: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 6 },
  prValue: { fontSize: 22, fontWeight: '800', color: C.accent },
  prSub: { fontSize: 14, fontWeight: '500', color: C.muted },
  dateText: { fontSize: 12, color: C.muted, marginTop: 6 },
});
