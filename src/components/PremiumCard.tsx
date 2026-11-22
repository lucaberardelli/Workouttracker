import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { PREMIUM_BENEFITS } from '../premium/premium';
import { styles } from '../styles';

export function PremiumCard({
  title,
  onSimulate,
  onRestore,
}: {
  title: string;
  onSimulate?: () => void;
  onRestore?: () => void;
}) {
  return (
    <View style={styles.exerciseCard}>
      <Text style={styles.eyebrow}>PREMIUM</Text>
      <Text style={styles.exerciseTitle}>{title}</Text>
      {PREMIUM_BENEFITS.map(benefit => (
        <Text key={benefit} style={[styles.activityDate, { marginTop: 8 }]}>• {benefit}</Text>
      ))}
      <Text style={[styles.activityDate, { marginTop: 12 }]}>
        Gli abbonamenti saranno attivati al lancio sugli store.
      </Text>
      {onRestore ? (
        <Pressable style={[styles.secondaryButton, { marginTop: 12 }]} onPress={onRestore}>
          <Text style={styles.secondaryButtonText}>Ripristina acquisti</Text>
        </Pressable>
      ) : null}
      {onSimulate ? (
        <Pressable style={[styles.secondaryButton, { marginTop: 10 }]} onPress={onSimulate}>
          <Text style={styles.secondaryButtonText}>Sviluppo · simula Premium</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
