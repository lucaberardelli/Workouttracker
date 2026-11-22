import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { PREMIUM_BENEFITS } from '../premium/premium';
import { styles } from '../styles';

export function PremiumCard({
  title, onSimulate
}: {
  title: string;
  onSimulate?: () => void;
}) {
  return (
    <View style={styles.exerciseCard}>
      <Text style={styles.eyebrow}>PREMIUM</Text>
      <Text style={styles.exerciseTitle}>{title}</Text>
      {PREMIUM_BENEFITS.map(benefit => (
        <Text key={benefit} style={[styles.activityDate, { marginTop: 8 }]}>• {benefit}</Text>
      ))}
      <Text style={[styles.activityDate, { marginTop: 12 }]}>
        Gli abbonamenti non sono ancora attivi: questa funzione sarà disponibile a breve.
      </Text>
      {onSimulate ? (
        <Pressable style={[styles.secondaryButton, { marginTop: 12 }]} onPress={onSimulate}>
          <Text style={styles.secondaryButtonText}>Sviluppo · simula Premium</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
