import React from 'react';
import { ScrollView, Text, View, Pressable, TextInput } from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { formatDuration, getSessionVolume } from '../logic/sessions';
import { styles } from '../styles';
import { C } from '../theme';

export function HistoryScreen({ app }: { app: WorkoutApp }) {
  const {
    setScreen,
    sessions,
    historySearch,
    setHistorySearch,
    historyFilter,
    setHistoryFilter,
    historySort,
    setHistorySort,
    openSession,
    filteredHistorySessions,
  } = app;

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setScreen('home')}>
            <Text style={styles.back}>← Dashboard</Text>
          </Pressable>
          <Text style={styles.brandPro}>STORICO COMPLETO</Text>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>IL TUO PERCORSO</Text>
          <Text style={styles.heading}>Tutti gli allenamenti.</Text>
          <Text style={styles.subtitle}>{sessions.length} sessioni registrate</Text>
        </View>

        <TextInput
          style={styles.input}
          value={historySearch}
          onChangeText={setHistorySearch}
          placeholder="Cerca per nome..."
          placeholderTextColor={C.muted}
          autoCapitalize="none"
        />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {(['all', '7', '30'] as const).map(filter => (
            <Pressable
              key={filter}
              onPress={() => setHistoryFilter(filter)}
              style={[styles.chip, historyFilter === filter && { backgroundColor: C.accent }]}
            >
              <Text style={[styles.chipText, historyFilter === filter && { color: '#11170D', fontWeight: '800' }]}>
                {filter === 'all' ? 'Tutti' : filter === '7' ? '7 giorni' : '30 giorni'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 12 }}>
          <Pressable onPress={() => setHistorySort(old => old === 'newest' ? 'oldest' : 'newest')}>
            <Text style={styles.mutedSmall}>
              {historySort === 'newest' ? 'PIÙ RECENTI ↓' : 'PIÙ VECCHI ↑'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.list}>
          {filteredHistorySessions.length === 0 ? (
            <Text style={styles.empty}>
              {sessions.length === 0
                ? 'Non hai ancora registrato allenamenti.'
                : 'Nessun allenamento corrisponde ai filtri.'}
            </Text>
          ) : (
            filteredHistorySessions.map(session => {
              const setCount = session.exercises.reduce((n, ex) => n + ex.sets.length, 0);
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
                    <Text style={styles.activityVolume}>{volume.toLocaleString('it-IT')} kg</Text>
                    <Text style={styles.activityUnit}>{formatDuration(session.durationSeconds)}</Text>
                    <Text style={styles.activityDate}>APRI →</Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </View>
    </ScrollView>
  );
}
