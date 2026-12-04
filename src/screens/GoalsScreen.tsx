import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import {
  analyzeGoalRoadmap,
  defaultMetricForExercise,
  formatGoalMetricValue,
} from '../logic/goalRoadmap';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import type { GoalMetric } from '../types';
import { displayToKg, kgToDisplay, parseNumeric } from '../utils/units';

const QUICK_EXERCISES = [
  'Panca piana',
  'Squat',
  'Stacco da terra',
  'Military press',
  'Trazioni alla sbarra (Pull-up)',
  'Piegamenti (Push-up)',
  'Dip alle parallele',
  'Plank',
];

const METRIC_LABELS: Record<GoalMetric, string> = {
  weight: 'Carico (kg/lbs)',
  reps: 'Ripetizioni BW',
  added_weight: 'Zavorra (+kg)',
  duration: 'Tenuta (sec)',
};

export function GoalsScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const {
    preferences,
    sessions,
    allExercises,
    goals,
    addGoal,
    updateGoalStep,
    deleteGoal,
    setScreen,
  } = app;
  const unit = preferences.unit;

  const [exName, setExName] = useState('Panca piana');
  const [metric, setMetric] = useState<GoalMetric>('weight');
  const [targetInput, setTargetInput] = useState('100');
  const [stepSize, setStepSize] = useState<number>(2.5);
  const [showCreator, setShowCreator] = useState(goals.length === 0);

  const selectExercisePreset = (name: string) => {
    setExName(name);
    const def = defaultMetricForExercise(name, allExercises);
    setMetric(def.metric);
    setStepSize(def.defaultStep);
    setTargetInput(
      def.metric === 'weight' || def.metric === 'added_weight'
        ? String(kgToDisplay(def.defaultTarget, unit))
        : String(def.defaultTarget)
    );
  };

  const stepOptions =
    metric === 'weight' || metric === 'added_weight'
      ? [1.25, 2.5, 5]
      : metric === 'duration'
      ? [5, 10, 15]
      : [1, 2, 5];

  const handleCreateGoal = async () => {
    const rawNum = parseNumeric(targetInput);
    const canonicalTarget =
      metric === 'weight' || metric === 'added_weight'
        ? displayToKg(rawNum, unit)
        : rawNum;
    const ok = await addGoal(exName, metric, canonicalTarget, stepSize);
    if (ok) {
      setShowCreator(false);
    }
  };

  const analyses = useMemo(
    () => goals.map(g => analyzeGoalRoadmap(g, sessions, unit)),
    [goals, sessions, unit]
  );

  return (
    <ScrollView
      contentContainerStyle={appStyles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>ROADMAP & ETA</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>PREVISIONE PR</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>🎯 Roadmap Obiettivi</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Step progressivi e data stimata (ETA) calcolata sulla tua crescita reale, per pesi e corpo libero.
          </Text>
        </View>

        <Pressable
          style={[appStyles.secondaryButton, { marginBottom: 14, borderColor: palette.accent }]}
          onPress={() => setShowCreator(v => !v)}
        >
          <Text style={[appStyles.secondaryButtonText, { color: palette.accent }]}>
            {showCreator ? 'Chiudi modulo nuovo obiettivo' : '+ Nuovo obiettivo PR / Corpo libero'}
          </Text>
        </Pressable>

        {showCreator ? (
          <View
            style={[
              localStyles.card,
              { backgroundColor: palette.surface, borderColor: palette.accent },
            ]}
          >
            <Text style={[appStyles.label, { color: palette.muted }]}>ESERCIZIO TARGET</Text>
            <View style={appStyles.quickExercises}>
              {QUICK_EXERCISES.map(name => (
                <Chip
                  key={name}
                  label={name.replace(' (Pull-up)', '').replace(' (Push-up)', '')}
                  active={exName === name}
                  onPress={() => selectExercisePreset(name)}
                />
              ))}
            </View>
            <TextInput
              style={[
                appStyles.input,
                {
                  backgroundColor: palette.light,
                  borderColor: palette.border,
                  color: palette.text,
                  marginBottom: 12,
                },
              ]}
              value={exName}
              onChangeText={setExName}
              placeholder="Nome esercizio (es. Panca piana, Trazioni, Plank)"
              placeholderTextColor={palette.muted}
            />

            <Text style={[appStyles.label, { color: palette.muted }]}>TIPO TRAGUARDO</Text>
            <View style={appStyles.quickExercises}>
              {(['weight', 'reps', 'added_weight', 'duration'] as GoalMetric[]).map(m => (
                <Chip
                  key={m}
                  label={METRIC_LABELS[m]}
                  active={metric === m}
                  onPress={() => {
                    setMetric(m);
                    setStepSize(m === 'duration' ? 10 : m === 'reps' ? 2 : 2.5);
                  }}
                />
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[appStyles.label, { color: palette.muted }]}>
                  OBIETTIVO FINALE (
                  {metric === 'weight' || metric === 'added_weight'
                    ? unit
                    : metric === 'duration'
                    ? 'sec'
                    : 'reps'}
                  )
                </Text>
                <TextInput
                  style={[
                    appStyles.input,
                    {
                      backgroundColor: palette.light,
                      borderColor: palette.border,
                      color: palette.text,
                      marginBottom: 0,
                    },
                  ]}
                  value={targetInput}
                  onChangeText={setTargetInput}
                  keyboardType="decimal-pad"
                  placeholder="100"
                  placeholderTextColor={palette.muted}
                />
              </View>
            </View>

            <Text style={[appStyles.label, { color: palette.muted }]}>GRANULARITÀ STEP INTERMEDI</Text>
            <View style={appStyles.quickExercises}>
              {stepOptions.map(s => (
                <Chip
                  key={s}
                  label={
                    metric === 'weight' || metric === 'added_weight'
                      ? `${s} kg`
                      : metric === 'duration'
                      ? `${s}s`
                      : `${s} reps`
                  }
                  active={stepSize === s}
                  onPress={() => setStepSize(s)}
                />
              ))}
            </View>

            <Pressable
              style={[appStyles.finishButton, { marginTop: 4, backgroundColor: palette.accent }]}
              onPress={() => {
                void handleCreateGoal();
              }}
            >
              <Text style={[appStyles.finishText, { color: palette.accentText }]}>
                Salva obiettivo nella Roadmap
              </Text>
            </Pressable>
          </View>
        ) : null}

        {analyses.length === 0 ? (
          <View
            style={[
              localStyles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={{ color: palette.muted, textAlign: 'center', lineHeight: 20 }}>
              Imposta il tuo primo traguardo (es. 100 kg di Panca, 15 Trazioni o 60s di Plank) per
              calcolare step intermedi e previsione ETA automatica.
            </Text>
          </View>
        ) : (
          analyses.map(a => {
            const pct = `${Math.round(a.progressRatio * 100)}%` as `${number}%`;
            const etaLabel =
              a.status === 'achieved'
                ? '🏆 OBIETTIVO CENTRATO!'
                : a.status === 'on_track' && a.etaDate
                ? `ETA: ${a.etaDate.toLocaleDateString('it-IT', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })} (~${a.etaWeeks} sett.)`
                : a.status === 'plateau'
                ? '⏸ Ritmo piatto / stallo'
                : '📊 Dati insufficienti per ETA';

            const statusColor =
              a.status === 'achieved' || a.status === 'on_track'
                ? palette.accent
                : '#F59E0B';

            const altSteps =
              a.goal.metric === 'weight' || a.goal.metric === 'added_weight'
                ? [1.25, 2.5, 5]
                : a.goal.metric === 'duration'
                ? [5, 10, 15]
                : [1, 2, 5];

            return (
              <View
                key={a.goal.id}
                style={[
                  localStyles.card,
                  {
                    backgroundColor: palette.surface,
                    borderColor: a.status === 'achieved' ? palette.accent : palette.border,
                  },
                ]}
              >
                <View style={localStyles.topRow}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '800' }}>
                      {METRIC_LABELS[a.goal.metric].toUpperCase()}
                    </Text>
                    <Text style={{ color: palette.text, fontSize: 17, fontWeight: '800', marginTop: 2 }}>
                      {a.goal.exerciseName}
                    </Text>
                  </View>
                  <Pressable onPress={() => deleteGoal(a.goal.id)} hitSlop={8}>
                    <Text style={appStyles.delete}>Elimina</Text>
                  </Pressable>
                </View>

                <View style={localStyles.summaryRow}>
                  <Text style={{ color: palette.muted, fontSize: 12 }}>
                    Attuale:{' '}
                    <Text style={{ color: palette.text, fontWeight: '800' }}>
                      {formatGoalMetricValue(a.currentBest, a.goal.metric, unit)}
                    </Text>
                  </Text>
                  <Text style={{ color: palette.muted, fontSize: 12 }}>
                    Target:{' '}
                    <Text style={{ color: palette.accent, fontWeight: '900' }}>
                      {formatGoalMetricValue(a.goal.targetValue, a.goal.metric, unit)}
                    </Text>
                  </Text>
                </View>

                <View style={[localStyles.track, { backgroundColor: palette.light }]}>
                  <View
                    style={[localStyles.fill, { width: pct, backgroundColor: statusColor }]}
                  />
                </View>

                {/* Banner ETA & Confidenza */}
                <View
                  style={[
                    localStyles.etaBox,
                    { backgroundColor: `${statusColor}16`, borderColor: statusColor },
                  ]}
                >
                  <Text style={{ color: statusColor, fontSize: 14, fontWeight: '900' }}>
                    {etaLabel}
                  </Text>
                  <Text style={{ color: palette.text, fontSize: 11, marginTop: 3 }}>
                    {a.basisLabel}
                  </Text>
                  <Text style={{ color: palette.muted, fontSize: 11, marginTop: 4, lineHeight: 16 }}>
                    {a.guidance}
                  </Text>
                </View>

                {/* Step intermedi progressivi */}
                <Text style={[appStyles.label, { color: palette.muted, marginTop: 12 }]}>
                  TAPPE INTERMEDIE
                </Text>
                <View style={localStyles.stepsRow}>
                  {a.steps.map((st, idx) => (
                    <View
                      key={`${st.value}-${idx}`}
                      style={[
                        localStyles.stepPill,
                        {
                          backgroundColor: st.isCurrent
                            ? `${palette.accent}24`
                            : st.isTarget
                            ? palette.accent
                            : palette.light,
                          borderColor:
                            st.isCurrent || st.isTarget ? palette.accent : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: st.isTarget
                            ? palette.accentText
                            : st.isCurrent
                            ? palette.accent
                            : palette.text,
                          fontSize: 11,
                          fontWeight: '800',
                        }}
                      >
                        {st.isCurrent ? '● ' : st.isTarget ? '🎯 ' : '→ '}
                        {st.label}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Regolazione rapida granularità step */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
                  <Text style={{ color: palette.muted, fontSize: 10, fontWeight: '700' }}>
                    Step:
                  </Text>
                  {altSteps.map(stepVal => (
                    <Pressable
                      key={stepVal}
                      onPress={() => updateGoalStep(a.goal.id, stepVal)}
                      style={{
                        backgroundColor:
                          a.goal.stepSize === stepVal ? `${palette.accent}22` : palette.light,
                        borderColor:
                          a.goal.stepSize === stepVal ? palette.accent : palette.border,
                        borderWidth: 1,
                        borderRadius: 8,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                      }}
                    >
                      <Text
                        style={{
                          color: a.goal.stepSize === stepVal ? palette.accent : palette.muted,
                          fontSize: 10,
                          fontWeight: '800',
                        }}
                      >
                        +{stepVal}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })
        )}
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 6,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  etaBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  stepsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  stepPill: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
});
