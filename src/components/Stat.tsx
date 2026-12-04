import React from 'react';
import { Text, View } from 'react-native';
import { styles } from '../styles';
import { useTheme } from '../theme';

export function Stat({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.statLabel, { color: palette.muted }]}>{label}</Text>
      <View style={styles.statValueRow}>
        <Text style={[styles.statValue, { color: palette.text }]}>{value}</Text>
        <Text style={[styles.statUnit, { color: palette.accent }]}>{unit}</Text>
      </View>
    </View>
  );
}
