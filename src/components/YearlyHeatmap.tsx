import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { buildYearlyActivityGrid } from '../logic/badges';
import { useTheme } from '../theme';
import type { WorkoutSession } from '../types';

export function YearlyHeatmap({ sessions }: { sessions: WorkoutSession[] }) {
  const { palette } = useTheme();
  const { weeks, activeDays } = buildYearlyActivityGrid(sessions);

  const cellColor = (level: 0 | 1 | 2) => {
    if (level === 0) return palette.isLight ? '#E4E4E7' : '#222227';
    if (level === 1) return `${palette.accent}70`;
    return palette.accent;
  };

  return (
    <View
      style={[
        localStyles.card,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={localStyles.headerRow}>
        <Text style={[localStyles.title, { color: palette.text }]}>
          📅 Calendario Annuale (52 settimane)
        </Text>
        <Text style={[localStyles.badge, { color: palette.accent }]}>
          {activeDays} giorni attivi
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={localStyles.grid}>
          {weeks.map((week, wIdx) => (
            <View key={wIdx} style={localStyles.weekCol}>
              {week.map(day => (
                <View
                  key={day.key}
                  style={[localStyles.cell, { backgroundColor: cellColor(day.level) }]}
                />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={localStyles.legend}>
        <Text style={[localStyles.legendText, { color: palette.muted }]}>Riposo</Text>
        <View style={[localStyles.legendCell, { backgroundColor: cellColor(0) }]} />
        <View style={[localStyles.legendCell, { backgroundColor: cellColor(1) }]} />
        <View style={[localStyles.legendCell, { backgroundColor: cellColor(2) }]} />
        <Text style={[localStyles.legendText, { color: palette.muted }]}>Intenso</Text>
      </View>
    </View>
  );
}

const localStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    flexShrink: 0,
  },
  grid: {
    flexDirection: 'row',
    gap: 3,
    paddingVertical: 2,
  },
  weekCol: {
    gap: 3,
  },
  cell: {
    width: 10,
    height: 10,
    borderRadius: 2.5,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 10,
  },
  legendCell: {
    width: 10,
    height: 10,
    borderRadius: 2.5,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '600',
  },
});
