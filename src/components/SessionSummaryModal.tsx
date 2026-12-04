import React, { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { AdaptiveMuscleReport } from '../logic/adaptiveMuscleMap';
import { formatDuration } from '../logic/sessions';
import { useTheme } from '../theme';
import type { LibraryExercise, SessionSummary, WeightUnit } from '../types';
import { buildWhatsAppSummary, shareViaWhatsApp } from '../utils/pdfReport';
import { generateAndShareWorkoutPosterPng } from '../utils/posterGenerator';
import { formatVolume, formatWeight } from '../utils/units';

export function SessionSummaryModal({
  summary,
  unit,
  library,
  muscleReport,
  onClose,
  onShareToFeed,
}: {
  summary: SessionSummary | null;
  unit: WeightUnit;
  library: LibraryExercise[];
  muscleReport: AdaptiveMuscleReport;
  onClose: () => void;
  onShareToFeed?: (summary: SessionSummary) => void;
}) {
  const { palette } = useTheme();
  const [posterBusy, setPosterBusy] = useState(false);
  const [posterFeedback, setPosterFeedback] = useState<string | null>(null);

  if (!summary) return null;

  const waText = buildWhatsAppSummary(
    summary.session.name,
    summary.durationSeconds,
    summary.totalSets,
    summary.totalVolumeKg,
    unit,
    summary.newPRs.map(pr => `${pr.exerciseName} ${pr.prLabel ?? formatWeight(pr.weightKg, unit)}`)
  );

  const handleGeneratePoster = async () => {
    if (posterBusy) return;
    setPosterBusy(true);
    setPosterFeedback(null);
    try {
      const res = await generateAndShareWorkoutPosterPng({
        session: summary.session,
        palette,
        unit,
        library,
        muscleReport,
        newPRs: summary.newPRs,
      });
      setPosterFeedback(res.message);
    } finally {
      setPosterBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={localStyles.backdrop}>
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.accent },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={localStyles.emoji}>
              {summary.newPRs.length > 0 ? '🏆🔥' : '🎉💪'}
            </Text>
            <Text style={[localStyles.eyebrow, { color: palette.accent }]}>
              ALLENAMENTO COMPLETATO
            </Text>
            <Text style={[localStyles.title, { color: palette.text }]}>
              {summary.session.name}
            </Text>
            <Text style={[localStyles.subtitle, { color: palette.muted }]}>
              {muscleReport.headline}
            </Text>

            <View style={localStyles.statsGrid}>
              <View style={[localStyles.statBox, { backgroundColor: palette.light, borderColor: palette.border }]}>
                <Text style={[localStyles.statLabel, { color: palette.muted }]}>DURATA TOTALE</Text>
                <Text style={[localStyles.statVal, { color: palette.text }]}>
                  {formatDuration(summary.durationSeconds)}
                </Text>
              </View>
              <View style={[localStyles.statBox, { backgroundColor: palette.light, borderColor: palette.border }]}>
                <Text style={[localStyles.statLabel, { color: palette.muted }]}>VOLUME TOTALE</Text>
                <Text style={[localStyles.statVal, { color: palette.accent }]}>
                  {formatVolume(summary.totalVolumeKg, unit)}
                </Text>
              </View>
              <View style={[localStyles.statBox, { backgroundColor: palette.light, borderColor: palette.border }]}>
                <Text style={[localStyles.statLabel, { color: palette.muted }]}>ESECUZIONE</Text>
                <Text style={[localStyles.statVal, { color: palette.text }]}>
                  {formatDuration(summary.executionSeconds)}
                </Text>
              </View>
              <View style={[localStyles.statBox, { backgroundColor: palette.light, borderColor: palette.border }]}>
                <Text style={[localStyles.statLabel, { color: palette.muted }]}>RECUPERO</Text>
                <Text style={[localStyles.statVal, { color: palette.text }]}>
                  {formatDuration(summary.restSeconds)}
                </Text>
              </View>
            </View>

            <View style={[localStyles.rowPill, { backgroundColor: palette.light, borderColor: palette.border }]}>
              <Text style={{ color: palette.muted, fontSize: 13 }}>Serie completate</Text>
              <Text style={{ color: palette.text, fontWeight: '800', fontSize: 14 }}>
                {summary.completedSets} / {summary.totalSets} serie
              </Text>
            </View>

            {(summary.bodyweightRepsTotal ?? 0) > 0 || (summary.isometricSecondsTotal ?? 0) > 0 ? (
              <View style={[localStyles.rowPill, { backgroundColor: palette.light, borderColor: palette.border }]}>
                <Text style={{ color: palette.muted, fontSize: 13 }}>Lavoro a corpo libero</Text>
                <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 13 }}>
                  {[
                    summary.bodyweightRepsTotal ? `${summary.bodyweightRepsTotal} reps` : null,
                    summary.isometricSecondsTotal ? `${summary.isometricSecondsTotal}s hold` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            ) : null}

            {summary.newPRs.length > 0 ? (
              <View
                style={[
                  localStyles.prBox,
                  {
                    backgroundColor: `${palette.accent}18`,
                    borderColor: palette.accent,
                  },
                ]}
              >
                <Text style={[localStyles.prTitle, { color: palette.accent }]}>
                  🏆 {summary.newPRs.length}{' '}
                  {summary.newPRs.length === 1 ? 'Nuovo Record Personale!' : 'Nuovi Record Personali!'}
                </Text>
                {summary.newPRs.map(pr => (
                  <Text key={pr.exerciseName} style={[localStyles.prLine, { color: palette.text }]}>
                    • {pr.exerciseName}: {pr.prLabel ?? `${formatWeight(pr.weightKg, unit)} × ${pr.reps}`}
                  </Text>
                ))}
              </View>
            ) : null}

            {/* #3 Poster Post-Allenamento PNG 1080x1920 stile Strava / Instagram */}
            <Pressable
              style={[
                localStyles.primaryBtn,
                { backgroundColor: palette.accent, marginBottom: 10 },
                posterBusy && { opacity: 0.6 },
              ]}
              onPress={() => {
                void handleGeneratePoster();
              }}
              disabled={posterBusy}
            >
              <Text style={{ color: palette.accentText, fontWeight: '900', fontSize: 14 }}>
                {posterBusy
                  ? 'Preparazione condivisione...'
                  : Platform.OS === 'web'
                  ? '📸 Genera Poster Story (PNG)'
                  : '📤 Condividi Riepilogo Allenamento'}
              </Text>
            </Pressable>

            {posterFeedback ? (
              <Text
                style={{
                  color: palette.accent,
                  fontSize: 12,
                  fontWeight: '700',
                  textAlign: 'center',
                  marginBottom: 10,
                }}
              >
                ✓ {posterFeedback}
              </Text>
            ) : null}

            <Pressable
              style={[localStyles.primaryBtn, { backgroundColor: '#25D366' }]}
              onPress={() => {
                void shareViaWhatsApp(waText);
              }}
            >
              <Text style={{ color: '#052E16', fontWeight: '900', fontSize: 14 }}>
                📲 Condividi su WhatsApp
              </Text>
            </Pressable>

            {onShareToFeed ? (
              <Pressable
                style={[localStyles.secondaryBtn, { borderColor: palette.accent }]}
                onPress={() => onShareToFeed(summary)}
              >
                <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 13 }}>
                  🏆 Salva in Bacheca Highlights
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              style={[localStyles.secondaryBtn, { borderColor: palette.border, marginTop: 10 }]}
              onPress={onClose}
            >
              <Text style={{ color: palette.text, fontWeight: '800', fontSize: 13 }}>
                Torna alla Dashboard
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const localStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 20,
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    alignSelf: 'center',
  },
  emoji: {
    fontSize: 38,
    textAlign: 'center',
    marginBottom: 8,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
    textAlign: 'center',
  },
  title: {
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 6,
  },
  subtitle: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  statBox: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 120,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statVal: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  rowPill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  prBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  prTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
  },
  prLine: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
});
