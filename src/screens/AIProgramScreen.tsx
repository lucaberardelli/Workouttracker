import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import {
  generateAIProgram,
  type GeneratedDayPlan,
  type ProgramEquipment,
  type ProgramExperience,
  type ProgramGoal,
} from '../logic/aiProgramGenerator';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import { Alert } from '../utils/alert';

const FOCUS_OPTIONS = ['Petto', 'Schiena', 'Gambe', 'Spalle', 'Braccia', 'Core'];

export function AIProgramScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const [goal, setGoal] = useState<ProgramGoal>('hypertrophy');
  const [experience, setExperience] = useState<ProgramExperience>('intermediate');
  const [daysPerWeek, setDaysPerWeek] = useState<number>(4);
  const [equipment, setEquipment] = useState<ProgramEquipment>('full_gym');
  const [durationMin, setDurationMin] = useState<number>(60);
  const [focusGroups, setFocusGroups] = useState<string[]>(['Petto', 'Schiena']);
  const [plan, setPlan] = useState<GeneratedDayPlan[] | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  const toggleFocus = (g: string) => {
    setFocusGroups(old =>
      old.includes(g) ? old.filter(x => x !== g) : [...old, g]
    );
  };

  const handleGenerate = () => {
    const generated = generateAIProgram({
      goal,
      experience,
      daysPerWeek,
      equipment,
      focusGroups,
      durationMin,
    });
    setPlan(generated);
  };

  const adjustSets = (dayIdx: number, exIdx: number, delta: number) => {
    setPlan(old =>
      old
        ? old.map((d, di) =>
            di !== dayIdx
              ? d
              : {
                  ...d,
                  exercises: d.exercises.map((e, ei) =>
                    ei !== exIdx ? e : { ...e, sets: Math.max(1, Math.min(8, e.sets + delta)) }
                  ),
                }
          )
        : null
    );
  };

  const removeDayExercise = (dayIdx: number, exIdx: number) => {
    setPlan(old =>
      old
        ? old.map((d, di) =>
            di !== dayIdx
              ? d
              : { ...d, exercises: d.exercises.filter((_, ei) => ei !== exIdx) }
          )
        : null
    );
  };

  const handleSaveAll = async () => {
    if (!plan || savingAll) return;
    setSavingAll(true);
    try {
      let savedCount = 0;
      for (const day of plan) {
        if (day.exercises.length === 0) continue;
        const ok = await app.addTemplateDirect(day.name, day.exercises);
        if (ok) savedCount++;
      }
      Alert.alert(
        'Programma salvato!',
        `${savedCount} schede sono state aggiunte alla sezione Schede e pronte per il Quick Start.`
      );
      app.setScreen('templates');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={appStyles.page}>
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>GENERATORE IA</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>PROGRAMMAZIONE GUIDATA</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>🤖 Generatore Schede IA</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Configura i parametri, personalizza serie/esercizi e salva direttamente nelle tue Schede.
          </Text>
        </View>

        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[appStyles.label, { color: palette.muted }]}>OBIETTIVO</Text>
          <View style={appStyles.quickExercises}>
            {(
              [
                { k: 'hypertrophy', l: 'Ipertrofia' },
                { k: 'strength', l: 'Forza' },
                { k: 'cut', l: 'Definizione' },
              ] as const
            ).map(o => (
              <Chip key={o.k} label={o.l} active={goal === o.k} onPress={() => setGoal(o.k)} />
            ))}
          </View>

          <Text style={[appStyles.label, { color: palette.muted }]}>ESPERIENZA</Text>
          <View style={appStyles.quickExercises}>
            {(
              [
                { k: 'beginner', l: 'Principiante' },
                { k: 'intermediate', l: 'Intermedio' },
                { k: 'advanced', l: 'Avanzato' },
              ] as const
            ).map(o => (
              <Chip
                key={o.k}
                label={o.l}
                active={experience === o.k}
                onPress={() => setExperience(o.k)}
              />
            ))}
          </View>

          <Text style={[appStyles.label, { color: palette.muted }]}>GIORNI A SETTIMANA</Text>
          <View style={appStyles.quickExercises}>
            {[2, 3, 4, 5, 6].map(d => (
              <Chip
                key={d}
                label={`${d} giorni`}
                active={daysPerWeek === d}
                onPress={() => setDaysPerWeek(d)}
              />
            ))}
          </View>

          <Text style={[appStyles.label, { color: palette.muted }]}>ATTREZZATURA</Text>
          <View style={appStyles.quickExercises}>
            {(
              [
                { k: 'full_gym', l: 'Palestra completa' },
                { k: 'dumbbells', l: 'Solo manubri' },
                { k: 'bodyweight', l: 'Corpo libero' },
              ] as const
            ).map(o => (
              <Chip
                key={o.k}
                label={o.l}
                active={equipment === o.k}
                onPress={() => setEquipment(o.k)}
              />
            ))}
          </View>

          <Text style={[appStyles.label, { color: palette.muted }]}>DURATA SESSIONE</Text>
          <View style={appStyles.quickExercises}>
            {[35, 45, 60, 75, 90].map(m => (
              <Chip
                key={m}
                label={`${m} min`}
                active={durationMin === m}
                onPress={() => setDurationMin(m)}
              />
            ))}
          </View>

          <Text style={[appStyles.label, { color: palette.muted }]}>GRUPPI PRIORITARI</Text>
          <View style={appStyles.quickExercises}>
            {FOCUS_OPTIONS.map(g => (
              <Chip
                key={g}
                label={g}
                active={focusGroups.includes(g)}
                onPress={() => toggleFocus(g)}
              />
            ))}
          </View>

          <Pressable
            style={[appStyles.finishButton, { marginTop: 8, backgroundColor: palette.accent }]}
            onPress={handleGenerate}
          >
            <Text style={[appStyles.finishText, { color: palette.accentText }]}>
              ✨ Genera Programma Personalizzato
            </Text>
          </Pressable>
        </View>

        {plan ? (
          <>
            <View style={appStyles.sectionRow}>
              <Text style={[appStyles.sectionTitle, { color: palette.text }]}>
                Piano Generato ({plan.length} giorni)
              </Text>
            </View>

            {plan.map((day, dIdx) => (
              <View
                key={`${day.name}-${dIdx}`}
                style={[
                  localStyles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '800' }}>
                  GIORNO {dIdx + 1} · ~{day.estimatedMinutes} MIN
                </Text>
                <Text style={{ color: palette.text, fontSize: 16, fontWeight: '800', marginTop: 3 }}>
                  {day.name}
                </Text>
                <Text style={{ color: palette.muted, fontSize: 11, marginBottom: 10 }}>
                  Focus: {day.focus}
                </Text>

                {day.exercises.map((ex, eIdx) => (
                  <View
                    key={`${ex.name}-${eIdx}`}
                    style={[localStyles.exRow, { borderTopColor: palette.border }]}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ color: palette.text, fontWeight: '700', fontSize: 13 }}>
                        {ex.name}
                      </Text>
                      <Text style={{ color: palette.muted, fontSize: 11 }}>
                        {ex.sets} serie × {ex.targetReps ?? '8-12'} reps
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Pressable
                        onPress={() => adjustSets(dIdx, eIdx, -1)}
                        style={[localStyles.smallBtn, { backgroundColor: palette.light, borderColor: palette.border }]}
                      >
                        <Text style={{ color: palette.text, fontWeight: '800' }}>−</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => adjustSets(dIdx, eIdx, 1)}
                        style={[localStyles.smallBtn, { backgroundColor: palette.light, borderColor: palette.border }]}
                      >
                        <Text style={{ color: palette.text, fontWeight: '800' }}>+</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => removeDayExercise(dIdx, eIdx)}
                        style={[localStyles.smallBtn, { backgroundColor: 'rgba(239,68,68,0.14)', borderColor: 'rgba(239,68,68,0.3)' }]}
                      >
                        <Text style={{ color: '#EF4444', fontWeight: '800', fontSize: 11 }}>✕</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            ))}

            <Pressable
              style={[
                appStyles.finishButton,
                { backgroundColor: palette.accent },
                savingAll && appStyles.disabledButton,
              ]}
              onPress={() => {
                void handleSaveAll();
              }}
              disabled={savingAll}
            >
              <Text style={[appStyles.finishText, { color: palette.accentText }]}>
                {savingAll ? 'Salvataggio...' : '💾 Salva tutte le schede nel mio programma'}
              </Text>
            </Pressable>
          </>
        ) : null}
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
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderTopWidth: 1,
    gap: 8,
  },
  smallBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
