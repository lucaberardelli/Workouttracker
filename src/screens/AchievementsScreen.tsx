import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';

export function AchievementsScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const { badges, setScreen, dayStreak, weekStreak } = app;
  const unlockedCount = badges.filter(b => b.unlocked).length;

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>MEDAGLIE & OBIETTIVI</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>TRAGUARDI</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>🏅 Medaglie</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            {unlockedCount} di {badges.length} traguardi sbloccati · Streak: {weekStreak} sett. ({dayStreak} gg)
          </Text>
        </View>

        <View style={localStyles.grid}>
          {badges.map(b => {
            const pct = `${Math.round(b.progress * 100)}%` as `${number}%`;
            return (
              <View
                key={b.id}
                style={[
                  localStyles.card,
                  {
                    backgroundColor: palette.surface,
                    borderColor: b.unlocked ? palette.accent : palette.border,
                    opacity: b.unlocked ? 1 : 0.82,
                  },
                ]}
              >
                <View style={localStyles.topRow}>
                  <Text style={localStyles.icon}>{b.icon}</Text>
                  <View
                    style={[
                      localStyles.statusPill,
                      {
                        backgroundColor: b.unlocked ? `${palette.accent}22` : palette.light,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: b.unlocked ? palette.accent : palette.muted,
                        fontSize: 10,
                        fontWeight: '800',
                      }}
                    >
                      {b.unlocked ? 'SBLOCCATA ✓' : b.progressLabel}
                    </Text>
                  </View>
                </View>

                <Text style={[localStyles.title, { color: palette.text }]}>{b.title}</Text>
                <Text style={[localStyles.desc, { color: palette.muted }]}>{b.description}</Text>

                <View style={[localStyles.track, { backgroundColor: palette.light }]}>
                  <View
                    style={[
                      localStyles.fill,
                      {
                        width: pct,
                        backgroundColor: b.unlocked ? palette.accent : palette.muted,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  grid: {
    gap: 12,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    fontSize: 28,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  desc: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 10,
    lineHeight: 18,
  },
  track: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
});
