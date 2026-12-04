import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { computeExerciseBestPR } from '../logic/bodyweight';
import { estimateOneRepMax } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import { formatWeight } from '../utils/units';

export function PRScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const unit = app.preferences.unit;
  const sessions = app.sessions || [];

  // Raccoglie tutti gli esercizi distinti (sia pesi sia corpo libero!)
  const namesByKey = new Map<string, string>();
  for (const s of sessions) {
    for (const ex of s.exercises || []) {
      const clean = (ex.name || '').trim();
      if (!clean) continue;
      const key = clean.toLocaleLowerCase('it-IT');
      if (!namesByKey.has(key)) namesByKey.set(key, clean);
    }
  }

  const prList = Array.from(namesByKey.values())
    .map(name => {
      const pr = computeExerciseBestPR(sessions, name, app.allExercises, unit);
      if (!pr) return null;
      const e1rm =
        pr.mode === 'weight' && pr.maxWeightKg > 0 && pr.maxReps > 0
          ? estimateOneRepMax([{ weight: String(pr.maxWeightKg), reps: String(pr.maxReps) }])
          : null;
      const dateObj = pr.date ? new Date(pr.date) : null;
      const dateStr =
        dateObj && Number.isFinite(dateObj.getTime())
          ? dateObj.toLocaleDateString('it-IT')
          : 'Recente';
      return { name, pr, e1rm, dateStr };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.name.localeCompare(b.name, 'it'));

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>RECORD (PR)</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>MASSIMALI & CORPO LIBERO</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>🏆 Record Personali</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Carichi massimi ({unit}), max reps a corpo libero, zavorre e tenute isometriche.
          </Text>
        </View>

        <Pressable
          style={[appStyles.secondaryButton, { marginBottom: 16, borderColor: palette.accent }]}
          onPress={() => app.setScreen('goals')}
        >
          <Text style={[appStyles.secondaryButtonText, { color: palette.accent }]}>
            🎯 Imposta un obiettivo PR con stima ETA →
          </Text>
        </Pressable>

        {prList.length === 0 ? (
          <View
            style={[
              localStyles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={{ color: palette.muted, textAlign: 'center', lineHeight: 20 }}>
              Nessun PR registrato. Completa un allenamento (con pesi o a corpo libero)!
            </Text>
          </View>
        ) : (
          prList.map(({ name, pr, e1rm, dateStr }) => (
            <View
              key={name}
              style={[
                localStyles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <Text style={[localStyles.exerciseName, { color: palette.text }]}>{name}</Text>
                {pr.mode !== 'weight' ? (
                  <View style={[localStyles.badge, { backgroundColor: `${palette.accent}20`, borderColor: palette.accent }]}>
                    <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '800' }}>
                      {pr.mode === 'bodyweight_time' ? 'ISOMETRICO' : 'CORPO LIBERO'}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={localStyles.prRow}>
                <Text style={[localStyles.prValue, { color: palette.accent }]}>{pr.label}</Text>
                {e1rm !== null ? (
                  <View
                    style={[
                      localStyles.badge,
                      { backgroundColor: palette.light, borderColor: palette.border },
                    ]}
                  >
                    <Text style={{ color: palette.text, fontSize: 11, fontWeight: '700' }}>
                      1RM ~{formatWeight(e1rm, unit)}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[localStyles.dateText, { color: palette.muted }]}>
                Stabilito il: {dateStr}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  prRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  prValue: {
    fontSize: 21,
    fontWeight: '800',
  },
  badge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dateText: {
    fontSize: 12,
    marginTop: 8,
  },
});
