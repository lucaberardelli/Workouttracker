import React from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { Stat } from '../components/Stat';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { formatDuration, getSessionVolume } from '../logic/sessions';
import { styles } from '../styles';

export function DetailScreen({ app }: { app: WorkoutApp }) {
  const {
    setScreen,
    detailBack,
    editSession,
    deleteSession,
    selectedSession,
  } = app;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setScreen(detailBack)}>
            <Text style={styles.back}>
              {detailBack === 'history' ? '← Storico' : '← Dashboard'}
            </Text>
          </Pressable>
          <Text style={styles.brandPro}>DETTAGLIO SESSIONE</Text>
        </View>

        {selectedSession ? (
          <>
            <View style={styles.greeting}>
              <Text style={styles.eyebrow}>ALLENAMENTO REGISTRATO</Text>
              <Text style={styles.heading}>{selectedSession.name}</Text>
              <Text style={styles.subtitle}>
                {new Date(selectedSession.date).toLocaleString('it-IT')}
              </Text>
            </View>

            <View style={styles.grid}>
              <Stat
                label="Esercizi"
                value={String(selectedSession.exercises.length)}
                unit="totali"
              />
              <Stat
                label="Serie"
                value={String(selectedSession.exercises.reduce((n, ex) => n + ex.sets.length, 0))}
                unit="totali"
              />
              <Stat
                label="Volume"
                value={Math.round(getSessionVolume(selectedSession)).toLocaleString('it-IT')}
                unit="kg"
              />
              <Stat
                label="Durata"
                value={formatDuration(selectedSession.durationSeconds)}
                unit="totale"
              />
            </View>

            <Text style={styles.sectionTitle}>Esercizi e serie</Text>
            {selectedSession.exercises.map((ex, index) => (
              <View key={ex.id} style={styles.exerciseCard}>
                <View style={styles.exerciseHeader}>
                  <View style={styles.exerciseTitleRow}>
                    <Text style={styles.exerciseNumber}>
                      {String(index + 1).padStart(2, '0')}
                    </Text>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.exerciseTitle}>{ex.name}</Text>
                      {ex.notes && ex.notes.trim() ? (
                        <Text style={[styles.activityDate, { marginTop: 4 }]}>
                          ✎ {ex.notes.trim()}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableLabel, { flex: 0, width: 32 }]}>#</Text>
                  <Text style={styles.tableLabel}>KG</Text>
                  <Text style={styles.tableLabel}>REPS</Text>
                  <Text style={styles.tableLabel}>RPE</Text>
                  <Text style={styles.tableLabel}>REC.</Text>
                </View>
                {ex.sets.map((set, i) => (
                  <View key={set.id} style={styles.setRow}>
                    <Text style={[styles.setNumber, { width: 32 }]}>#{i + 1}</Text>
                    <Text style={styles.tableLabel}>{set.weight || '—'}</Text>
                    <Text style={styles.tableLabel}>{set.reps || '—'}</Text>
                    <Text style={styles.tableLabel}>{set.rpe || '—'}</Text>
                    <Text style={styles.tableLabel}>{set.rest ? `${set.rest}s` : '—'}</Text>
                  </View>
                ))}
              </View>
            ))}

            <Pressable
              style={styles.finishButton}
              onPress={() => editSession(selectedSession)}
            >
              <Text style={styles.finishText}>Modifica allenamento</Text>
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
          <Text style={styles.empty}>Sessione non trovata.</Text>
        )}
      </View>
    </ScrollView>
  );
}
