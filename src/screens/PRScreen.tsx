import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { estimateOneRepMax, toNumber } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { C } from '../theme';

type PRRecord = {
  name: string;
  weight: number;
  reps: number;
  estimated1RM: number | null;
  date: string;
};

export function PRScreen({ app }: { app: WorkoutApp }) {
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
            estimated1RM: r > 0 ? estimateOneRepMax([{ weight: String(w), reps: String(r) }]) : null,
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
        <View style={appStyles.header}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={appStyles.back}>← Torna alla Home</Text>
          </Pressable>
          <Text style={appStyles.brandPro}>RECORD (PR)</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={appStyles.eyebrow}>MASSIMALI STORICI</Text>
          <Text style={appStyles.heading}>🏆 Record Personali</Text>
          <Text style={appStyles.subtitle}>
            I tuoi carichi migliori calcolati dagli allenamenti salvati.
          </Text>
        </View>

        {prList.length === 0 ? (
          <View style={localStyles.card}>
            <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 20 }}>
              Nessun PR registrato. Completa un allenamento inserendo peso e ripetizioni!
            </Text>
          </View>
        ) : (
          prList.map(pr => (
            <View key={pr.name} style={localStyles.card}>
              <Text style={localStyles.exerciseName}>{pr.name}</Text>
              <View style={localStyles.prRow}>
                <Text style={localStyles.prValue}>
                  {pr.weight.toLocaleString('it-IT')} kg{' '}
                  <Text style={localStyles.prSub}>× {pr.reps} reps</Text>
                </Text>
                {pr.estimated1RM !== null ? (
                  <View style={localStyles.badge}>
                    <Text style={localStyles.badgeText}>
                      1RM ~{pr.estimated1RM.toLocaleString('it-IT')} kg
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={localStyles.dateText}>Stabilito il: {pr.date}</Text>
            </View>
          ))
        )}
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
    marginBottom: 12,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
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
    color: C.accent,
  },
  prSub: {
    fontSize: 14,
    fontWeight: '500',
    color: C.muted,
  },
  badge: {
    backgroundColor: C.light,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {
    color: C.text,
    fontSize: 11,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 12,
    color: C.muted,
    marginTop: 8,
  },
});
