// @ts-nocheck
import { getProTemplates } from '../logic/sessions';
import { TextInput } from 'react-native';
import { C } from '../theme';
import { calculatePlates } from '../logic/sessions';
import React from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { Stat } from '../components/Stat';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { formatDuration, getSessionVolume } from '../logic/sessions';
import { styles } from '../styles';

export function HomeScreen({ app }: { app: WorkoutApp }) {
  const {
    setScreen,
    cloud,
    sessions,
    storageReady,
    templates,
    setSelectedStatName,
    startWorkout,
    startWorkoutFromTemplate,
    openSession,
    totalVolume,
    totalMinutes,
    recordCount,
  } = app;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>W</Text>
            </View>
            <View>
              <Text style={styles.brandName}>WORKOUT TRACKER</Text>
              <Text style={styles.brandPro}>PRO</Text>
            </View>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>U</Text>
          </View>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>LA TUA ATTIVITÀ</Text>
          <Text style={styles.heading}>Bentornato.</Text>
          <Text style={styles.subtitle}>Ogni allenamento è un passo avanti.</Text>
          {cloud.user ? (
            <Text style={styles.cloudLine}>☁ {cloud.statusLabel}</Text>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>Panoramica</Text>
        <View style={styles.grid}>
          <Stat label="Allenamenti" value={String(sessions.length)} unit="sessioni" />
          <Stat label="Media serie" value={sessions.length > 0 ? String(Math.round(sessions.reduce((acc, s) => acc + s.exercises.reduce((n, e) => n + e.sets.length, 0), 0) / sessions.length)) : "0"} unit="per seduta" />
          <Stat label="Tempo totale" value={String(totalMinutes)} unit="min" />
          <Stat label="Record personali" value={String(recordCount)} unit="esercizi" />
        </View>

        <Pressable
          style={[styles.startButton, !storageReady && styles.disabledButton]}
          onPress={startWorkout}
          disabled={!storageReady}
        >
          <View>
            <Text style={styles.startEyebrow}>
              {storageReady ? 'PRONTO PER INIZIARE?' : 'CARICAMENTO IN CORSO'}
            </Text>
            <Text style={styles.startTitle}>Nuovo allenamento</Text>
            <Text style={styles.startSubtitle}>
              Registra esercizi, serie e progressi
            </Text>
          </View>
          <Text style={styles.plus}>+</Text>
        </Pressable>

        {templates.length > 0 ? (
          <>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Le tue schede</Text>
              <Pressable onPress={() => setScreen('templates')}>
                <Text style={styles.mutedSmall}>GESTISCI →</Text>
              </Pressable>
            </View>
            <View style={styles.menuGrid}>
              {templates.slice(0, 4).map(t => (
                <Pressable
                  key={t.id}
                  style={styles.menuCard}
                  onPress={() => {
                    startWorkoutFromTemplate(t);
                  }}
                >
                  <Text style={styles.menuTitle} numberOfLines={1}>{t.name}</Text>
                  <Text style={styles.menuSub}>{t.exercises.length} esercizi · Tocca per avviare</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Strumenti e impostazioni</Text>
        </View>
        <View style={styles.menuGrid}>
          {([
            { key: 'stats', title: 'Statistiche', sub: 'Record e progressi' },
            { key: 'templates', title: 'Schede', sub: 'I tuoi programmi' },
            { key: 'library', title: 'Esercizi', sub: 'Libreria e personalizzati' },
            { key: 'account', title: 'Account', sub: 'Cloud e sincronizzazione' },
            { key: 'data', title: 'Dati', sub: 'Esporta o cancella' },
          ] as const).map(item => (
            <Pressable
              key={item.key}
              style={styles.menuCard}
              onPress={() => {
                setSelectedStatName(null);
                setScreen(item.key);
              }}
            >
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuSub}>{item.sub}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Attività recente</Text>
          <Pressable onPress={() => setScreen('history')}>
            <Text style={styles.mutedSmall}>VEDI TUTTO →</Text>
          </Pressable>
        </View>

        <View style={styles.list}>
          {sessions.length === 0 ? (
            <Text style={styles.empty}>
              I tuoi allenamenti completati appariranno qui.
            </Text>
          ) : (
            sessions.slice(0, 10).map(session => {
              const setCount = session.exercises.reduce(
                (n, ex) => n + ex.sets.length, 0
              );
              const date = new Date(session.date).toLocaleDateString('it-IT');
              const volume = Math.round(getSessionVolume(session));

              return (
                <Pressable
                  key={session.id}
                  style={styles.recentItem}
                  onPress={() => openSession(session.id)}
                >
                  <Text style={styles.activityIcon}>↗</Text>
                  <View style={styles.activityInfo}>
                    <Text style={styles.activityName}>{session.name}</Text>
                    <Text style={styles.activityDate}>
                      {date} · {session.exercises.length} esercizi · {setCount} serie
                    </Text>
                  </View>
                  <View style={styles.activityRight}>
                    <Text style={styles.activityVolume}>
                      {volume.toLocaleString('it-IT')} kg
                    </Text>
                    <Text style={styles.activityUnit}>
                      {formatDuration(session.durationSeconds)}
                    </Text>
                    <Text style={styles.activityDate}>APRI →</Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

        <Text style={styles.footer}>
          WORKOUT TRACKER PRO · VERSIONE 0.4
        </Text>
      
        <View style={{ marginTop: 24, marginBottom: 12, backgroundColor: '#18181B', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#27272A' }}>
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#A1A1AA', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
            Strumenti & Analisi Pro
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
            <Pressable onPress={() => setScreen('heatmap')} style={{ backgroundColor: '#27272A', borderRadius: 12, padding: 14, width: '48.5%' }}>
              <Text style={{ fontSize: 18, marginBottom: 4 }}>🔥</Text>
              <Text style={{ color: '#FAFAFA', fontWeight: '700', fontSize: 14 }}>Mappa Muscoli</Text>
              <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 2 }}>Carico e recupero</Text>
            </Pressable>
            <Pressable onPress={() => setScreen('pr')} style={{ backgroundColor: '#27272A', borderRadius: 12, padding: 14, width: '48.5%' }}>
              <Text style={{ fontSize: 18, marginBottom: 4 }}>🏆</Text>
              <Text style={{ color: '#FAFAFA', fontWeight: '700', fontSize: 14 }}>Record (PR)</Text>
              <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 2 }}>Massimali storici</Text>
            </Pressable>
            <Pressable onPress={() => setScreen('tools')} style={{ backgroundColor: '#27272A', borderRadius: 12, padding: 14, width: '48.5%' }}>
              <Text style={{ fontSize: 18, marginBottom: 4 }}>🛠️</Text>
              <Text style={{ color: '#FAFAFA', fontWeight: '700', fontSize: 14 }}>Utility & 1RM</Text>
              <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 2 }}>Dischi e massimali</Text>
            </Pressable>
            <Pressable onPress={() => setScreen('body')} style={{ backgroundColor: '#27272A', borderRadius: 12, padding: 14, width: '48.5%' }}>
              <Text style={{ fontSize: 18, marginBottom: 4 }}>📏</Text>
              <Text style={{ color: '#FAFAFA', fontWeight: '700', fontSize: 14 }}>Misure Corporee</Text>
              <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 2 }}>Peso e massa magra</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
