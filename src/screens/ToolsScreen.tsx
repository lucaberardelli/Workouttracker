import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { calculatePlates, estimateDetailed1RM, toNumber } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { C } from '../theme';

export function ToolsScreen({ app }: { app: WorkoutApp }) {
  const [weightInput, setWeightInput] = useState('100');
  const [repsInput, setRepsInput] = useState('5');

  const w = toNumber(weightInput);
  const r = Math.floor(toNumber(repsInput));

  const plates = calculatePlates(w);
  const oneRm = estimateDetailed1RM(w, r);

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
          <Text style={appStyles.brandPro}>UTILITY & 1RM</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={appStyles.eyebrow}>CALCOLATORI</Text>
          <Text style={appStyles.heading}>Utility & 1RM</Text>
          <Text style={appStyles.subtitle}>
            Strumenti professionali per il tuo allenamento.
          </Text>
        </View>

        {/* Sezione Calcolo Piastre */}
        <View style={localStyles.card}>
          <Text style={localStyles.cardTitle}>🏋️‍♂️ Calcolatore Piastre (per lato)</Text>
          <Text style={localStyles.label}>Peso Totale Bilanciere (kg)</Text>
          <TextInput
            style={localStyles.input}
            keyboardType="decimal-pad"
            value={weightInput}
            onChangeText={setWeightInput}
            placeholder="Es. 100"
            placeholderTextColor={C.muted}
          />
          <View style={localStyles.resultBox}>
            <Text style={localStyles.resultLabel}>Dischi necessari:</Text>
            <Text style={localStyles.resultValue}>{plates}</Text>
          </View>
        </View>

        {/* Sezione Stima 1RM Multipla */}
        <View style={localStyles.card}>
          <Text style={localStyles.cardTitle}>📊 Stima Massimale (1RM) Avanzata</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={localStyles.label}>Peso (kg)</Text>
              <TextInput
                style={localStyles.input}
                keyboardType="decimal-pad"
                value={weightInput}
                onChangeText={setWeightInput}
                placeholder="Es. 100"
                placeholderTextColor={C.muted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={localStyles.label}>Ripetizioni</Text>
              <TextInput
                style={localStyles.input}
                keyboardType="number-pad"
                value={repsInput}
                onChangeText={setRepsInput}
                placeholder="Es. 5"
                placeholderTextColor={C.muted}
              />
            </View>
          </View>

          {oneRm ? (
            <View style={{ marginTop: 14, gap: 8 }}>
              <View style={localStyles.rowResult}>
                <Text style={localStyles.formulaName}>Formula Brzycki:</Text>
                <Text style={localStyles.formulaVal}>{oneRm.brzycki} kg</Text>
              </View>
              <View style={localStyles.rowResult}>
                <Text style={localStyles.formulaName}>Formula Epley:</Text>
                <Text style={localStyles.formulaVal}>{oneRm.epley} kg</Text>
              </View>
              <View style={localStyles.rowResult}>
                <Text style={localStyles.formulaName}>Formula Lander:</Text>
                <Text style={localStyles.formulaVal}>{oneRm.lander} kg</Text>
              </View>
            </View>
          ) : null}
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
  resultBox: {
    marginTop: 12,
    backgroundColor: C.light,
    padding: 12,
    borderRadius: 10,
  },
  resultLabel: {
    fontSize: 12,
    color: C.muted,
  },
  resultValue: {
    fontSize: 15,
    fontWeight: '700',
    color: C.accent,
    marginTop: 4,
  },
  rowResult: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.light,
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  formulaName: {
    color: C.muted,
    fontSize: 14,
    flexShrink: 1,
  },
  formulaVal: {
    color: C.text,
    fontWeight: '700',
    fontSize: 14,
    flexShrink: 0,
  },
});
