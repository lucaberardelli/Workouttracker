// @ts-nocheck
import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { C } from '../theme';

export function BodyMetricsScreen({ app }: { app: any }) {
  const [weight, setWeight] = useState('78.5');
  const [bodyFat, setBodyFat] = useState('14.2');
  const [waist, setWaist] = useState('81');

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Pressable onPress={() => app.setScreen('home')} style={{ alignSelf: 'flex-start', backgroundColor: '#18181B', borderWidth: 1, borderColor: '#27272A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginBottom: 8 }}>
        <Text style={{ color: '#FAFAFA', fontWeight: '700', fontSize: 13 }}>← Torna alla Home</Text>
      </Pressable>
      <Text style={styles.headerTitle}>📏 Misure Corporee</Text>
      <Text style={styles.headerSubtitle}>Monitora il peso e le circonferenze nel tempo</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Aggiorna i dati di oggi</Text>

        <Text style={styles.label}>Peso Corporeo (kg)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={weight}
          onChangeText={setWeight}
          placeholder="Es. 78.5"
          placeholderTextColor={C.muted}
        />

        <Text style={[styles.label, { marginTop: 12 }]}>Massa Grassa stimata (%)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={bodyFat}
          onChangeText={setBodyFat}
          placeholder="Es. 14.2"
          placeholderTextColor={C.muted}
        />

        <Text style={[styles.label, { marginTop: 12 }]}>Girovita (cm)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={waist}
          onChangeText={setWaist}
          placeholder="Es. 81"
          placeholderTextColor={C.muted}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Riepilogo Attuale</Text>
        <View style={styles.rowResult}>
          <Text style={styles.metricName}>Peso attuale:</Text>
          <Text style={styles.metricVal}>{weight || '-'} kg</Text>
        </View>
        <View style={styles.rowResult}>
          <Text style={styles.metricName}>Massa Magra stimata:</Text>
          <Text style={styles.metricVal}>
            {weight && bodyFat ? (parseFloat(weight) * (1 - parseFloat(bodyFat) / 100)).toFixed(1) + ' kg' : '-'}
          </Text>
        </View>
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
  rowResult: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.light, padding: 12, borderRadius: 8, marginBottom: 8 },
  metricName: { color: C.muted, fontSize: 14 },
  metricVal: { color: C.accent, fontWeight: '700', fontSize: 15 },
});
