import React from 'react';
import { Text, View } from 'react-native';
import { styles } from '../styles';
import type { ExercisePoint } from '../types';

export function ProgressChart({
  points, mode
}: {
  points: ExercisePoint[];
  mode: 'maxWeight' | 'volume';
}) {
  const data = points.slice(-12);
  const values = data.map(p => (mode === 'maxWeight' ? p.maxWeight : p.volume));
  const max = Math.max(1, ...values);

  return (
    <View style={styles.chartBox}>
      {data.map((p, i) => (
        <View key={`${p.date}-${i}`} style={styles.chartCol}>
          <Text style={styles.chartValue}>{Math.round(values[i])}</Text>
          <View style={[styles.chartBar, { height: Math.max(4, (values[i] / max) * 110) }]} />
          <Text style={styles.chartDate}>
            {new Date(p.date).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })}
          </Text>
        </View>
      ))}
    </View>
  );
}
