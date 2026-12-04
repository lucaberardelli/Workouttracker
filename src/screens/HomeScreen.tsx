import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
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
    exercises,
    startedAt,
    setSelectedStatName,
    startWorkout,
    startWorkoutFromTemplate,
    openSession,
    totalMinutes,
    recordCount,
  } = app;

  const hasActiveSession = exercises.length > 0 || startedAt !== null;
  const avgSets =
    sessions.length > 0
      ? String(
          Math.round(
            sessions.reduce(
              (acc, s) => acc + s.exercises.reduce((n, e) => n + e.sets.length, 0),
              0
            ) / sessions.length
          )
        )
      : '0';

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
          <Pressable
            style={styles.avatar}
            onPress={() => setScreen('account')}
            hitSlop={8}
            accessibilityLabel="Account"
          >
            <Text style={styles.avatarText}>
              {cloud.user?.email ? cloud.user.email[0].toUpperCase() : 'U'}
            </Text>
          </Pressable>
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
          <Stat label="Media serie" value={avgSets} unit="per seduta" />
          <Stat label="Tempo totale" value={String(totalMinutes)} unit="min" />
          <Stat label="Record personali" value={String(recordCount)} unit="esercizi" />
        </View>

        <Pressable
          style={[styles.startButton, !storageReady && styles.disabledButton]}
          onPress={hasActiveSession ? () => setScreen('workout') : startWorkout}
          disabled={!storageReady}
        >
          <View style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
            <Text style={styles.startEyebrow}>
              {!storageReady
                ? 'CARICAMENTO IN CORSO'
                : hasActiveSession
                ? 'SESSIONE IN CORSO'
                : 'PRONTO PER INIZIARE?'}
            </Text>
            <Text style={styles.startTitle}>
              {hasActiveSession ? 'Riprendi allenamento' : 'Nuovo allenamento'}
            </Text>
            <Text style={styles.startSubtitle}>
              {hasActiveSession
                ? `${exercises.length} esercizi in bozza salvata`
                : 'Registra esercizi, serie e progressi'}
            </Text>
          </View>
          <Text style={styles.plus}>{hasActiveSession ? '→' : '+'}</Text>
        </Pressable>

        {templates.length > 0 ? (
          <>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Le tue schede</Text>
              <Pressable onPress={() => setScreen('templates')} hitSlop={8}>
                <Text style={styles.mutedSmall}>GESTISCI →</Text>
              </Pressable>
            </View>
            <View style={styles.menuGrid}>
              {templates.slice(0, 4).map(t => (
                <Pressable
                  key={t.id}
                  style={styles.menuCard}
                  onPress={() => startWorkoutFromTemplate(t)}
                >
                  <Text style={styles.menuTitle} numberOfLines={1}>
                    {t.name}
                  </Text>
                  <Text style={styles.menuSub}>
                    {t.exercises.length} esercizi · Tocca per avviare
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Analisi & Strumenti Pro</Text>
        </View>
        <View style={styles.menuGrid}>
          {([
            { key: 'heatmap', icon: '🔥', title: 'Mappa Muscoli', sub: 'Carico e recupero' },
            { key: 'pr', icon: '🏆', title: 'Record (PR)', sub: 'Massimali storici' },
            { key: 'stats', icon: '📈', title: 'Statistiche', sub: 'Grafici e progressi' },
            { key: 'tools', icon: '🛠️', title: 'Utility & 1RM', sub: 'Dischi e massimali' },
            { key: 'body', icon: '📏', title: 'Misure Corporee', sub: 'Peso e storico' },
            { key: 'templates', icon: '📋', title: 'Schede', sub: 'I tuoi programmi' },
            { key: 'library', icon: '🏋️', title: 'Esercizi', sub: 'Libreria e custom' },
            { key: 'data', icon: '💾', title: 'Backup & Dati', sub: 'Esporta o importa' },
            { key: 'account', icon: '☁️', title: 'Account Cloud', sub: 'Sincronizzazione' },
          ] as const).map(item => (
            <Pressable
              key={item.key}
              style={styles.menuCard}
              onPress={() => {
                setSelectedStatName(null);
                setScreen(item.key);
              }}
            >
              <Text style={{ fontSize: 18, marginBottom: 6 }}>{item.icon}</Text>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuSub}>{item.sub}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Attività recente</Text>
          <Pressable onPress={() => setScreen('history')} hitSlop={8}>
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
                (n, ex) => n + ex.sets.length,
                0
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

        <Text style={styles.footer}>WORKOUT TRACKER PRO · VERSIONE 1.0</Text>
      </View>
    </ScrollView>
  );
}
