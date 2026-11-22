import React from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { Stat } from '../components/Stat';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles } from '../styles';

export function DataScreen({ app }: { app: WorkoutApp }) {
  const {
    setScreen,
    sessions,
    customExercises,
    templates,
    exportData,
    deleteAllData,
    cloud,
    isPremium,
    setIsPremium,
  } = app;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setScreen('home')}>
            <Text style={styles.back}>← Dashboard</Text>
          </Pressable>
          <Text style={styles.brandPro}>I TUOI DATI</Text>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>PRIVACY E CONTROLLO</Text>
          <Text style={styles.heading}>I tuoi dati.</Text>
          <Text style={styles.subtitle}>
            {cloud.user
              ? 'I dati sono salvati su questo dispositivo e nel cloud del tuo account.'
              : 'I dati sono salvati solo su questo dispositivo (o browser). Accedi dalla sezione Account per salvarli anche nel cloud.'}{' '}
            Esporta i dati per averne una copia.
          </Text>
        </View>

        <View style={styles.grid}>
          <Stat label="Allenamenti" value={String(sessions.length)} unit="sessioni" />
          <Stat label="Schede" value={String(templates.length)} unit="salvate" />
          <Stat label="Esercizi personalizzati" value={String(customExercises.length)} unit="creati" />
        </View>

        {__DEV__ ? (
          <Pressable
            style={[styles.secondaryButton, { marginBottom: 12 }]}
            onPress={() => setIsPremium(!isPremium)}
          >
            <Text style={styles.secondaryButtonText}>
              Sviluppo · Premium {isPremium ? 'attivo' : 'disattivo'} (tocca per cambiare)
            </Text>
          </Pressable>
        ) : null}

        <Pressable style={styles.finishButton} onPress={exportData}>
          <Text style={styles.finishText}>Esporta i dati (JSON)</Text>
        </Pressable>
        <Pressable
          style={[styles.secondaryButton, { marginTop: 12, borderColor: '#E58A8A' }]}
          onPress={deleteAllData}
        >
          <Text style={[styles.secondaryButtonText, { color: '#E58A8A' }]}>
            Cancella tutti i miei dati
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
