import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { LANGUAGE_LABELS } from '../i18n';
import { styles as appStyles } from '../styles';
import { THEME_META, useTheme } from '../theme';
import type {
  AppearanceMode,
  FontScale,
  LanguageCode,
  SoundPreset,
  ThemeId,
} from '../types';
import { Alert } from '../utils/alert';
import {
  playTonePattern,
  primeTimerAudio,
  requestNotificationPermission,
  triggerHaptic,
} from '../utils/sound';

const THEME_IDS: ThemeId[] = ['emerald', 'cobalt', 'amber', 'crimson', 'monolith'];
const LANGUAGES: LanguageCode[] = ['it', 'en', 'es', 'fr', 'de', 'pt'];
const SOUND_PRESETS: Array<{ id: SoundPreset; label: string }> = [
  { id: 'beep', label: 'Beep Pro' },
  { id: 'gong', label: 'Gong' },
  { id: 'digital', label: 'Digitale' },
  { id: 'vibration', label: 'Solo vibrazione' },
];

export function SettingsScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const { preferences, updatePreferences, setScreen, setShowOnboarding } = app;

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    updatePreferences({ liveNotificationsEnabled: !preferences.liveNotificationsEnabled });
    if (!preferences.liveNotificationsEnabled && granted) {
      Alert.alert(
        'Notifiche attive',
        'Riceverai un avviso anche se cambi scheda o schermo durante il recupero.'
      );
    }
  };

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>IMPOSTAZIONI</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>PERSONALIZZAZIONE</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>⚙️ Impostazioni</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Temi, unità, lingua, suoni timer, accessibilità e coaching intelligente.
          </Text>
        </View>

        {/* #46 Temi di colore multipli */}
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[appStyles.label, { color: palette.muted }]}>TEMA COLORE (#46)</Text>
          <View style={localStyles.themeGrid}>
            {THEME_IDS.map(id => {
              const meta = THEME_META[id];
              const active = preferences.themeId === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    updatePreferences({ themeId: id });
                    triggerHaptic('select', preferences.hapticsEnabled);
                  }}
                  style={[
                    localStyles.themePill,
                    {
                      backgroundColor: palette.light,
                      borderColor: active ? meta.accent : palette.border,
                    },
                  ]}
                >
                  <View style={[localStyles.swatch, { backgroundColor: meta.accent }]} />
                  <Text style={{ color: palette.text, fontSize: 12, fontWeight: active ? '800' : '600' }}>
                    {meta.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* #52 Modalità scura/chiara/sistema */}
          <Text style={[appStyles.label, { color: palette.muted, marginTop: 14 }]}>
            ASPETTO (#52)
          </Text>
          <View style={appStyles.quickExercises}>
            {(
              [
                { id: 'dark', label: 'Scuro OLED' },
                { id: 'light', label: 'Chiaro' },
                { id: 'system', label: 'Automatico (Sistema)' },
              ] as Array<{ id: AppearanceMode; label: string }>
            ).map(m => (
              <Chip
                key={m.id}
                label={m.label}
                active={preferences.appearance === m.id}
                onPress={() => updatePreferences({ appearance: m.id })}
              />
            ))}
          </View>

          {/* #53 Font dinamici */}
          <Text style={[appStyles.label, { color: palette.muted, marginTop: 6 }]}>
            DIMENSIONE CARATTERI & ACCESSIBILITÀ (#53)
          </Text>
          <View style={appStyles.quickExercises}>
            {(
              [
                { id: 'normal', label: 'Normale' },
                { id: 'large', label: 'Grande' },
                { id: 'xlarge', label: 'Extra Grande' },
              ] as Array<{ id: FontScale; label: string }>
            ).map(s => (
              <Chip
                key={s.id}
                label={s.label}
                active={preferences.fontScale === s.id}
                onPress={() => updatePreferences({ fontScale: s.id })}
              />
            ))}
          </View>
        </View>

        {/* #57 Unità di misura & #49 Lingue multiple */}
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[appStyles.label, { color: palette.muted }]}>UNITÀ DI MISURA (#57)</Text>
          <View style={appStyles.quickExercises}>
            <Chip
              label="Chilogrammi (kg)"
              active={preferences.unit === 'kg'}
              onPress={() => updatePreferences({ unit: 'kg' })}
            />
            <Chip
              label="Libbre (lbs)"
              active={preferences.unit === 'lbs'}
              onPress={() => updatePreferences({ unit: 'lbs' })}
            />
          </View>

          <Text style={[appStyles.label, { color: palette.muted, marginTop: 6 }]}>
            LINGUA APPLICAZIONE (#49)
          </Text>
          <View style={appStyles.quickExercises}>
            {LANGUAGES.map(lang => (
              <Chip
                key={lang}
                label={LANGUAGE_LABELS[lang]}
                active={preferences.language === lang}
                onPress={() => updatePreferences({ language: lang })}
              />
            ))}
          </View>
        </View>

        {/* #47 Suoni personalizzati, #48 Haptics, #51 Live/Notifiche, #96 RPE Target */}
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[appStyles.label, { color: palette.muted }]}>
            SUONO TIMER RECUPERO (#47)
          </Text>
          <View style={appStyles.quickExercises}>
            {SOUND_PRESETS.map(p => (
              <Chip
                key={p.id}
                label={p.label}
                active={preferences.soundPreset === p.id}
                onPress={() => {
                  updatePreferences({ soundPreset: p.id });
                  primeTimerAudio();
                  playTonePattern(p.id);
                  triggerHaptic('timerDone', preferences.hapticsEnabled);
                }}
              />
            ))}
          </View>

          <Text style={[appStyles.label, { color: palette.muted, marginTop: 6 }]}>
            RPE TARGET PER AUTO-INCREMENTO (#96)
          </Text>
          <View style={appStyles.quickExercises}>
            {[7, 7.5, 8, 8.5, 9].map(rpe => (
              <Chip
                key={rpe}
                label={`RPE ${rpe}`}
                active={preferences.targetRpe === rpe}
                onPress={() => updatePreferences({ targetRpe: rpe })}
              />
            ))}
          </View>

          <Text style={[appStyles.label, { color: palette.muted, marginTop: 6 }]}>
            OBIETTIVO ALLENAMENTI SETTIMANALI (#50)
          </Text>
          <View style={appStyles.quickExercises}>
            {[2, 3, 4, 5, 6].map(d => (
              <Chip
                key={d}
                label={`${d}/sett`}
                active={preferences.weeklyGoalDays === d}
                onPress={() => updatePreferences({ weeklyGoalDays: d })}
              />
            ))}
          </View>

          <Pressable
            style={[localStyles.toggleRow, { borderTopColor: palette.border }]}
            onPress={() => {
              const next = !preferences.hapticsEnabled;
              updatePreferences({ hapticsEnabled: next });
              if (next) triggerHaptic('setComplete', true);
            }}
          >
            <Text style={{ color: palette.text, fontSize: 13, flex: 1 }}>
              Feedback aptico avanzato (#48)
            </Text>
            <Text style={{ color: preferences.hapticsEnabled ? palette.accent : palette.muted, fontWeight: '800', fontSize: 12 }}>
              {preferences.hapticsEnabled ? 'ATTIVO ✓' : 'OFF'}
            </Text>
          </Pressable>

          <Pressable
            style={[localStyles.toggleRow, { borderTopColor: palette.border }]}
            onPress={() => {
              void enableNotifications();
            }}
          >
            <Text style={{ color: palette.text, fontSize: 13, flex: 1 }}>
              Notifiche timer background / Live Status (#51)
            </Text>
            <Text
              style={{
                color: preferences.liveNotificationsEnabled ? palette.accent : palette.muted,
                fontWeight: '800',
                fontSize: 12,
              }}
            >
              {preferences.liveNotificationsEnabled ? 'ATTIVO ✓' : 'OFF'}
            </Text>
          </Pressable>
        </View>

        {/* Azioni rapide: Obiettivi (#4), Onboarding (#54), Piano Pro (#72), Chi siamo (#100) */}
        <Pressable
          style={[appStyles.secondaryButton, { borderColor: palette.accent }]}
          onPress={() => app.setShowGoalOnboarding(true)}
        >
          <Text style={[appStyles.secondaryButtonText, { color: palette.accent }]}>
            🧭 Modifica Obiettivi, Frequenza & Muscle Map Adattiva
          </Text>
        </Pressable>

        <Pressable
          style={[appStyles.secondaryButton, { marginTop: 10, borderColor: palette.border }]}
          onPress={() => setShowOnboarding(true)}
        >
          <Text style={[appStyles.secondaryButtonText, { color: palette.text }]}>
            🎓 Rivedi Tutorial Interattivo (Onboarding)
          </Text>
        </Pressable>

        <Pressable
          style={[appStyles.secondaryButton, { marginTop: 10, borderColor: palette.border }]}
          onPress={() => setScreen('paywall')}
        >
          <Text style={[appStyles.secondaryButtonText, { color: palette.text }]}>
            💎 Piano Pro, Free Trial & Abbonamento
          </Text>
        </Pressable>

        <Pressable
          style={[appStyles.secondaryButton, { marginTop: 10, borderColor: palette.border }]}
          onPress={() => setScreen('about')}
        >
          <Text style={[appStyles.secondaryButtonText, { color: palette.text }]}>
            💬 Feedback, Bug Report & Chi Siamo
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    marginBottom: 14,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    marginTop: 4,
    gap: 10,
  },
});
