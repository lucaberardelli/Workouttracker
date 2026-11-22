import React, { useState } from 'react';
import {
  SafeAreaView, ScrollView, StyleSheet, Text, View,
  Pressable, TextInput, StatusBar, Alert
} from 'react-native';

const C = {
  bg: '#0B0D10', surface: '#15191F', light: '#1D232B',
  border: '#292F38', text: '#F5F6F7', muted: '#858D99',
  accent: '#B8F36B', darkAccent: '#26351C',
};

type SetData = {
  id: number;
  weight: string;
  reps: string;
  rest: string;
  rpe: string;
};

type Exercise = {
  id: number;
  name: string;
  sets: SetData[];
};

const makeSet = (id: number): SetData => ({
  id, weight: '', reps: '', rest: '90', rpe: '',
});

export default function App() {
  const [screen, setScreen] = useState<'home' | 'workout'>('home');
  const [workoutName, setWorkoutName] = useState('Allenamento');
  const [exerciseName, setExerciseName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [nextId, setNextId] = useState(1);
  const [recent, setRecent] = useState<string[]>([]);
  const [started, setStarted] = useState(false);

  function startWorkout() {
    setWorkoutName('Allenamento');
    setExercises([]);
    setExerciseName('');
    setNextId(1);
    setStarted(true);
    setScreen('workout');
  }

  function addExercise(name?: string) {
    const cleanName = (name ?? exerciseName).trim();
    if (!cleanName) {
      Alert.alert('Nome mancante', 'Inserisci il nome dell’esercizio.');
      return;
    }
    const id = nextId;
    setExercises(old => [...old, {
      id,
      name: cleanName,
      sets: [makeSet(id * 100)],
    }]);
    setNextId(id + 1);
    setExerciseName('');
  }

  function updateSet(exerciseId: number, setId: number, field: keyof SetData, value: string) {
    setExercises(old => old.map(ex => ex.id !== exerciseId ? ex : {
      ...ex,
      sets: ex.sets.map(s => s.id !== setId ? s : { ...s, [field]: value }),
    }));
  }

  function addSet(exerciseId: number) {
    const id = nextId * 1000 + exerciseId;
    setExercises(old => old.map(ex => ex.id !== exerciseId ? ex : {
      ...ex,
      sets: [...ex.sets, makeSet(id)],
    }));
    setNextId(n => n + 1);
  }

  function removeSet(exerciseId: number, setId: number) {
    setExercises(old => old.map(ex => ex.id !== exerciseId ? ex : {
      ...ex, sets: ex.sets.filter(s => s.id !== setId),
    }));
  }

  function finishWorkout() {
    if (exercises.length === 0) {
      Alert.alert('Allenamento vuoto', 'Aggiungi almeno un esercizio prima di terminare.');
      return;
    }
    const totalSets = exercises.reduce((n, ex) => n + ex.sets.length, 0);
    const summary = `${workoutName || 'Allenamento'} · ${exercises.length} esercizi · ${totalSets} serie`;
    setRecent(old => [summary, ...old]);
    setExercises([]);
    setStarted(false);
    setScreen('home');
    Alert.alert('Allenamento terminato', 'La sessione è stata completata. Il salvataggio permanente sarà implementato nel prossimo passaggio.');
  }

  const totalSets = exercises.reduce((n, ex) => n + ex.sets.length, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      {screen === 'home' ? (
        <ScrollView contentContainerStyle={styles.page}>
          <View style={styles.container}>
            <View style={styles.header}>
              <View style={styles.brand}>
                <View style={styles.logo}><Text style={styles.logoText}>W</Text></View>
                <View>
                  <Text style={styles.brandName}>WORKOUT TRACKER</Text>
                  <Text style={styles.brandPro}>PRO</Text>
                </View>
              </View>
              <View style={styles.avatar}><Text style={styles.avatarText}>U</Text></View>
            </View>

            <View style={styles.greeting}>
              <Text style={styles.eyebrow}>LA TUA ATTIVITÀ</Text>
              <Text style={styles.heading}>Bentornato.</Text>
              <Text style={styles.subtitle}>Ogni allenamento è un passo avanti.</Text>
            </View>

            <Text style={styles.sectionTitle}>Panoramica</Text>
            <View style={styles.grid}>
              <Stat label="Allenamenti" value="--" unit="sessioni" />
              <Stat label="Volume totale" value="--" unit="kg" />
              <Stat label="Tempo totale" value="--" unit="min" />
              <Stat label="Record personali" value="--" unit="record" />
            </View>

            <Pressable style={styles.startButton} onPress={startWorkout}>
              <View>
                <Text style={styles.startEyebrow}>PRONTO PER INIZIARE?</Text>
                <Text style={styles.startTitle}>Nuovo allenamento</Text>
                <Text style={styles.startSubtitle}>Registra esercizi, serie e progressi</Text>
              </View>
              <Text style={styles.plus}>+</Text>
            </Pressable>

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Attività recente</Text>
              <Text style={styles.mutedSmall}>SESSIONI</Text>
            </View>
            <View style={styles.list}>
              {recent.length === 0 ? (
                <Text style={styles.empty}>I tuoi allenamenti completati appariranno qui.</Text>
              ) : recent.map((item, i) => (
                <View key={i} style={styles.recentItem}>
                  <Text style={styles.activityIcon}>↗</Text>
                  <Text style={styles.recentText}>{item}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.footer}>WORKOUT TRACKER PRO · VERSIONE 0.2</Text>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={styles.container}>
            <View style={styles.header}>
              <Pressable onPress={() => {
                Alert.alert('Uscire dall’allenamento?', 'Le modifiche non saranno salvate.', [
                  { text: 'Continua', style: 'cancel' },
                  { text: 'Esci', style: 'destructive', onPress: () => setScreen('home') },
                ]);
              }}>
                <Text style={styles.back}>← Indietro</Text>
              </Pressable>
              <Text style={styles.brandPro}>NUOVA SESSIONE</Text>
            </View>

            <View style={styles.greeting}>
              <Text style={styles.eyebrow}>REGISTRAZIONE</Text>
              <Text style={styles.heading}>Il tuo allenamento.</Text>
              <Text style={styles.subtitle}>Registra ogni serie, senza perdere dettagli.</Text>
            </View>

            <Text style={styles.label}>NOME ALLENAMENTO</Text>
            <TextInput
              style={styles.input}
              value={workoutName}
              onChangeText={setWorkoutName}
              placeholder="Es. Petto e tricipiti"
              placeholderTextColor={C.muted}
            />

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Esercizi</Text>
              <Text style={styles.mutedSmall}>{exercises.length} ESERCIZI · {totalSets} SERIE</Text>
            </View>

            {exercises.map((ex, index) => (
              <View style={styles.exerciseCard} key={ex.id}>
                <View style={styles.exerciseHeader}>
                  <View style={styles.exerciseTitleRow}>
                    <Text style={styles.exerciseNumber}>{String(index + 1).padStart(2, '0')}</Text>
                    <Text style={styles.exerciseTitle}>{ex.name}</Text>
                  </View>
                  <Pressable onPress={() => setExercises(old => old.filter(x => x.id !== ex.id))}>
                    <Text style={styles.delete}>Rimuovi</Text>
                  </Pressable>
                </View>

                <View style={styles.tableHeader}>
                  <Text style={styles.tableLabel}>SERIE</Text>
                  <Text style={styles.tableLabel}>KG</Text>
                  <Text style={styles.tableLabel}>REPS</Text>
                  <Text style={styles.tableLabel}>RPE</Text>
                  <Text style={styles.tableLabel}>REC. SEC</Text>
                  <Text style={styles.tableLabel}> </Text>
                </View>

                {ex.sets.map((s, i) => (
                  <View style={styles.setRow} key={s.id}>
                    <Text style={styles.setNumber}>{i + 1}</Text>
                    <TextInput
                      style={styles.setInput}
                      value={s.weight}
                      onChangeText={v => updateSet(ex.id, s.id, 'weight', v)}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={C.muted}
                    />
                    <TextInput
                      style={styles.setInput}
                      value={s.reps}
                      onChangeText={v => updateSet(ex.id, s.id, 'reps', v)}
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor={C.muted}
                    />
                    <TextInput
                      style={styles.setInput}
                      value={s.rpe}
                      onChangeText={v => updateSet(ex.id, s.id, 'rpe', v)}
                      keyboardType="decimal-pad"
                      placeholder="—"
                      placeholderTextColor={C.muted}
                    />
                    <TextInput
                      style={styles.setInput}
                      value={s.rest}
                      onChangeText={v => updateSet(ex.id, s.id, 'rest', v)}
                      keyboardType="number-pad"
                      placeholder="90"
                      placeholderTextColor={C.muted}
                    />
                    <Pressable onPress={() => removeSet(ex.id, s.id)}>
                      <Text style={styles.delete}>×</Text>
                    </Pressable>
                  </View>
                ))}

                <Pressable style={styles.addSet} onPress={() => addSet(ex.id)}>
                  <Text style={styles.addSetText}>+ Aggiungi serie</Text>
                </Pressable>
              </View>
            ))}

            <View style={styles.addExerciseCard}>
              <Text style={styles.label}>AGGIUNGI ESERCIZIO</Text>
              <TextInput
                style={styles.input}
                value={exerciseName}
                onChangeText={setExerciseName}
                placeholder="Es. Panca piana"
                placeholderTextColor={C.muted}
                onSubmitEditing={() => addExercise()}
                returnKeyType="done"
              />
              <View style={styles.quickExercises}>
                {['Panca piana', 'Squat', 'Lat machine', 'Curl manubri'].map(name => (
                  <Pressable key={name} style={styles.chip} onPress={() => addExercise(name)}>
                    <Text style={styles.chipText}>+ {name}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable style={styles.secondaryButton} onPress={() => addExercise()}>
                <Text style={styles.secondaryButtonText}>Aggiungi esercizio personalizzato</Text>
              </Pressable>
            </View>

            <Pressable style={styles.finishButton} onPress={finishWorkout}>
              <Text style={styles.finishText}>Termina allenamento →</Text>
            </Pressable>
            <Text style={styles.footer}>I DATI NON SONO ANCORA SALVATI IN MODO PERMANENTE</Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statValueRow}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statUnit}>{unit}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  page: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 20, paddingBottom: 40 },
  container: { width: '100%', maxWidth: 1050 },
  header: { height: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.border },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logo: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#10150B', fontSize: 23, fontWeight: '900' },
  brandName: { color: C.text, fontSize: 11, fontWeight: '800', letterSpacing: 1.3 },
  brandPro: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  avatar: { width: 38, height: 38, borderRadius: 20, backgroundColor: C.light, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.text, fontWeight: '700' },
  greeting: { paddingTop: 34, paddingBottom: 26 },
  eyebrow: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 10 },
  heading: { color: C.text, fontSize: 31, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: C.muted, fontSize: 13, marginTop: 8 },
  sectionTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 25, marginBottom: 14 },
  mutedSmall: { color: C.muted, fontSize: 9, letterSpacing: 1, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14, marginBottom: 24 },
  statCard: { flexGrow: 1, flexBasis: '45%', minWidth: 140, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 17, minHeight: 100 },
  statLabel: { color: C.muted, fontSize: 12, marginBottom: 13 },
  statValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  statValue: { color: C.text, fontSize: 25, fontWeight: '800' },
  statUnit: { color: C.accent, fontSize: 10, fontWeight: '700' },
  startButton: { backgroundColor: C.accent, borderRadius: 17, padding: 21, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
  startEyebrow: { color: '#344326', fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  startTitle: { color: '#11170D', fontSize: 20, fontWeight: '900', marginTop: 7 },
  startSubtitle: { color: '#344326', fontSize: 11, marginTop: 5 },
  plus: { color: '#18220F', fontSize: 35, fontWeight: '400' },
  list: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 17 },
  empty: { color: C.muted, fontSize: 12 },
  recentItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12 },
  activityIcon: { color: C.accent, fontSize: 20 },
  recentText: { color: C.text, fontSize: 12, flex: 1 },
  footer: { color: C.muted, fontSize: 9, letterSpacing: 0.8, textAlign: 'center', marginTop: 28, marginBottom: 10 },
  back: { color: C.accent, fontSize: 13, fontWeight: '700' },
  label: { color: C.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 9 },
  input: { backgroundColor: C.surface, color: C.text, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 14, fontSize: 14, marginBottom: 18 },
  exerciseCard: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 14, marginBottom: 14 },
  exerciseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  exerciseTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  exerciseNumber: { color: C.accent, fontSize: 11, fontWeight: '800' },
  exerciseTitle: { color: C.text, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  delete: { color: '#E58A8A', fontSize: 10, fontWeight: '700', padding: 4 },
  tableHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  tableLabel: { color: C.muted, fontSize: 8, fontWeight: '800', width: '16%', textAlign: 'center' },
  setRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7, gap: 3 },
  setNumber: { color: C.accent, fontSize: 12, fontWeight: '800', width: '8%', textAlign: 'center' },
  setInput: { width: '16%', backgroundColor: C.light, color: C.text, borderRadius: 7, paddingVertical: 9, paddingHorizontal: 2, textAlign: 'center', fontSize: 12 },
  addSet: { borderTopWidth: 1, borderTopColor: C.border, paddingTop: 13, marginTop: 7 },
  addSetText: { color: C.accent, fontSize: 12, fontWeight: '700' },
  addExerciseCard: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 15, marginTop: 12 },
  quickExercises: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 15 },
  chip: { backgroundColor: C.light, borderRadius: 20, paddingVertical: 9, paddingHorizontal: 11 },
  chipText: { color: C.text, fontSize: 10 },
  secondaryButton: { borderWidth: 1, borderColor: C.accent, borderRadius: 11, padding: 13, alignItems: 'center' },
  secondaryButtonText: { color: C.accent, fontSize: 12, fontWeight: '700' },
  finishButton: { backgroundColor: C.accent, borderRadius: 13, padding: 17, alignItems: 'center', marginTop: 22 },
  finishText: { color: '#11170D', fontSize: 14, fontWeight: '900' },
});
