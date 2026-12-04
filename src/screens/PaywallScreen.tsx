import React, { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import { Alert } from '../utils/alert';

const COMPARISON = [
  { feature: 'Schede, serie, timer e storico base', free: 'Incluso', pro: 'Incluso' },
  { feature: 'Schede di allenamento', free: 'Fino a 3', pro: 'Illimitate' },
  { feature: 'Grafici progressi & Heatmap annuale', free: 'Base', pro: 'Completi' },
  { feature: 'Report PDF condivisibile col PT', free: '—', pro: 'Illimitati' },
  { feature: 'Auto-incremento & Suggerimento RPE', free: '—', pro: 'Incluso' },
  { feature: 'Generatore Schede IA', free: '—', pro: 'Incluso' },
  { feature: 'Backup & Sync Cloud Supabase', free: 'Solo locale', pro: 'Multi-dispositivo' },
];

export function PaywallScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const [billingCycle, setBillingCycle] = useState<'yearly' | 'monthly'>('yearly');
  const { isPremium, trialRemainingDays, startFreeTrial, setScreen } = app;

  const openSubscriptionManagement = () => {
    const url =
      Platform.OS === 'ios'
        ? 'https://apps.apple.com/account/subscriptions'
        : Platform.OS === 'android'
        ? 'https://play.google.com/store/account/subscriptions'
        : 'https://apps.apple.com/account/subscriptions';
    void Linking.openURL(url).catch(() => {
      Alert.alert(
        'Gestione abbonamento',
        'Puoi gestire o annullare l’abbonamento in qualsiasi momento dalle impostazioni del tuo App Store / Google Play senza costi nascosti.'
      );
    });
  };

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>PIANO PRO</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>WORKOUT TRACKER PRO</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>
            Allena ogni dettaglio.
          </Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Piano trasparente, prova gratuita senza vincoli e cancellazione in 1 tap.
          </Text>
        </View>

        {/* Stato abbonamento / fatturazione (#77) */}
        <View
          style={[
            localStyles.statusCard,
            { backgroundColor: `${palette.accent}16`, borderColor: palette.accent },
          ]}
        >
          <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>
            STATO ATTUALE
          </Text>
          <Text style={{ color: palette.text, fontSize: 18, fontWeight: '800', marginTop: 4 }}>
            {trialRemainingDays > 0
              ? `Prova Gratuita Pro (${trialRemainingDays} giorni rimasti)`
              : isPremium
              ? 'Workout Tracker Pro Attivo (Accesso Beta)'
              : 'Piano Free Attivo'}
          </Text>
          <Text style={{ color: palette.muted, fontSize: 12, marginTop: 4 }}>
            Fatturazione automatica gestita tramite Store con ricevuta email. Puoi disdire in ogni momento.
          </Text>
        </View>

        {/* Selettore piano (#72) */}
        <View style={localStyles.planToggleRow}>
          <Pressable
            onPress={() => setBillingCycle('yearly')}
            style={[
              localStyles.planBox,
              {
                backgroundColor: palette.surface,
                borderColor: billingCycle === 'yearly' ? palette.accent : palette.border,
              },
            ]}
          >
            <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '900' }}>
              RISPARMIA 40%
            </Text>
            <Text style={{ color: palette.text, fontSize: 18, fontWeight: '900', marginTop: 4 }}>
              € 29,99 / anno
            </Text>
            <Text style={{ color: palette.muted, fontSize: 11, marginTop: 2 }}>
              € 2,50 al mese
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setBillingCycle('monthly')}
            style={[
              localStyles.planBox,
              {
                backgroundColor: palette.surface,
                borderColor: billingCycle === 'monthly' ? palette.accent : palette.border,
              },
            ]}
          >
            <Text style={{ color: palette.muted, fontSize: 10, fontWeight: '800' }}>
              FLESSIBILE
            </Text>
            <Text style={{ color: palette.text, fontSize: 18, fontWeight: '900', marginTop: 4 }}>
              € 4,99 / mese
            </Text>
            <Text style={{ color: palette.muted, fontSize: 11, marginTop: 2 }}>
              Disdici quando vuoi
            </Text>
          </Pressable>
        </View>

        {/* Tabella comparativa Free vs Pro (#66, #73) */}
        <View
          style={[
            localStyles.tableCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={[localStyles.tableRow, { borderBottomColor: palette.border }]}>
            <Text style={[localStyles.colFeat, { color: palette.muted, fontWeight: '800', fontSize: 10 }]}>
              FUNZIONE
            </Text>
            <Text style={[localStyles.colPlan, { color: palette.muted, fontWeight: '800', fontSize: 10 }]}>
              FREE
            </Text>
            <Text style={[localStyles.colPlan, { color: palette.accent, fontWeight: '900', fontSize: 10 }]}>
              PRO
            </Text>
          </View>
          {COMPARISON.map(row => (
            <View
              key={row.feature}
              style={[localStyles.tableRow, { borderBottomColor: palette.border }]}
            >
              <Text style={[localStyles.colFeat, { color: palette.text, fontSize: 12 }]}>
                {row.feature}
              </Text>
              <Text style={[localStyles.colPlan, { color: palette.muted, fontSize: 11 }]}>
                {row.free}
              </Text>
              <Text style={[localStyles.colPlan, { color: palette.accent, fontWeight: '800', fontSize: 11 }]}>
                {row.pro}
              </Text>
            </View>
          ))}
        </View>

        {/* Prova gratuita 7 / 14 giorni (#68) */}
        <Pressable
          style={[appStyles.finishButton, { backgroundColor: palette.accent }]}
          onPress={() => startFreeTrial(14)}
        >
          <Text style={[appStyles.finishText, { color: palette.accentText }]}>
            🚀 Attiva Prova Gratuita 14 Giorni ({billingCycle === 'yearly' ? 'Annuale' : 'Mensile'})
          </Text>
        </Pressable>

        <Pressable
          style={[appStyles.secondaryButton, { marginTop: 12, borderColor: palette.border }]}
          onPress={() => startFreeTrial(7)}
        >
          <Text style={[appStyles.secondaryButtonText, { color: palette.text }]}>
            Prova rapida 7 giorni senza carta
          </Text>
        </Pressable>

        {/* Cancellazione senza attriti (#78) */}
        <Pressable
          style={{ marginTop: 18, alignItems: 'center', paddingVertical: 10 }}
          onPress={openSubscriptionManagement}
        >
          <Text style={{ color: palette.muted, fontSize: 12, textDecorationLine: 'underline' }}>
            Gestisci o annulla abbonamento nelle impostazioni dello Store →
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
  planToggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  planBox: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
  },
  tableCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 6,
  },
  colFeat: {
    flex: 1.8,
    minWidth: 0,
  },
  colPlan: {
    flex: 0.8,
    minWidth: 0,
    textAlign: 'center',
  },
});
