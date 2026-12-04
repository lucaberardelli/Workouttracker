import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { toNumber } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { C } from '../theme';

export function BodyMetricsScreen({ app }: { app: WorkoutApp }) {
  const { bodyMetrics, addBodyMetric, deleteBodyMetric, setScreen } = app;
  const latest = bodyMetrics[0] ?? null;
  const previous = bodyMetrics[1] ?? null;

  const [weight, setWeight] = useState(latest?.weight ?? '');
  const [bodyFat, setBodyFat] = useState(latest?.bodyFat ?? '');
  const [waist, setWaist] = useState(latest?.waist ?? '');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!latest) return;
    setWeight(old => (old === '' ? latest.weight : old));
    setBodyFat(old => (old === '' ? latest.bodyFat : old));
    setWaist(old => (old === '' ? latest.waist : old));
  }, [latest?.id]);

  const wNum = toNumber(weight);
  const bfNum = toNumber(bodyFat);
  const leanMass =
    wNum > 0 && bodyFat.trim() !== '' && bfNum >= 0 && bfNum < 100
      ? `${(wNum * (1 - bfNum / 100)).toFixed(1)} kg`
      : '—';

  const weightDelta = (() => {
    if (!latest || !previous) return null;
    const curr = toNumber(latest.weight);
    const prev = toNumber(previous.weight);
    if (curr <= 0 || prev <= 0) return null;
    const diff = Math.round((curr - prev) * 10) / 10;
    if (diff === 0) return '0 kg';
    return `${diff > 0 ? '+' : ''}${diff.toLocaleString('it-IT')} kg`;
  })();

  const weightPoints = [...bodyMetrics]
    .reverse()
    .filter(m => toNumber(m.weight) > 0)
    .slice(-10);

  const minWeight = weightPoints.length > 0
    ? Math.min(...weightPoints.map(p => toNumber(p.weight)))
    : 0;
  const maxWeight = weightPoints.length > 0
    ? Math.max(...weightPoints.map(p => toNumber(p.weight)))
    : 1;
  const weightRange = Math.max(1, maxWeight - minWeight);

  async function handleSave() {
    const ok = await addBodyMetric(weight, bodyFat, waist);
    if (ok) {
      setSavedFeedback('Misurazione salvata nello storico!');
      setTimeout(() => setSavedFeedback(null), 2600);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={appStyles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={appStyles.container}>
        <View style={appStyles.header}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={appStyles.back}>← Torna alla Home</Text>
          </Pressable>
          <Text style={appStyles.brandPro}>MISURE CORPOREE</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={appStyles.eyebrow}>ANTROPOMETRIA</Text>
          <Text style={appStyles.heading}>📏 Misure Corporee</Text>
          <Text style={appStyles.subtitle}>
            Salva e monitora peso, massa grassa e girovita nel tempo.
          </Text>
        </View>

        <View style={localStyles.card}>
          <Text style={localStyles.cardTitle}>Nuova misurazione</Text>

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

          <Pressable
            style={[appStyles.finishButton, { marginTop: 16 }]}
            onPress={() => {
              void handleSave();
            }}
          >
            <Text style={appStyles.finishText}>Salva misurazione</Text>
          </Pressable>

          {savedFeedback ? (
            <Text style={localStyles.savedMsg}>✓ {savedFeedback}</Text>
          ) : null}
        </View>

        <View style={localStyles.card}>
          <Text style={localStyles.cardTitle}>Riepilogo Attuale</Text>
          <View style={localStyles.rowResult}>
            <Text style={localStyles.metricName}>Peso attuale:</Text>
            <Text style={localStyles.metricVal}>
              {weight ? `${weight} kg` : '—'}
              {weightDelta ? ` (${weightDelta})` : ''}
            </Text>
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

        {weightPoints.length >= 2 ? (
          <View style={localStyles.card}>
            <Text style={localStyles.cardTitle}>Andamento Peso (kg)</Text>
            <View style={appStyles.chartBox}>
              {weightPoints.map(pt => {
                const val = toNumber(pt.weight);
                const normalized = (val - minWeight) / weightRange;
                const barHeight = Math.round(28 + normalized * 82);
                const dateLabel = new Date(pt.date).toLocaleDateString('it-IT', {
                  day: '2-digit',
                  month: '2-digit',
                });
                return (
                  <View key={pt.id} style={appStyles.chartCol}>
                    <Text style={appStyles.chartValue}>
                      {val.toLocaleString('it-IT')}
                    </Text>
                    <View style={[appStyles.chartBar, { height: barHeight }]} />
                    <Text style={appStyles.chartDate}>{dateLabel}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={appStyles.sectionRow}>
          <Text style={appStyles.sectionTitle}>Storico misurazioni</Text>
          <Text style={appStyles.mutedSmall}>{bodyMetrics.length} VOCI</Text>
        </View>

        <View style={appStyles.list}>
          {bodyMetrics.length === 0 ? (
            <Text style={appStyles.empty}>
              Nessuna misurazione salvata. Inserisci i valori sopra e tocca «Salva misurazione».
            </Text>
          ) : (
            bodyMetrics.map(m => {
              const dateStr = new Date(m.date).toLocaleDateString('it-IT');
              const details = [
                m.weight ? `${m.weight} kg` : null,
                m.bodyFat ? `${m.bodyFat}% BF` : null,
                m.waist ? `${m.waist} cm vita` : null,
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <View key={m.id} style={appStyles.recentItem}>
                  <View style={appStyles.activityInfo}>
                    <Text style={appStyles.activityName}>{details || 'Misurazione'}</Text>
                    <Text style={appStyles.activityDate}>{dateStr}</Text>
                  </View>
                  <Pressable onPress={() => deleteBodyMetric(m.id)} hitSlop={8}>
                    <Text style={appStyles.delete}>Elimina</Text>
                  </Pressable>
                </View>
              );
            })
          )}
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
  savedMsg: {
    color: C.accent,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 10,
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
