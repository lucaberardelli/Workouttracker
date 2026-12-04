import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { computeYearlyWrapped } from '../logic/badges';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import { shareViaWhatsApp } from '../utils/pdfReport';
import { formatVolume, formatWeight } from '../utils/units';

export function WrappedScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const unit = app.preferences.unit;
  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    app.sessions.forEach(s => {
      const y = new Date(s.date).getFullYear();
      if (Number.isFinite(y) && y > 2000) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [app.sessions, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0] ?? currentYear);
  const data = useMemo(
    () => computeYearlyWrapped(app.sessions, selectedYear),
    [app.sessions, selectedYear]
  );

  const shareText = [
    `✨ Il mio Workout Wrapped ${data.year} — Workout Tracker Pro`,
    `🏋️ ${data.sessionsCount} allenamenti · ⏱️ ${data.totalHours} ore in palestra`,
    `⚖️ Volume totale: ${formatVolume(data.totalVolumeKg, unit)} (${data.totalSets} serie)`,
    data.favoriteExercise ? `🔥 Esercizio preferito: ${data.favoriteExercise.name}` : null,
    data.topPR
      ? `🏆 Top PR: ${data.topPR.name} ${formatWeight(data.topPR.weightKg, unit)} × ${data.topPR.reps}`
      : null,
    data.busiestMonth ? `📅 Mese più attivo: ${data.busiestMonth.label}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>WRAPPED {selectedYear}</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>RIEPILOGO ANNUALE</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>✨ Il tuo {selectedYear}</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Un anno di sudore, carichi e costanza riassunto in stile Wrapped.
          </Text>
        </View>

        <View style={appStyles.quickExercises}>
          {availableYears.map(y => (
            <Chip
              key={y}
              label={String(y)}
              active={selectedYear === y}
              onPress={() => setSelectedYear(y)}
            />
          ))}
        </View>

        {data.sessionsCount === 0 ? (
          <View
            style={[
              localStyles.heroCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={{ color: palette.muted, textAlign: 'center', lineHeight: 20 }}>
              Nessun allenamento registrato nel {selectedYear}. Completa le tue sessioni per sbloccare il Wrapped!
            </Text>
          </View>
        ) : (
          <>
            <View
              style={[
                localStyles.heroCard,
                { backgroundColor: `${palette.accent}18`, borderColor: palette.accent },
              ]}
            >
              <Text style={[localStyles.heroKicker, { color: palette.accent }]}>
                VOLUME TOTALE SOLLEVATO
              </Text>
              <Text style={[localStyles.heroNumber, { color: palette.text }]}>
                {formatVolume(data.totalVolumeKg, unit)}
              </Text>
              <Text style={[localStyles.heroSub, { color: palette.muted }]}>
                in {data.sessionsCount} sessioni · {data.totalSets} serie · {data.totalHours} ore
              </Text>
            </View>

            <View style={localStyles.cardsGrid}>
              <View
                style={[
                  localStyles.miniCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={localStyles.miniEmoji}>🔥</Text>
                <Text style={[localStyles.miniLabel, { color: palette.muted }]}>
                  ESERCIZIO PIÙ PRATICATO
                </Text>
                <Text style={[localStyles.miniVal, { color: palette.text }]}>
                  {data.favoriteExercise ? data.favoriteExercise.name : '—'}
                </Text>
                {data.favoriteExercise ? (
                  <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '700', marginTop: 3 }}>
                    {data.favoriteExercise.count} sessioni
                  </Text>
                ) : null}
              </View>

              <View
                style={[
                  localStyles.miniCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={localStyles.miniEmoji}>🏆</Text>
                <Text style={[localStyles.miniLabel, { color: palette.muted }]}>TOP RECORD (PR)</Text>
                <Text style={[localStyles.miniVal, { color: palette.text }]}>
                  {data.topPR ? data.topPR.name : '—'}
                </Text>
                {data.topPR ? (
                  <Text style={{ color: palette.accent, fontSize: 12, fontWeight: '800', marginTop: 3 }}>
                    {formatWeight(data.topPR.weightKg, unit)} × {data.topPR.reps}
                  </Text>
                ) : null}
              </View>

              <View
                style={[
                  localStyles.miniCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={localStyles.miniEmoji}>📅</Text>
                <Text style={[localStyles.miniLabel, { color: palette.muted }]}>MESE PIÙ ATTIVO</Text>
                <Text style={[localStyles.miniVal, { color: palette.text }]}>
                  {data.busiestMonth ? data.busiestMonth.label : '—'}
                </Text>
                {data.busiestMonth ? (
                  <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '700', marginTop: 3 }}>
                    {data.busiestMonth.count} allenamenti
                  </Text>
                ) : null}
              </View>

              <View
                style={[
                  localStyles.miniCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={localStyles.miniEmoji}>📈</Text>
                <Text style={[localStyles.miniLabel, { color: palette.muted }]}>PROGRESSIONE</Text>
                <Text style={[localStyles.miniVal, { color: palette.accent }]}>
                  {data.progressionPercent !== null
                    ? `${data.progressionPercent >= 0 ? '+' : ''}${data.progressionPercent}%`
                    : '—'}
                </Text>
                <Text style={{ color: palette.muted, fontSize: 10, marginTop: 3 }}>
                  volume prima vs ultima
                </Text>
              </View>
            </View>

            <Pressable
              style={[appStyles.finishButton, { backgroundColor: palette.accent }]}
              onPress={() => {
                void shareViaWhatsApp(shareText);
              }}
            >
              <Text style={[appStyles.finishText, { color: palette.accentText }]}>
                📲 Condividi il tuo Wrapped {selectedYear}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  heroCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 22,
    marginBottom: 16,
    alignItems: 'center',
  },
  heroKicker: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  heroNumber: {
    fontSize: 34,
    fontWeight: '900',
    marginTop: 8,
  },
  heroSub: {
    fontSize: 13,
    marginTop: 6,
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  miniCard: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 140,
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
  },
  miniEmoji: {
    fontSize: 22,
    marginBottom: 8,
  },
  miniLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  miniVal: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
});
