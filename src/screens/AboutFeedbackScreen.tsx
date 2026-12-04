import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { supabase } from '../cloud/supabase';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { loadFeedbackReports, saveFeedbackReport } from '../storage/social';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import type { FeedbackReport } from '../types';

export function AboutFeedbackScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const [category, setCategory] = useState<'bug' | 'feature' | 'other'>('bug');
  const [message, setMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<FeedbackReport[]>([]);

  useEffect(() => {
    void loadFeedbackReports().then(setHistory);
  }, []);

  const handleSubmit = async () => {
    const clean = message.trim();
    if (!clean || sending) return;
    setSending(true);
    setStatusMsg(null);
    const { width, height } = Dimensions.get('window');
    const report: FeedbackReport = {
      id: `fb-${Date.now()}`,
      category,
      message: clean,
      createdAt: new Date().toISOString(),
      meta: {
        appVersion: '2.0.0',
        platform: Platform.OS,
        viewport: `${Math.round(width)}x${Math.round(height)}`,
        theme: app.preferences.themeId,
        language: app.preferences.language,
        unit: app.preferences.unit,
      },
    };

    try {
      const next = await saveFeedbackReport(report);
      setHistory(next);
      if (supabase) {
        try {
          await (supabase.from('app_feedback') as unknown as {
            insert: (row: unknown) => Promise<unknown>;
          }).insert({
            id: report.id,
            user_id: app.cloud.user?.id ?? null,
            category: report.category,
            message: report.message,
            meta: report.meta,
          });
        } catch {
          // Rimane salvato localmente se la tabella cloud non è ancora creata
        }
      }
      setMessage('');
      setStatusMsg('Grazie! La tua segnalazione è stata registrata correttamente.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={appStyles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>CHI SIAMO & FEEDBACK</Text>
        </View>

        {/* #100 Pagina Chi siamo / La nostra filosofia */}
        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>LA NOSTRA FILOSOFIA</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>Workout Tracker Pro.</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Nata in sala pesi per chi vuole velocità, chiarezza e progressione misurabile.
          </Text>
        </View>

        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[localStyles.cardTitle, { color: palette.text }]}>
            🎯 La nostra missione
          </Text>
          <Text style={[localStyles.body, { color: palette.muted }]}>
            Crediamo che un diario di allenamento non debba mai rallentarti tra una serie e l’altra.
            Workout Tracker Pro è progettata con architettura Offline-First, zero attriti e dati sempre
            di tua proprietà: registri in 2 tap, analizzi i tuoi PR, visualizzi il volume muscolare
            e costruisci progressi reali settimana dopo settimana.
          </Text>

          <View style={[localStyles.pillarRow, { borderTopColor: palette.border }]}>
            <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 12 }}>
              ⚡ Velocità · 📊 Dati reali · 🔒 Privacy & Offline-First
            </Text>
          </View>
          <Text style={{ color: palette.muted, fontSize: 12, marginTop: 8 }}>
            Supporto & contatti: support@workouttrackerpro.app
          </Text>
        </View>

        {/* #99 Feedback e Bug Report integrato */}
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[localStyles.cardTitle, { color: palette.text }]}>
            🐞 Feedback & Bug Report
          </Text>
          <Text style={[localStyles.body, { color: palette.muted, marginBottom: 12 }]}>
            Segnala un problema tecnico o proponi una nuova funzione. Alleghiamo automaticamente
            solo metadati tecnici non sensibili (piattaforma, risoluzione, tema).
          </Text>

          <View style={appStyles.quickExercises}>
            <Chip label="Bug / Problema" active={category === 'bug'} onPress={() => setCategory('bug')} />
            <Chip label="Nuova funzione" active={category === 'feature'} onPress={() => setCategory('feature')} />
            <Chip label="Altro" active={category === 'other'} onPress={() => setCategory('other')} />
          </View>

          <TextInput
            style={[
              appStyles.input,
              {
                backgroundColor: palette.light,
                borderColor: palette.border,
                color: palette.text,
                minHeight: 100,
                textAlignVertical: 'top',
              },
            ]}
            value={message}
            onChangeText={setMessage}
            placeholder="Descrivi cosa è successo o cosa vorresti migliorare..."
            placeholderTextColor={palette.muted}
            multiline
          />

          <Pressable
            style={[
              appStyles.finishButton,
              { marginTop: 0, backgroundColor: palette.accent },
              sending && appStyles.disabledButton,
            ]}
            onPress={() => {
              void handleSubmit();
            }}
            disabled={sending}
          >
            <Text style={[appStyles.finishText, { color: palette.accentText }]}>
              {sending ? 'Invio in corso...' : 'Invia segnalazione'}
            </Text>
          </Pressable>

          {statusMsg ? (
            <Text style={{ color: palette.accent, fontSize: 12, fontWeight: '700', marginTop: 10 }}>
              ✓ {statusMsg}
            </Text>
          ) : null}
        </View>

        {history.length > 0 ? (
          <View
            style={[
              localStyles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[appStyles.label, { color: palette.muted }]}>
              SEGNALAZIONI INVIATE ({history.length})
            </Text>
            {history.slice(0, 5).map(item => (
              <View
                key={item.id}
                style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: palette.border }}
              >
                <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '800' }}>
                  {item.category.toUpperCase()} · {new Date(item.createdAt).toLocaleDateString('it-IT')}
                </Text>
                <Text style={{ color: palette.text, fontSize: 13, marginTop: 3 }}>
                  {item.message}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
  },
  pillarRow: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
});
