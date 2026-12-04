import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Stat } from '../components/Stat';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { resolveTrackingMode } from '../logic/bodyweight';
import { formatDuration, getSessionVolume } from '../logic/sessions';
import { styles } from '../styles';
import { useTheme } from '../theme';
import { buildWhatsAppSummary, shareViaWhatsApp } from '../utils/pdfReport';
import { generateAndShareWorkoutPosterPng } from '../utils/posterGenerator';
import { formatVolume, kgStringToInput, parseNumeric } from '../utils/units';

export function DetailScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const [posterBusy, setPosterBusy] = useState(false);
  const [posterMsg, setPosterMsg] = useState<string | null>(null);

  const {
    preferences,
    allExercises,
    latestUserBodyWeightKg,
    adaptiveMuscleReport,
    setScreen,
    detailBack,
    editSession,
    deleteSession,
    selectedSession,
  } = app;
  const unit = preferences.unit;

  const totalSets = selectedSession
    ? selectedSession.exercises.reduce((n, ex) => n + ex.sets.length, 0)
    : 0;
  const volumeKg = selectedSession
    ? getSessionVolume(selectedSession, latestUserBodyWeightKg, allExercises)
    : 0;
  const restSecs = selectedSession?.restSecondsTotal ?? 0;
  const execSecs = selectedSession
    ? Math.max(0, selectedSession.durationSeconds - restSecs)
    : 0;

  const handleExportPoster = async () => {
    if (!selectedSession || posterBusy) return;
    setPosterBusy(true);
    setPosterMsg(null);
    try {
      const res = await generateAndShareWorkoutPosterPng({
        session: selectedSession,
        palette,
        unit,
        library: allExercises,
        muscleReport: adaptiveMuscleReport,
      });
      setPosterMsg(res.message);
    } finally {
      setPosterBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.container}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen(detailBack)} hitSlop={10}>
            <Text style={[styles.back, { color: palette.accent }]}>
              {detailBack === 'history' ? '← Storico' : '← Dashboard'}
            </Text>
          </Pressable>
          <Text style={[styles.brandPro, { color: palette.accent }]}>DETTAGLIO SESSIONE</Text>
        </View>

        {selectedSession ? (
          <>
            <View style={styles.greeting}>
              <Text style={[styles.eyebrow, { color: palette.accent }]}>
                ALLENAMENTO REGISTRATO
              </Text>
              <Text style={[styles.heading, { color: palette.text }]}>
                {selectedSession.name}
              </Text>
              <Text style={[styles.subtitle, { color: palette.muted }]}>
                {new Date(selectedSession.date).toLocaleString('it-IT')}
                {restSecs > 0
                  ? ` · Esecuzione ${formatDuration(execSecs)} · Recupero ${formatDuration(restSecs)}`
                  : ''}
              </Text>
            </View>

            <View style={styles.grid}>
              <Stat
                label="Esercizi"
                value={String(selectedSession.exercises.length)}
                unit="totali"
              />
              <Stat label="Serie" value={String(totalSets)} unit="totali" />
              <Stat label="Volume" value={formatVolume(volumeKg, unit)} unit="" />
              <Stat
                label="Durata"
                value={formatDuration(selectedSession.durationSeconds)}
                unit="totale"
              />
            </View>

            <Text style={[styles.sectionTitle, { color: palette.text, marginBottom: 10 }]}>
              Esercizi e serie
            </Text>
            {selectedSession.exercises.map((ex, index) => {
              const mode = resolveTrackingMode(ex.name, allExercises);
              return (
                <View
                  key={ex.id}
                  style={[
                    styles.exerciseCard,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.exerciseHeader}>
                    <View style={styles.exerciseTitleRow}>
                      <Text style={[styles.exerciseNumber, { color: palette.accent }]}>
                        {String(index + 1).padStart(2, '0')}
                      </Text>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.exerciseTitle, { color: palette.text }]}>
                          {ex.name}
                        </Text>
                        {ex.notes && ex.notes.trim() ? (
                          <Text style={[styles.activityDate, { color: palette.muted, marginTop: 4 }]}>
                            ✎ {ex.notes.trim()}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </View>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.tableLabel, { color: palette.muted, flex: 0, width: 32 }]}>#</Text>
                    <Text style={[styles.tableLabel, { color: palette.muted }]}>
                      {mode === 'bodyweight_time'
                        ? 'TIPO'
                        : mode === 'bodyweight_reps'
                        ? 'CARICO'
                        : mode === 'bodyweight_weighted'
                        ? `±${unit.toUpperCase()}`
                        : unit.toUpperCase()}
                    </Text>
                    <Text style={[styles.tableLabel, { color: palette.muted }]}>
                      {mode === 'bodyweight_time' ? 'SEC' : 'REPS'}
                    </Text>
                    <Text style={[styles.tableLabel, { color: palette.muted }]}>RPE</Text>
                    <Text style={[styles.tableLabel, { color: palette.muted }]}>NOTE</Text>
                  </View>
                  {ex.sets.map((set, i) => {
                    const weightDisplay =
                      mode === 'bodyweight_time'
                        ? 'Hold'
                        : mode === 'bodyweight_reps'
                        ? 'BW'
                        : mode === 'bodyweight_weighted'
                        ? parseNumeric(set.weight) === 0
                          ? 'BW'
                          : `${parseNumeric(set.weight) > 0 ? '+' : ''}${kgStringToInput(set.weight, unit)}`
                        : set.weight
                        ? kgStringToInput(set.weight, unit)
                        : '—';

                    const repDisplay =
                      mode === 'bodyweight_time'
                        ? `${set.durationSec || set.reps || '—'}s`
                        : set.reps || '—';

                    return (
                      <View key={set.id} style={styles.setRow}>
                        <Text style={[styles.setNumber, { color: palette.accent, width: 32 }]}>
                          #{i + 1}
                        </Text>
                        <Text style={[styles.tableLabel, { color: palette.text }]}>
                          {weightDisplay}
                        </Text>
                        <Text style={[styles.tableLabel, { color: palette.text }]}>
                          {repDisplay}
                        </Text>
                        <Text style={[styles.tableLabel, { color: palette.text }]}>
                          {set.rpe || '—'}
                        </Text>
                        <Text
                          style={[
                            styles.tableLabel,
                            { color: set.toFailure ? '#F59E0B' : palette.muted },
                          ]}
                        >
                          {set.toFailure ? '🔥 Ced.' : set.rest ? `${set.rest}s` : '—'}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              );
            })}

            {/* #3 Poster PNG Story */}
            <Pressable
              style={[
                styles.finishButton,
                { backgroundColor: palette.accent, marginTop: 12 },
                posterBusy && styles.disabledButton,
              ]}
              onPress={() => {
                void handleExportPoster();
              }}
              disabled={posterBusy}
            >
              <Text style={[styles.finishText, { color: palette.accentText }]}>
                {posterBusy
                  ? 'Preparazione...'
                  : Platform.OS === 'web'
                  ? '📸 Genera Poster Story (PNG)'
                  : '📤 Condividi Riepilogo Allenamento'}
              </Text>
            </Pressable>
            {posterMsg ? (
              <Text
                style={{
                  color: palette.accent,
                  fontSize: 12,
                  fontWeight: '700',
                  textAlign: 'center',
                  marginTop: 8,
                }}
              >
                ✓ {posterMsg}
              </Text>
            ) : null}

            {/* #44 WhatsApp */}
            <Pressable
              style={[styles.finishButton, { backgroundColor: '#25D366', marginTop: 12 }]}
              onPress={() => {
                const msg = buildWhatsAppSummary(
                  selectedSession.name,
                  selectedSession.durationSeconds,
                  totalSets,
                  volumeKg,
                  unit
                );
                void shareViaWhatsApp(msg);
              }}
            >
              <Text style={[styles.finishText, { color: '#052E16' }]}>
                📲 Condividi riepilogo su WhatsApp
              </Text>
            </Pressable>

            <Pressable
              style={[styles.secondaryButton, { borderColor: palette.accent, marginTop: 12 }]}
              onPress={() => editSession(selectedSession)}
            >
              <Text style={[styles.secondaryButtonText, { color: palette.accent }]}>
                Modifica allenamento
              </Text>
            </Pressable>
            <Pressable
              style={[styles.secondaryButton, { marginTop: 12, borderColor: '#E58A8A' }]}
              onPress={() => deleteSession(selectedSession.id)}
            >
              <Text style={[styles.secondaryButtonText, { color: '#E58A8A' }]}>
                Elimina allenamento
              </Text>
            </Pressable>
          </>
        ) : (
          <Text style={[styles.empty, { color: palette.muted }]}>Sessione non trovata.</Text>
        )}
      </View>
    </ScrollView>
  );
}
