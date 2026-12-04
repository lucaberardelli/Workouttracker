import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GOAL_LABELS } from '../logic/adaptiveMuscleMap';
import { useTheme } from '../theme';
import type { TrainingGoal, UserPreferences } from '../types';

const GOAL_KEYS: TrainingGoal[] = ['hypertrophy', 'strength', 'recomp', 'wellness'];
const FREQ_OPTIONS = [
  { days: 1, label: '1× / sett', note: 'Full body / mantenimento' },
  { days: 2, label: '2× / sett', note: 'Essenziale & sostenibile' },
  { days: 3, label: '3× / sett', note: 'Equilibrio ideale' },
  { days: 4, label: '4× / sett', note: 'Upper / Lower' },
  { days: 5, label: '5×+ / sett', note: 'Volume avanzato' },
];
const FOCUS_MUSCLES = ['Petto', 'Dorso', 'Gambe', 'Spalle', 'Braccia', 'Core'];

export function GoalOnboardingModal({
  visible,
  preferences,
  onSave,
  onClose,
}: {
  visible: boolean;
  preferences: UserPreferences;
  onSave: (patch: Partial<UserPreferences>) => void;
  onClose: () => void;
}) {
  const { palette } = useTheme();
  const [goal, setGoal] = useState<TrainingGoal>(preferences.trainingGoal);
  const [weeklyDays, setWeeklyDays] = useState<number>(preferences.weeklyGoalDays);
  const [focus, setFocus] = useState<string[]>(preferences.focusMuscles);

  const toggleFocus = (m: string) => {
    setFocus(old => (old.includes(m) ? old.filter(x => x !== m) : [...old, m]));
  };

  const handleConfirm = () => {
    onSave({
      trainingGoal: goal,
      weeklyGoalDays: weeklyDays,
      focusMuscles: focus,
      goalOnboardingDone: true,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleConfirm}>
      <View style={localStyles.backdrop}>
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.accent },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 }}>
              PROFILAZIONE OBIETTIVI · MUSCLE MAP ADATTIVA
            </Text>
            <Text style={{ color: palette.text, fontSize: 22, fontWeight: '900', marginTop: 6 }}>
              Qual è il tuo obiettivo?
            </Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 4, marginBottom: 14, lineHeight: 18 }}>
              Calibriamo la Muscle Map e i suggerimenti sulle tue reali sedute settimanali — senza falsi allarmi se ti alleni 1× o 2× a settimana.
            </Text>

            <Text style={[localStyles.label, { color: palette.muted }]}>1. OBIETTIVO PRINCIPALE</Text>
            <View style={{ gap: 8, marginBottom: 14 }}>
              {GOAL_KEYS.map(k => {
                const info = GOAL_LABELS[k];
                const active = goal === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => setGoal(k)}
                    style={[
                      localStyles.optionRow,
                      {
                        backgroundColor: active ? `${palette.accent}1C` : palette.light,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 20 }}>{info.emoji}</Text>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ color: palette.text, fontWeight: '800', fontSize: 14 }}>
                        {info.title}
                      </Text>
                      <Text style={{ color: palette.muted, fontSize: 11 }}>{info.subtitle}</Text>
                    </View>
                    <Text style={{ color: active ? palette.accent : palette.muted, fontWeight: '900' }}>
                      {active ? '✓' : '○'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[localStyles.label, { color: palette.muted }]}>
              2. FREQUENZA SETTIMANALE DESIDERATA
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              {FREQ_OPTIONS.map(opt => {
                const active = weeklyDays === opt.days;
                return (
                  <Pressable
                    key={opt.days}
                    onPress={() => setWeeklyDays(opt.days)}
                    style={[
                      localStyles.freqChip,
                      {
                        backgroundColor: active ? palette.accent : palette.light,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? palette.accentText : palette.text,
                        fontWeight: '800',
                        fontSize: 12,
                      }}
                    >
                      {opt.label}
                    </Text>
                    <Text
                      style={{
                        color: active ? palette.accentText : palette.muted,
                        opacity: active ? 0.85 : 1,
                        fontSize: 9,
                        marginTop: 2,
                      }}
                    >
                      {opt.note}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[localStyles.label, { color: palette.muted }]}>
              3. GRUPPI FOCUS PRIORITARI (OPZIONALE)
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
              {FOCUS_MUSCLES.map(m => {
                const active = focus.includes(m);
                return (
                  <Pressable
                    key={m}
                    onPress={() => toggleFocus(m)}
                    style={[
                      localStyles.focusPill,
                      {
                        backgroundColor: active ? `${palette.accent}24` : palette.light,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? palette.accent : palette.text,
                        fontWeight: '800',
                        fontSize: 12,
                      }}
                    >
                      {active ? '★ ' : ''}
                      {m}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={[localStyles.saveBtn, { backgroundColor: palette.accent }]}
              onPress={handleConfirm}
            >
              <Text style={{ color: palette.accentText, fontWeight: '900', fontSize: 14 }}>
                Salva e calibra la mia app →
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
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 18,
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    alignSelf: 'center',
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderRadius: 12,
    padding: 11,
    gap: 10,
  },
  freqChip: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    minWidth: '46%',
    flexGrow: 1,
  },
  focusPill: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  saveBtn: {
    borderRadius: 13,
    paddingVertical: 14,
    alignItems: 'center',
  },
});
