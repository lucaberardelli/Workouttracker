import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { calculateWeeklyMuscleVolume, getRecoveryStatus } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { C } from '../theme';

type Period = 7 | 30 | 'all';

function heatColor(sets: number, period: Period): string {
  const scale = period === 7 ? 1 : period === 30 ? 4 : 8;
  const normalized = sets / scale;
  if (normalized <= 0) return '#27272A';
  if (normalized < 6) return '#059669'; // leggero
  if (normalized < 14) return '#10B981'; // produttivo
  if (normalized < 22) return '#F59E0B'; // intenso
  return '#EF4444'; // carico elevato
}

export function MuscleHeatmapScreen({ app }: { app: WorkoutApp }) {
  const [period, setPeriod] = useState<Period>(7);
  const sessions = app.sessions || [];
  const volumeMap = calculateWeeklyMuscleVolume(sessions, app.allExercises, period);
  const totalSets = Object.values(volumeMap).reduce((sum, count) => sum + count, 0);

  // Stato recupero calibrato sul carico settimanale equivalente
  const weeklyEquivalent = period === 7 ? totalSets : period === 30 ? Math.round(totalSets / 4) : totalSets;
  const recovery = getRecoveryStatus(weeklyEquivalent);

  const muscles = [
    { key: 'Petto', name: 'Petto', sets: volumeMap.Petto || 0 },
    { key: 'Dorso', name: 'Dorso', sets: volumeMap.Dorso || 0 },
    { key: 'Gambe', name: 'Gambe', sets: volumeMap.Gambe || 0 },
    { key: 'Spalle', name: 'Spalle', sets: volumeMap.Spalle || 0 },
    { key: 'Braccia', name: 'Braccia', sets: volumeMap.Braccia || 0 },
    { key: 'Core', name: 'Core', sets: volumeMap.Core || 0 },
  ].map(m => ({ ...m, color: heatColor(m.sets, period) }));

  const maxSets = Math.max(12, ...muscles.map(m => m.sets));
  const periodLabel =
    period === 7 ? 'negli ultimi 7 giorni' : period === 30 ? 'negli ultimi 30 giorni' : 'in tutto lo storico';

  const byKey = Object.fromEntries(muscles.map(m => [m.key, m])) as Record<
    string,
    { sets: number; color: string }
  >;

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={appStyles.header}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={appStyles.back}>← Torna alla Home</Text>
          </Pressable>
          <Text style={appStyles.brandPro}>MAPPA MUSCOLI</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={appStyles.eyebrow}>ANALISI VOLUME</Text>
          <Text style={appStyles.heading}>🔥 Mappa & Recupero</Text>
          <Text style={appStyles.subtitle}>
            Distribuzione del volume muscolare {periodLabel}.
          </Text>
        </View>

        {/* Selettore periodo */}
        <View style={appStyles.quickExercises}>
          <Chip label="7 giorni" active={period === 7} onPress={() => setPeriod(7)} />
          <Chip label="30 giorni" active={period === 30} onPress={() => setPeriod(30)} />
          <Chip label="Tutto" active={period === 'all'} onPress={() => setPeriod('all')} />
        </View>

        {/* Box di stato recupero */}
        <View
          style={[
            localStyles.card,
            { backgroundColor: `${recovery.color}15`, borderColor: recovery.color },
          ]}
        >
          <Text style={[localStyles.cardTitle, { color: recovery.color }]}>
            Stato: {recovery.status}
          </Text>
          <Text style={localStyles.adviceText}>{recovery.advice}</Text>
          <Text style={localStyles.setsTotalText}>
            Serie totali ({period === 7 ? '7 gg' : period === 30 ? '30 gg' : 'storico'}):{' '}
            <Text style={{ fontWeight: '800', color: C.text }}>{totalSets}</Text>
          </Text>
        </View>

        {/* Mappa corporea visiva (Fronte / Retro) */}
        <View style={localStyles.diagramCard}>
          <Text style={localStyles.diagramTitle}>Mappa termica corporea</Text>
          <View style={localStyles.bodiesRow}>
            {/* Vista Frontale */}
            <View style={localStyles.bodyCol}>
              <Text style={localStyles.bodyViewLabel}>FRONTE</Text>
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
              <Text style={localStyles.bodyViewLabel}>RETRO</Text>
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

          {/* Legenda intensità */}
          <View style={localStyles.legendRow}>
            {[
              { label: '0', color: '#27272A' },
              { label: 'Basso', color: '#059669' },
              { label: 'Ottimo', color: '#10B981' },
              { label: 'Alto', color: '#F59E0B' },
              { label: 'Max', color: '#EF4444' },
            ].map(item => (
              <View key={item.label} style={localStyles.legendItem}>
                <View style={[localStyles.legendDot, { backgroundColor: item.color }]} />
                <Text style={localStyles.legendText}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={localStyles.sectionTitle}>Volume per Distretto</Text>

        {muscles.map(m => {
          const pct = m.sets > 0 ? Math.max(6, Math.round((m.sets / maxSets) * 100)) : 0;
          const fillPercent = `${Math.min(pct, 100)}%` as `${number}%`;
          const badgeColor = m.sets > 0 ? m.color : C.muted;
          return (
            <View
              key={m.key}
              style={[localStyles.muscleCard, { borderLeftColor: m.color }]}
            >
              <View style={localStyles.muscleRow}>
                <Text style={localStyles.muscleName}>{m.name}</Text>
                <Text style={[localStyles.setsBadge, { color: badgeColor }]}>
                  {m.sets} serie
                </Text>
              </View>
              <View style={localStyles.track}>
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
    color: C.text,
    marginBottom: 10,
    lineHeight: 19,
  },
  setsTotalText: {
    fontSize: 12,
    color: C.muted,
  },
  diagramCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginBottom: 20,
  },
  diagramTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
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
    color: C.muted,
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
    gap: 12,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.border,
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
    color: C.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: C.text,
    marginBottom: 12,
  },
  muscleCard: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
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
    color: C.text,
    flexShrink: 1,
  },
  setsBadge: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 0,
  },
  track: {
    height: 8,
    backgroundColor: C.light,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 4,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
});
