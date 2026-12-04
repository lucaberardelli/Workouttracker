import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { estimateOneRepMax, toNumber } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import { formatWeight } from '../utils/units';

type PRRecord = {
  name: string;
  weight: number;
  reps: number;
  estimated1RM: number | null;
  date: string;
};

export function PRScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const unit = app.preferences.unit;
  const sessions = app.sessions || [];

  const prs = new Map<string, PRRecord>();

  for (const s of sessions) {
    for (const ex of s.exercises || []) {
      const displayName = (ex.name || 'Esercizio').trim();
      const key = displayName.toLocaleLowerCase('it-IT');
      for (const set of ex.sets || []) {
        const w = toNumber(set.weight);
        const r = Math.floor(toNumber(set.reps));
        if (w <= 0) continue;

        const current = prs.get(key);
        const isBetter =
          !current ||
          w > current.weight ||
          (w === current.weight && r > current.reps);

        if (isBetter) {
          const parsedDate = s.date ? new Date(s.date) : null;
          const dateLabel =
            parsedDate && Number.isFinite(parsedDate.getTime())
              ? parsedDate.toLocaleDateString('it-IT')
              : 'Recente';
          prs.set(key, {
            name: current?.name ?? displayName,
            weight: w,
            reps: r,
            estimated1RM:
              r > 0 ? estimateOneRepMax([{ weight: String(w), reps: String(r) }]) : null,
            date: dateLabel,
          });
        }
      }
    }
  }

  const prList = Array.from(prs.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'it')
  );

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
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>MASSIMALI STORICI (#17)</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>🏆 Record Personali</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            I tuoi carichi migliori ({unit}) calcolati automaticamente dagli allenamenti salvati.
          </Text>
        </View>

        {prList.length === 0 ? (
          <View
            style={[
              localStyles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={{ color: palette.muted, textAlign: 'center', lineHeight: 20 }}>
              Nessun PR registrato. Completa un allenamento inserendo peso e ripetizioni!
            </Text>
          </View>
        ) : (
          prList.map(pr => (
            <View
              key={pr.name}
              style={[
                localStyles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[localStyles.exerciseName, { color: palette.text }]}>
                {pr.name}
              </Text>
              <View style={localStyles.prRow}>
                <Text style={[localStyles.prValue, { color: palette.accent }]}>
                  {formatWeight(pr.weight, unit)}{' '}
                  <Text style={[localStyles.prSub, { color: palette.muted }]}>
                    × {pr.reps} reps
                  </Text>
                </Text>
                {pr.estimated1RM !== null ? (
                  <View
                    style={[
                      localStyles.badge,
                      { backgroundColor: palette.light, borderColor: palette.border },
                    ]}
                  >
                    <Text style={{ color: palette.text, fontSize: 11, fontWeight: '700' }}>
                      1RM ~{formatWeight(pr.estimated1RM, unit)}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[localStyles.dateText, { color: palette.muted }]}>
                Stabilito il: {pr.date}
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
    marginBottom: 6,
  },
  prRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  prValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  prSub: {
    fontSize: 14,
    fontWeight: '500',
  },
  badge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  dateText: {
    fontSize: 12,
    marginTop: 8,
  },
});
