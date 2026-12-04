import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { calculatePlates, estimateDetailed1RM, toNumber } from '../logic/sessions';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import { playTonePattern, primeTimerAudio, triggerHaptic } from '../utils/sound';

export function ToolsScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const unit = app.preferences.unit;
  const [tab, setTab] = useState<'calc' | 'hiit'>('calc');

  // Calcolatori (#83)
  const [weightInput, setWeightInput] = useState('100');
  const [repsInput, setRepsInput] = useState('5');

  const w = toNumber(weightInput);
  const r = Math.floor(toNumber(repsInput));
  const plates = calculatePlates(w, unit === 'lbs' ? 45 : 20);
  const oneRm = estimateDetailed1RM(w, r);

  // Timer HIIT / Tabata (#84)
  const [workSecInput, setWorkSecInput] = useState('20');
  const [restSecInput, setRestSecInput] = useState('10');
  const [roundsInput, setRoundsInput] = useState('8');
  const [cyclesInput, setCyclesInput] = useState('1');

  const [hiitRunning, setHiitRunning] = useState(false);
  const [hiitPhase, setHiitPhase] = useState<'idle' | 'work' | 'rest' | 'done'>('idle');
  const [hiitSeconds, setHiitSeconds] = useState(20);
  const [hiitRound, setHiitRound] = useState(1);
  const [hiitCycle, setHiitCycle] = useState(1);

  const workSec = Math.max(5, parseInt(workSecInput, 10) || 20);
  const restSec = Math.max(5, parseInt(restSecInput, 10) || 10);
  const totalRounds = Math.max(1, parseInt(roundsInput, 10) || 8);
  const totalCycles = Math.max(1, parseInt(cyclesInput, 10) || 1);

  useEffect(() => {
    if (!hiitRunning || hiitPhase === 'idle' || hiitPhase === 'done') return;
    const timer = setInterval(() => {
      setHiitSeconds(prev => {
        if (prev > 1) return prev - 1;
        // Transizione fase
        playTonePattern(app.preferences.soundPreset);
        triggerHaptic('timerDone', app.preferences.hapticsEnabled);

        if (hiitPhase === 'work') {
          if (hiitRound >= totalRounds && hiitCycle >= totalCycles) {
            setHiitPhase('done');
            setHiitRunning(false);
            return 0;
          }
          setHiitPhase('rest');
          return restSec;
        } else {
          // Fine recupero -> prossimo round o ciclo
          if (hiitRound < totalRounds) {
            setHiitRound(rd => rd + 1);
          } else {
            setHiitRound(1);
            setHiitCycle(cy => cy + 1);
          }
          setHiitPhase('work');
          return workSec;
        }
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [
    hiitRunning,
    hiitPhase,
    hiitRound,
    hiitCycle,
    totalRounds,
    totalCycles,
    workSec,
    restSec,
    app.preferences.soundPreset,
    app.preferences.hapticsEnabled,
  ]);

  const startHiit = () => {
    primeTimerAudio();
    if (hiitPhase === 'idle' || hiitPhase === 'done') {
      setHiitRound(1);
      setHiitCycle(1);
      setHiitPhase('work');
      setHiitSeconds(workSec);
    }
    setHiitRunning(true);
  };

  const resetHiit = () => {
    setHiitRunning(false);
    setHiitPhase('idle');
    setHiitRound(1);
    setHiitCycle(1);
    setHiitSeconds(workSec);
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
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>UTILITY & HIIT</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>STRUMENTI EXTRA</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>Utility, 1RM & HIIT</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Calcolatore massimali (#83), piastre e cronometro Tabata/HIIT (#84).
          </Text>
        </View>

        <View style={appStyles.quickExercises}>
          <Chip label="📊 1RM & Piastre" active={tab === 'calc'} onPress={() => setTab('calc')} />
          <Chip label="⏱ Timer HIIT / Tabata" active={tab === 'hiit'} onPress={() => setTab('hiit')} />
        </View>

        {tab === 'calc' ? (
          <>
            {/* Calcolatore Piastre */}
            <View
              style={[
                localStyles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[localStyles.cardTitle, { color: palette.text }]}>
                🏋️‍♂️ Calcolatore Piastre (per lato · bilanciere {unit === 'lbs' ? '45 lbs' : '20 kg'})
              </Text>
              <Text style={[localStyles.label, { color: palette.muted }]}>
                Peso Totale Bilanciere ({unit})
              </Text>
              <TextInput
                style={[
                  localStyles.input,
                  {
                    backgroundColor: palette.light,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                keyboardType="decimal-pad"
                value={weightInput}
                onChangeText={setWeightInput}
                placeholder="Es. 100"
                placeholderTextColor={palette.muted}
              />
              <View style={[localStyles.resultBox, { backgroundColor: palette.light }]}>
                <Text style={{ fontSize: 12, color: palette.muted }}>Dischi necessari:</Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: palette.accent, marginTop: 4 }}>
                  {plates}
                </Text>
              </View>
            </View>

            {/* Stima 1RM Multipla (#83) */}
            <View
              style={[
                localStyles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[localStyles.cardTitle, { color: palette.text }]}>
                📊 Stima Massimale Teorico (1RM)
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[localStyles.label, { color: palette.muted }]}>Peso ({unit})</Text>
                  <TextInput
                    style={[
                      localStyles.input,
                      {
                        backgroundColor: palette.light,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    keyboardType="decimal-pad"
                    value={weightInput}
                    onChangeText={setWeightInput}
                    placeholder="Es. 100"
                    placeholderTextColor={palette.muted}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[localStyles.label, { color: palette.muted }]}>Ripetizioni</Text>
                  <TextInput
                    style={[
                      localStyles.input,
                      {
                        backgroundColor: palette.light,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    keyboardType="number-pad"
                    value={repsInput}
                    onChangeText={setRepsInput}
                    placeholder="Es. 5"
                    placeholderTextColor={palette.muted}
                  />
                </View>
              </View>

              {oneRm ? (
                <View style={{ marginTop: 14, gap: 8 }}>
                  <View style={[localStyles.rowResult, { backgroundColor: palette.light }]}>
                    <Text style={{ color: palette.muted, fontSize: 14 }}>Formula Brzycki:</Text>
                    <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 15 }}>
                      {oneRm.brzycki} {unit}
                    </Text>
                  </View>
                  <View style={[localStyles.rowResult, { backgroundColor: palette.light }]}>
                    <Text style={{ color: palette.muted, fontSize: 14 }}>Formula Epley:</Text>
                    <Text style={{ color: palette.text, fontWeight: '700', fontSize: 14 }}>
                      {oneRm.epley} {unit}
                    </Text>
                  </View>
                  <View style={[localStyles.rowResult, { backgroundColor: palette.light }]}>
                    <Text style={{ color: palette.muted, fontSize: 14 }}>Formula Lander:</Text>
                    <Text style={{ color: palette.text, fontWeight: '700', fontSize: 14 }}>
                      {oneRm.lander} {unit}
                    </Text>
                  </View>

                  <Text
                    style={[localStyles.label, { color: palette.muted, marginTop: 10 }]}
                  >
                    PERCENTUALI DI CARICO (SU BRZYCKI)
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {[95, 90, 85, 80, 75, 70, 65].map(pct => (
                      <View
                        key={pct}
                        style={{
                          backgroundColor: palette.light,
                          borderColor: palette.border,
                          borderWidth: 1,
                          borderRadius: 10,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                        }}
                      >
                        <Text style={{ color: palette.muted, fontSize: 10, fontWeight: '700' }}>
                          {pct}%
                        </Text>
                        <Text style={{ color: palette.text, fontSize: 13, fontWeight: '800' }}>
                          {(Math.round((oneRm.brzycki * pct) / 100 * 2) / 2)} {unit}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          </>
        ) : (
          /* #84 Timer Intervalli / Tabata / HIIT */
          <View
            style={[
              localStyles.card,
              {
                backgroundColor: palette.surface,
                borderColor:
                  hiitPhase === 'work'
                    ? palette.accent
                    : hiitPhase === 'rest'
                    ? '#F59E0B'
                    : palette.border,
                borderWidth: hiitPhase === 'work' || hiitPhase === 'rest' ? 2 : 1,
              },
            ]}
          >
            <Text style={[localStyles.cardTitle, { color: palette.text }]}>
              ⏱ Cronometro Intervalli / Tabata / HIIT
            </Text>

            <View style={{ alignItems: 'center', paddingVertical: 18 }}>
              <Text
                style={{
                  color:
                    hiitPhase === 'work'
                      ? palette.accent
                      : hiitPhase === 'rest'
                      ? '#F59E0B'
                      : palette.muted,
                  fontSize: 13,
                  fontWeight: '900',
                  letterSpacing: 2,
                }}
              >
                {hiitPhase === 'work'
                  ? '🔥 LAVORO'
                  : hiitPhase === 'rest'
                  ? '😮‍💨 RECUPERO'
                  : hiitPhase === 'done'
                  ? '🏆 COMPLETATO!'
                  : 'PRONTO (TABATA)'}
              </Text>
              <Text
                style={{
                  color: palette.text,
                  fontSize: 56,
                  fontWeight: '900',
                  marginVertical: 6,
                }}
              >
                {String(Math.floor(hiitSeconds / 60)).padStart(2, '0')}:
                {String(hiitSeconds % 60).padStart(2, '0')}
              </Text>
              <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '700' }}>
                Round {hiitRound}/{totalRounds} · Ciclo {hiitCycle}/{totalCycles}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              <Pressable
                style={[
                  appStyles.finishButton,
                  { flex: 1.5, marginTop: 0, backgroundColor: palette.accent },
                ]}
                onPress={hiitRunning ? () => setHiitRunning(false) : startHiit}
              >
                <Text style={[appStyles.finishText, { color: palette.accentText }]}>
                  {hiitRunning ? '⏸ Pausa' : hiitPhase === 'idle' || hiitPhase === 'done' ? '▶ Avvia' : '▶ Riprendi'}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  appStyles.secondaryButton,
                  { flex: 1, justifyContent: 'center', borderColor: palette.border },
                ]}
                onPress={resetHiit}
              >
                <Text style={[appStyles.secondaryButtonText, { color: palette.text }]}>
                  Reset
                </Text>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
              {[
                { label: 'Tabata 20/10 ×8', w: '20', r: '10', rd: '8', c: '1' },
                { label: 'HIIT 40/20 ×10', w: '40', r: '20', rd: '10', c: '1' },
                { label: 'EMOM 45/15 ×12', w: '45', r: '15', rd: '12', c: '1' },
              ].map(p => (
                <Pressable
                  key={p.label}
                  onPress={() => {
                    setHiitRunning(false);
                    setHiitPhase('idle');
                    setWorkSecInput(p.w);
                    setRestSecInput(p.r);
                    setRoundsInput(p.rd);
                    setCyclesInput(p.c);
                    setHiitSeconds(Number(p.w));
                  }}
                  style={[appStyles.chip, { backgroundColor: palette.light }]}
                >
                  <Text style={[appStyles.chipText, { color: palette.text, fontWeight: '700' }]}>
                    {p.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[localStyles.label, { color: palette.muted }]}>Lavoro (s)</Text>
                <TextInput
                  style={[
                    localStyles.input,
                    { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                  ]}
                  keyboardType="number-pad"
                  value={workSecInput}
                  onChangeText={setWorkSecInput}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[localStyles.label, { color: palette.muted }]}>Recupero (s)</Text>
                <TextInput
                  style={[
                    localStyles.input,
                    { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                  ]}
                  keyboardType="number-pad"
                  value={restSecInput}
                  onChangeText={setRestSecInput}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[localStyles.label, { color: palette.muted }]}>Round</Text>
                <TextInput
                  style={[
                    localStyles.input,
                    { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                  ]}
                  keyboardType="number-pad"
                  value={roundsInput}
                  onChangeText={setRoundsInput}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[localStyles.label, { color: palette.muted }]}>Cicli</Text>
                <TextInput
                  style={[
                    localStyles.input,
                    { backgroundColor: palette.light, borderColor: palette.border, color: palette.text },
                  ]}
                  keyboardType="number-pad"
                  value={cyclesInput}
                  onChangeText={setCyclesInput}
                />
              </View>
            </View>
          </View>
        )}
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
    fontWeight: '700',
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  resultBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
  },
  rowResult: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
});
