import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDuration } from '../logic/sessions';
import { useTheme } from '../theme';
import type { SessionSummary, WeightUnit } from '../types';
import { buildWhatsAppSummary, shareViaWhatsApp } from '../utils/pdfReport';
import { formatVolume, formatWeight } from '../utils/units';

export function SessionSummaryModal({
  summary,
  unit,
  onClose,
  onShareToFeed,
}: {
  summary: SessionSummary | null;
  unit: WeightUnit;
  onClose: () => void;
  onShareToFeed?: (summary: SessionSummary) => void;
}) {
  const { palette } = useTheme();
  if (!summary) return null;

  const waText = buildWhatsAppSummary(
    summary.session.name,
    summary.durationSeconds,
    summary.totalSets,
    summary.totalVolumeKg,
    unit,
    summary.newPRs.map(pr => `${pr.exerciseName} ${formatWeight(pr.weightKg, unit)}`)
  );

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
              Ottimo lavoro! Ecco il riepilogo completo della sessione.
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
                    • {pr.exerciseName}: {formatWeight(pr.weightKg, unit)} × {pr.reps} reps
                  </Text>
                ))}
              </View>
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
                  👥 Pubblica nel Feed Amici
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              style={[localStyles.primaryBtn, { backgroundColor: palette.accent, marginTop: 10 }]}
              onPress={onClose}
            >
              <Text style={{ color: palette.accentText, fontWeight: '900', fontSize: 14 }}>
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
    fontSize: 40,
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
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 18,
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
    marginBottom: 14,
  },
  prBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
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
