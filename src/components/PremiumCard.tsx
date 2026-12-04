import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { PREMIUM_BENEFITS } from '../premium/premium';
import { styles } from '../styles';
import { useTheme } from '../theme';

export function PremiumCard({
  title,
  onSimulate,
}: {
  title: string;
  onSimulate?: () => void;
  onRestore?: () => void;
}) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.exerciseCard,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.eyebrow, { color: palette.accent }]}>FUNZIONALITÀ PRO</Text>
      <Text style={[styles.exerciseTitle, { color: palette.text }]}>{title}</Text>
      {PREMIUM_BENEFITS.map(benefit => (
        <Text
          key={benefit}
          style={[styles.activityDate, { color: palette.muted, marginTop: 8 }]}
        >
          • {benefit}
        </Text>
      ))}
      {onSimulate ? (
        <Pressable
          style={[styles.secondaryButton, { marginTop: 12, borderColor: palette.accent }]}
          onPress={onSimulate}
        >
          <Text style={[styles.secondaryButtonText, { color: palette.accent }]}>
            Attiva funzioni avanzate
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
