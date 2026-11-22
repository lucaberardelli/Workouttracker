import React from 'react';
import { Text, Pressable } from 'react-native';
import { styles } from '../styles';
import { C } from '../theme';

export function Chip({
  label, active, onPress
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && { backgroundColor: C.accent }]}
    >
      <Text style={[styles.chipText, active && { color: '#11170D', fontWeight: '800' }]}>
        {label}
      </Text>
    </Pressable>
  );
}
