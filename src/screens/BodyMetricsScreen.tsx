import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { toNumber } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { C } from '../theme';

export function BodyMetricsScreen({ app }: { app: WorkoutApp }) {
  const [weight, setWeight] = useState('78.5');
  const [bodyFat, setBodyFat] = useState('14.2');
  const [waist, setWaist] = useState('81');

  const wNum = toNumber(weight);
  const bfNum = toNumber(bodyFat);
  const leanMass =
    wNum > 0 && bfNum >= 0 && bfNum < 100
      ? `${(wNum * (1 - bfNum / 100)).toFixed(1)} kg`
      : '—';

  return (
    <ScrollView
      contentContainerStyle={appStyles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={appStyles.container}>
        <View style={appStyles.header}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={appStyles.back}>← Torna alla Home</Text>
          </Pressable>
          <Text style={appStyles.brandPro}>MISURE CORPOREE</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={appStyles.eyebrow}>ANTROPOMETRIA</Text>
          <Text style={appStyles.heading}>📏 Misure Corporee</Text>
          <Text style={appStyles.subtitle}>
            Monitora il peso e le circonferenze nel tempo.
          </Text>
        </View>

        <View style={localStyles.card}>
          <Text style={localStyles.cardTitle}>Aggiorna i dati di oggi</Text>

          <Text style={localStyles.label}>Peso Corporeo (kg)</Text>
          <TextInput
            style={localStyles.input}
            keyboardType="decimal-pad"
            value={weight}
            onChangeText={setWeight}
            placeholder="Es. 78.5"
            placeholderTextColor={C.muted}
          />

          <Text style={[localStyles.label, { marginTop: 12 }]}>
            Massa Grassa stimata (%)
          </Text>
          <TextInput
            style={localStyles.input}
            keyboardType="decimal-pad"
            value={bodyFat}
            onChangeText={setBodyFat}
            placeholder="Es. 14.2"
            placeholderTextColor={C.muted}
          />

          <Text style={[localStyles.label, { marginTop: 12 }]}>Girovita (cm)</Text>
          <TextInput
            style={localStyles.input}
            keyboardType="decimal-pad"
            value={waist}
            onChangeText={setWaist}
            placeholder="Es. 81"
            placeholderTextColor={C.muted}
          />
        </View>

        <View style={localStyles.card}>
          <Text style={localStyles.cardTitle}>Riepilogo Attuale</Text>
          <View style={localStyles.rowResult}>
            <Text style={localStyles.metricName}>Peso attuale:</Text>
            <Text style={localStyles.metricVal}>{weight ? `${weight} kg` : '—'}</Text>
          </View>
          <View style={localStyles.rowResult}>
            <Text style={localStyles.metricName}>Massa Magra stimata:</Text>
            <Text style={localStyles.metricVal}>{leanMass}</Text>
          </View>
          <View style={[localStyles.rowResult, { marginBottom: 0 }]}>
            <Text style={localStyles.metricName}>Girovita:</Text>
            <Text style={localStyles.metricVal}>{waist ? `${waist} cm` : '—'}</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: C.muted,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    minWidth: 0,
    backgroundColor: C.light,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 12,
    color: C.text,
    fontSize: 16,
  },
  rowResult: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.light,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 8,
  },
  metricName: {
    color: C.muted,
    fontSize: 14,
    flexShrink: 1,
  },
  metricVal: {
    color: C.accent,
    fontWeight: '700',
    fontSize: 15,
    flexShrink: 0,
  },
});
