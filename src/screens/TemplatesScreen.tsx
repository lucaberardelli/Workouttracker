import React from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles } from '../styles';

export function TemplatesScreen({ app }: { app: WorkoutApp }) {
  const {
    setScreen,
    templates,
    startWorkout,
    startFromTemplate,
    deleteTemplate,
  } = app;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setScreen('home')}>
            <Text style={styles.back}>← Dashboard</Text>
          </Pressable>
          <Text style={styles.brandPro}>SCHEDE</Text>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>IL TUO PROGRAMMA</Text>
          <Text style={styles.heading}>Schede.</Text>
          <Text style={styles.subtitle}>
            Avvia un allenamento già pronto. Per creare o modificare una scheda, compila un allenamento e premi «Salva come scheda»: con lo stesso nome la scheda viene aggiornata.
          </Text>
        </View>

        <Pressable style={styles.secondaryButton} onPress={startWorkout}>
          <Text style={styles.secondaryButtonText}>+ Crea una nuova scheda</Text>
        </Pressable>

        <View style={{ height: 18 }} />

        {templates.length === 0 ? (
          <Text style={styles.empty}>Non hai ancora nessuna scheda.</Text>
        ) : (
          templates.map(t => (
            <View key={t.id} style={styles.exerciseCard}>
              <Text style={styles.exerciseTitle}>{t.name}</Text>
              <Text style={[styles.activityDate, { marginBottom: 12 }]}>
                {t.exercises.map(e => `${e.name} (${e.sets} serie)`).join(' · ')}
              </Text>
              <Pressable
                style={[styles.finishButton, { marginTop: 4, padding: 13 }]}
                onPress={() => startFromTemplate(t)}
              >
                <Text style={styles.finishText}>Avvia allenamento</Text>
              </Pressable>
              <Pressable
                style={[styles.secondaryButton, { marginTop: 10, borderColor: '#E58A8A' }]}
                onPress={() => deleteTemplate(t.id)}
              >
                <Text style={[styles.secondaryButtonText, { color: '#E58A8A' }]}>Elimina scheda</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
