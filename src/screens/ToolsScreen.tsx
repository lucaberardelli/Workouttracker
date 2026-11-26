// @ts-nocheck
import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { C } from '../theme';
import { calculatePlates, estimateDetailed1RM } from '../logic/sessions';

export function ToolsScreen({ app }: { app: any }) {
  const [weightInput, setWeightInput] = useState('100');
  const [repsInput, setRepsInput] = useState('5');

  const w = parseFloat(weightInput) || 0;
  const r = parseInt(repsInput, 10) || 0;

  const plates = calculatePlates(w);
  const oneRm = estimateDetailed1RM(w, r);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Pressable onPress={() => app.setScreen('home')} style={{ alignSelf: 'flex-start', backgroundColor: '#18181B', borderWidth: 1, borderColor: '#27272A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginBottom: 8 }}>
        <Text style={{ color: '#FAFAFA', fontWeight: '700', fontSize: 13 }}>← Torna alla Home</Text>
      </Pressable>
      <Text style={styles.headerTitle}>Utility & Calcolatori</Text>
      <Text style={styles.headerSubtitle}>Strumenti professionali per il tuo allenamento</Text>

      {/* Sezione Calcolo Piastre */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🏋️‍♂️ Calcolatore Piastre (per lato)</Text>
        <Text style={styles.label}>Peso Totale Bilanciere (kg)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={weightInput}
          onChangeText={setWeightInput}
          placeholder="Es. 100"
          placeholderTextColor={C.muted}
        />
        <View style={styles.resultBox}>
          <Text style={styles.resultLabel}>Dischi necessari:</Text>
          <Text style={styles.resultValue}>{plates}</Text>
        </View>
      </View>

      {/* Sezione Stima 1RM Multipla */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📊 Stima Massimale (1RM) Avanzata</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Peso (kg)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={weightInput}
              onChangeText={setWeightInput}
              placeholderTextColor={C.muted}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Ripetizioni</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={repsInput}
              onChangeText={setRepsInput}
              placeholder="Es. 5"
              placeholderTextColor={C.muted}
            />
          </View>
        </View>

        {oneRm ? (
          <View style={{ marginTop: 14, gap: 8 }}>
            <View style={styles.rowResult}>
              <Text style={styles.formulaName}>Formula Brzycki:</Text>
              <Text style={styles.formulaVal}>{oneRm.brzycki} kg</Text>
            </View>
            <View style={styles.rowResult}>
              <Text style={styles.formulaName}>Formula Epley:</Text>
              <Text style={styles.formulaVal}>{oneRm.epley} kg</Text>
            </View>
            <View style={styles.rowResult}>
              <Text style={styles.formulaName}>Formula Lander:</Text>
              <Text style={styles.formulaVal}>{oneRm.lander} kg</Text>
            </View>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, padding: 16 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 10 },
  headerSubtitle: { fontSize: 14, color: C.muted, marginBottom: 20 },
  card: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', color: C.muted, marginBottom: 6, textTransform: 'uppercase' },
  input: { backgroundColor: C.light, borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 12, color: C.text, fontSize: 16 },
  resultBox: { marginTop: 12, backgroundColor: C.light, padding: 12, borderRadius: 10 },
  resultLabel: { fontSize: 12, color: C.muted },
  resultValue: { fontSize: 16, fontWeight: '700', color: C.accent, marginTop: 4 },
  rowResult: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.light, padding: 10, borderRadius: 8 },
  formulaName: { color: C.muted, fontSize: 14 },
  formulaVal: { color: C.text, fontWeight: '700', fontSize: 14 },
});
