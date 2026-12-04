import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { toNumber } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import { formatWeight } from '../utils/units';

type ChartMetric = 'weight' | 'waist' | 'arms' | 'thighs' | 'bodyFat';

export function BodyMetricsScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const { bodyMetrics, addBodyMetric, deleteBodyMetric, setScreen, preferences } = app;
  const unit = preferences.unit;
  const latest = bodyMetrics[0] ?? null;
  const previous = bodyMetrics[1] ?? null;

  const [weight, setWeight] = useState(latest?.weight ?? '');
  const [bodyFat, setBodyFat] = useState(latest?.bodyFat ?? '');
  const [waist, setWaist] = useState(latest?.waist ?? '');
  const [arms, setArms] = useState(latest?.arms ?? '');
  const [thighs, setThighs] = useState(latest?.thighs ?? '');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('weight');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!latest) return;
    setWeight(old => (old === '' ? latest.weight : old));
    setBodyFat(old => (old === '' ? latest.bodyFat : old));
    setWaist(old => (old === '' ? latest.waist : old));
    setArms(old => (old === '' ? latest.arms ?? '' : old));
    setThighs(old => (old === '' ? latest.thighs ?? '' : old));
  }, [latest?.id]);

  const wNum = toNumber(weight);
  const bfNum = toNumber(bodyFat);
  const leanMass =
    wNum > 0 && bodyFat.trim() !== '' && bfNum >= 0 && bfNum < 100
      ? formatWeight(wNum * (1 - bfNum / 100), unit)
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

  const chartPoints = [...bodyMetrics]
    .reverse()
    .map(m => ({ id: m.id, date: m.date, value: toNumber(m[chartMetric]) }))
    .filter(p => p.value > 0)
    .slice(-10);

  const minVal = chartPoints.length > 0 ? Math.min(...chartPoints.map(p => p.value)) : 0;
  const maxVal = chartPoints.length > 0 ? Math.max(...chartPoints.map(p => p.value)) : 1;
  const range = Math.max(1, maxVal - minVal);

  async function handleSave() {
    const ok = await addBodyMetric(weight, bodyFat, waist, arms, thighs);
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
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>MISURE CORPOREE</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>ANTROPOMETRIA (#20)</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>📏 Misure Corporee</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Monitora peso, massa grassa e circonferenze (vita, braccia, cosce) nel tempo.
          </Text>
        </View>

        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[localStyles.cardTitle, { color: palette.text }]}>Nuova misurazione</Text>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[localStyles.label, { color: palette.muted }]}>Peso (kg)</Text>
              <TextInput
                style={[
                  localStyles.input,
                  { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                ]}
                keyboardType="decimal-pad"
                value={weight}
                onChangeText={setWeight}
                placeholder="Es. 78.5"
                placeholderTextColor={palette.muted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[localStyles.label, { color: palette.muted }]}>Grasso (%)</Text>
              <TextInput
                style={[
                  localStyles.input,
                  { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                ]}
                keyboardType="decimal-pad"
                value={bodyFat}
                onChangeText={setBodyFat}
                placeholder="Es. 14.2"
                placeholderTextColor={palette.muted}
              />
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[localStyles.label, { color: palette.muted }]}>Vita (cm)</Text>
              <TextInput
                style={[
                  localStyles.input,
                  { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                ]}
                keyboardType="decimal-pad"
                value={waist}
                onChangeText={setWaist}
                placeholder="81"
                placeholderTextColor={palette.muted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[localStyles.label, { color: palette.muted }]}>Braccia (cm)</Text>
              <TextInput
                style={[
                  localStyles.input,
                  { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                ]}
                keyboardType="decimal-pad"
                value={arms}
                onChangeText={setArms}
                placeholder="38"
                placeholderTextColor={palette.muted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[localStyles.label, { color: palette.muted }]}>Cosce (cm)</Text>
              <TextInput
                style={[
                  localStyles.input,
                  { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                ]}
                keyboardType="decimal-pad"
                value={thighs}
                onChangeText={setThighs}
                placeholder="58"
                placeholderTextColor={palette.muted}
              />
            </View>
          </View>

          <Pressable
            style={[appStyles.finishButton, { marginTop: 16, backgroundColor: palette.accent }]}
            onPress={() => {
              void handleSave();
            }}
          >
            <Text style={[appStyles.finishText, { color: palette.accentText }]}>
              Salva misurazione
            </Text>
          </Pressable>

          {savedFeedback ? (
            <Text style={[localStyles.savedMsg, { color: palette.accent }]}>
              ✓ {savedFeedback}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[localStyles.cardTitle, { color: palette.text }]}>Riepilogo Attuale</Text>
          <View style={[localStyles.rowResult, { backgroundColor: palette.light }]}>
            <Text style={{ color: palette.muted, fontSize: 13 }}>Peso attuale:</Text>
            <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 14 }}>
              {wNum > 0 ? formatWeight(wNum, unit) : '—'}
              {weightDelta ? ` (${weightDelta})` : ''}
            </Text>
          </View>
          <View style={[localStyles.rowResult, { backgroundColor: palette.light }]}>
            <Text style={{ color: palette.muted, fontSize: 13 }}>Massa Magra stimata:</Text>
            <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 14 }}>
              {leanMass}
            </Text>
          </View>
          <View style={[localStyles.rowResult, { backgroundColor: palette.light, marginBottom: 0 }]}>
            <Text style={{ color: palette.muted, fontSize: 13 }}>Circonferenze:</Text>
            <Text style={{ color: palette.text, fontWeight: '700', fontSize: 12 }}>
              Vita {waist || '—'} · Braccia {arms || '—'} · Cosce {thighs || '—'} cm
            </Text>
          </View>
        </View>

        {/* Grafico temporale multi-metrica */}
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[localStyles.cardTitle, { color: palette.text }]}>
            Andamento nel tempo
          </Text>
          <View style={appStyles.quickExercises}>
            {(
              [
                { k: 'weight', l: 'Peso' },
                { k: 'waist', l: 'Vita' },
                { k: 'arms', l: 'Braccia' },
                { k: 'thighs', l: 'Cosce' },
                { k: 'bodyFat', l: '% Grasso' },
              ] as const
            ).map(m => (
              <Chip
                key={m.k}
                label={m.l}
                active={chartMetric === m.k}
                onPress={() => setChartMetric(m.k)}
              />
            ))}
          </View>

          {chartPoints.length >= 2 ? (
            <View style={appStyles.chartBox}>
              {chartPoints.map(pt => {
                const normalized = (pt.value - minVal) / range;
                const barHeight = Math.round(28 + normalized * 82);
                const dateLabel = new Date(pt.date).toLocaleDateString('it-IT', {
                  day: '2-digit',
                  month: '2-digit',
                });
                return (
                  <View key={pt.id} style={appStyles.chartCol}>
                    <Text style={[appStyles.chartValue, { color: palette.text }]}>
                      {pt.value.toLocaleString('it-IT')}
                    </Text>
                    <View
                      style={[
                        appStyles.chartBar,
                        { height: barHeight, backgroundColor: palette.accent },
                      ]}
                    />
                    <Text style={[appStyles.chartDate, { color: palette.muted }]}>
                      {dateLabel}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={[appStyles.empty, { color: palette.muted }]}>
              Registra almeno 2 misurazioni con questo valore per vedere il grafico temporale.
            </Text>
          )}
        </View>

        <View style={appStyles.sectionRow}>
          <Text style={[appStyles.sectionTitle, { color: palette.text }]}>
            Storico misurazioni
          </Text>
          <Text style={[appStyles.mutedSmall, { color: palette.muted }]}>
            {bodyMetrics.length} VOCI
          </Text>
        </View>

        <View
          style={[
            appStyles.list,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {bodyMetrics.length === 0 ? (
            <Text style={[appStyles.empty, { color: palette.muted }]}>
              Nessuna misurazione salvata.
            </Text>
          ) : (
            bodyMetrics.map(m => {
              const dateStr = new Date(m.date).toLocaleDateString('it-IT');
              const details = [
                m.weight ? `${m.weight} kg` : null,
                m.bodyFat ? `${m.bodyFat}% BF` : null,
                m.waist ? `Vita ${m.waist}cm` : null,
                m.arms ? `Braccia ${m.arms}cm` : null,
                m.thighs ? `Cosce ${m.thighs}cm` : null,
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <View
                  key={m.id}
                  style={[appStyles.recentItem, { borderBottomColor: palette.border }]}
                >
                  <View style={appStyles.activityInfo}>
                    <Text style={[appStyles.activityName, { color: palette.text }]}>
                      {details || 'Misurazione'}
                    </Text>
                    <Text style={[appStyles.activityDate, { color: palette.muted }]}>
                      {dateStr}
                    </Text>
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
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  input: {
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: 16,
  },
  savedMsg: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 10,
  },
  rowResult: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 11,
    borderRadius: 8,
    marginBottom: 8,
    gap: 8,
  },
});
