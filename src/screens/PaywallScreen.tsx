import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';

const INCLUDED_FEATURES = [
  'Schede di allenamento illimitate e Quick Start intelligente',
  'Roadmap Obiettivi con previsione ETA e step progressivi',
  'Muscle Map adattiva a obiettivo e frequenza settimanale',
  'Modalità "Ho solo X minuti" e Vista Trainer ad alta leggibilità',
  'Esercizi a corpo libero (reps, zavorra ±kg e isometrici)',
  'Grafici progressi, Calendario annuale, Medaglie e Wrapped',
  'Generatore guidato di programmi e calcolatori 1RM / HIIT',
  'Backup JSON completo, export Report PDF e sincronizzazione Cloud',
];

export function PaywallScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const { setScreen } = app;

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>EDIZIONE COMPLETA</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>WORKOUT TRACKER PRO</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>
            Tutte le funzioni incluse.
          </Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Nessun costo nascosto, nessuna pubblicità e nessun tracciamento.
          </Text>
        </View>

        <View
          style={[
            localStyles.statusCard,
            { backgroundColor: `${palette.accent}16`, borderColor: palette.accent },
          ]}
        >
          <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>
            STATO ACCESSO
          </Text>
          <Text style={{ color: palette.text, fontSize: 18, fontWeight: '800', marginTop: 4 }}>
            Tutte le funzioni sbloccate gratuitamente ✓
          </Text>
          <Text style={{ color: palette.muted, fontSize: 12, marginTop: 4, lineHeight: 18 }}>
            Puoi usare l’intera applicazione offline e online senza carta di credito né abbonamenti richiesti.
          </Text>
        </View>

        <View
          style={[
            localStyles.listCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[appStyles.label, { color: palette.muted }]}>INCLUSO NELL’APP</Text>
          {INCLUDED_FEATURES.map(item => (
            <View
              key={item}
              style={[localStyles.featureRow, { borderTopColor: palette.border }]}
            >
              <Text style={{ color: palette.accent, fontWeight: '900', fontSize: 14 }}>✓</Text>
              <Text style={{ color: palette.text, fontSize: 13, flex: 1, lineHeight: 19 }}>
                {item}
              </Text>
            </View>
          ))}
        </View>

        <Pressable
          style={[appStyles.finishButton, { backgroundColor: palette.accent }]}
          onPress={() => setScreen('home')}
        >
          <Text style={[appStyles.finishText, { color: palette.accentText }]}>
            Torna alla Dashboard
          </Text>
        </Pressable>

        <Pressable
          style={{ marginTop: 18, alignItems: 'center', paddingVertical: 8 }}
          onPress={() => {
            void Linking.openURL('https://lucaberardelli.github.io/workout-tracker-pro-legal/privacy');
          }}
        >
          <Text style={{ color: palette.muted, fontSize: 12, textDecorationLine: 'underline' }}>
            Informativa sulla privacy
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  statusCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: 1,
  },
});
