import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { buildAdaptiveMuscleReport, GOAL_LABELS } from '../logic/adaptiveMuscleMap';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';

type Period = 7 | 30 | 'all';

export function MuscleHeatmapScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const [period, setPeriod] = useState<Period>(7);

  const report = useMemo(
    () =>
      buildAdaptiveMuscleReport({
        sessions: app.sessions || [],
        library: app.allExercises,
        preferences: app.preferences,
        period,
      }),
    [app.sessions, app.allExercises, app.preferences, period]
  );

  const byKey = Object.fromEntries(report.muscles.map(m => [m.key, m])) as Record<
    string,
    (typeof report.muscles)[number]
  >;

  const goalInfo = GOAL_LABELS[report.goal];

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>MUSCLE MAP ADATTIVA</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>
            CALIBRATA SUL TUO OBIETTIVO
          </Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>🔥 Mappa & Recupero</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Piano attivo: {goalInfo.emoji} {goalInfo.title} · {report.weeklyGoalDays}×/settimana
            {app.preferences.focusMuscles.length > 0
              ? ` · Focus: ${app.preferences.focusMuscles.join(', ')}`
              : ''}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Chip label="7 giorni" active={period === 7} onPress={() => setPeriod(7)} />
            <Chip label="30 giorni" active={period === 30} onPress={() => setPeriod(30)} />
            <Chip label="Tutto" active={period === 'all'} onPress={() => setPeriod('all')} />
          </View>
          <Pressable
            onPress={() => app.setShowGoalOnboarding(true)}
            style={{
              backgroundColor: palette.light,
              borderColor: palette.accent,
              borderWidth: 1,
              borderRadius: 14,
              paddingHorizontal: 10,
              paddingVertical: 6,
            }}
          >
            <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '800' }}>
              ⚙ Modifica obiettivo
            </Text>
          </Pressable>
        </View>

        {/* Box di stato adattivo rispetto all'obiettivo e frequenza impostati */}
        <View
          style={[
            localStyles.card,
            {
              backgroundColor: `${report.accentColor}16`,
              borderColor: report.accentColor,
            },
          ]}
        >
          <Text style={[localStyles.cardTitle, { color: report.accentColor }]}>
            {report.headline}
          </Text>
          <Text style={[localStyles.adviceText, { color: palette.text }]}>{report.advice}</Text>
          <Text style={[localStyles.setsTotalText, { color: palette.muted }]}>
            Sedute nel periodo:{' '}
            <Text style={{ fontWeight: '800', color: palette.text }}>
              {report.workoutsInPeriod}/{report.targetWorkoutsInPeriod}
            </Text>{' '}
            · Serie totali:{' '}
            <Text style={{ fontWeight: '800', color: palette.text }}>{report.totalSets}</Text>
          </Text>
        </View>

        {/* Mappa corporea visiva (Fronte / Retro) */}
        <View
          style={[
            localStyles.diagramCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[localStyles.diagramTitle, { color: palette.text }]}>
            Mappa termica adattiva al target
          </Text>
          <View style={localStyles.bodiesRow}>
            {/* Vista Frontale */}
            <View style={localStyles.bodyCol}>
              <Text style={[localStyles.bodyViewLabel, { color: palette.muted }]}>FRONTE</Text>
              <View style={localStyles.head} />
              <View style={localStyles.upperRow}>
                <View style={[localStyles.arm, { backgroundColor: byKey.Braccia.color }]} />
                <View style={localStyles.torsoCol}>
                  <View style={[localStyles.shoulders, { backgroundColor: byKey.Spalle.color }]}>
                    <Text style={localStyles.zoneLabel}>Spalle</Text>
                  </View>
                  <View style={[localStyles.chest, { backgroundColor: byKey.Petto.color }]}>
                    <Text style={localStyles.zoneLabel}>Petto</Text>
                  </View>
                  <View style={[localStyles.core, { backgroundColor: byKey.Core.color }]}>
                    <Text style={localStyles.zoneLabel}>Core</Text>
                  </View>
                </View>
                <View style={[localStyles.arm, { backgroundColor: byKey.Braccia.color }]} />
              </View>
              <View style={localStyles.legsRow}>
                <View style={[localStyles.leg, { backgroundColor: byKey.Gambe.color }]} />
                <View style={[localStyles.leg, { backgroundColor: byKey.Gambe.color }]} />
              </View>
            </View>

            {/* Vista Posteriore */}
            <View style={localStyles.bodyCol}>
              <Text style={[localStyles.bodyViewLabel, { color: palette.muted }]}>RETRO</Text>
              <View style={localStyles.head} />
              <View style={localStyles.upperRow}>
                <View style={[localStyles.arm, { backgroundColor: byKey.Braccia.color }]} />
                <View style={localStyles.torsoCol}>
                  <View style={[localStyles.shoulders, { backgroundColor: byKey.Spalle.color }]}>
                    <Text style={localStyles.zoneLabel}>Spalle</Text>
                  </View>
                  <View style={[localStyles.back, { backgroundColor: byKey.Dorso.color }]}>
                    <Text style={localStyles.zoneLabel}>Dorso</Text>
                  </View>
                </View>
                <View style={[localStyles.arm, { backgroundColor: byKey.Braccia.color }]} />
              </View>
              <View style={localStyles.legsRow}>
                <View style={[localStyles.leg, { backgroundColor: byKey.Gambe.color }]} />
                <View style={[localStyles.leg, { backgroundColor: byKey.Gambe.color }]} />
              </View>
            </View>
          </View>

          {/* Legenda stati adattivi */}
          <View style={[localStyles.legendRow, { borderTopColor: palette.border }]}>
            {[
              { label: 'Target OK ✓', color: '#10B981' },
              { label: 'In corso', color: '#38BDF8' },
              { label: 'Focus prioritario', color: '#F59E0B' },
              { label: 'Riposo / Opz.', color: '#27272A' },
            ].map(item => (
              <View key={item.label} style={localStyles.legendItem}>
                <View style={[localStyles.legendDot, { backgroundColor: item.color }]} />
                <Text style={[localStyles.legendText, { color: palette.muted }]}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={[localStyles.sectionTitle, { color: palette.text }]}>
          Avanzamento per Distretto
        </Text>

        {report.muscles.map(m => {
          const pct = Math.min(100, Math.round(m.ratio * 100));
          const fillPercent = `${m.sets > 0 ? Math.max(8, pct) : 0}%` as `${number}%`;
          return (
            <View
              key={m.key}
              style={[
                localStyles.muscleCard,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  borderLeftColor: m.color,
                },
              ]}
            >
              <View style={localStyles.muscleRow}>
                <Text style={[localStyles.muscleName, { color: palette.text }]}>
                  {m.isFocus ? '★ ' : ''}
                  {m.name}
                </Text>
                <Text
                  style={[
                    localStyles.setsBadge,
                    { color: m.status === 'rest' ? palette.muted : m.color },
                  ]}
                >
                  {m.statusLabel}
                </Text>
              </View>
              <View style={[localStyles.track, { backgroundColor: palette.light }]}>
                <View
                  style={[
                    localStyles.fill,
                    { width: fillPercent, backgroundColor: m.color },
                  ]}
                />
              </View>
            </View>
          );
        })}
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
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  adviceText: {
    fontSize: 13,
    marginBottom: 10,
    lineHeight: 19,
  },
  setsTotalText: {
    fontSize: 12,
  },
  diagramCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  diagramTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 14,
  },
  bodiesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 12,
  },
  bodyCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  bodyViewLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  head: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#27272A',
    marginBottom: 5,
  },
  upperRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
  },
  arm: {
    width: 16,
    height: 70,
    borderRadius: 8,
    marginTop: 6,
  },
  torsoCol: {
    width: 68,
    gap: 4,
  },
  shoulders: {
    height: 20,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chest: {
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  core: {
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: {
    height: 60,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneLabel: {
    color: '#FAFAFA',
    fontSize: 9,
    fontWeight: '800',
  },
  legsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 5,
  },
  leg: {
    width: 28,
    height: 62,
    borderRadius: 9,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },
  muscleCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderLeftWidth: 5,
  },
  muscleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  muscleName: {
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  setsBadge: {
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 0,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 4,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
});
