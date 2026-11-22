import React from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { Chip } from '../components/Chip';
import { PremiumCard } from '../components/PremiumCard';
import { ProgressChart } from '../components/ProgressChart';
import { Stat } from '../components/Stat';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles } from '../styles';

export function StatsScreen({ app }: { app: WorkoutApp }) {
  const {
    setScreen,
    isPremium,
    setIsPremium,
    setSelectedStatName,
    chartMode,
    setChartMode,
    exerciseStats,
    recordCount,
    selectedStat,
  } = app;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => (selectedStat ? setSelectedStatName(null) : setScreen('home'))}>
            <Text style={styles.back}>
              {selectedStat ? '← Tutti gli esercizi' : '← Dashboard'}
            </Text>
          </Pressable>
          <Text style={styles.brandPro}>STATISTICHE</Text>
        </View>

        {selectedStat ? (
          <>
            <View style={styles.greeting}>
              <Text style={styles.eyebrow}>ESERCIZIO</Text>
              <Text style={styles.heading}>{selectedStat.name}</Text>
              <Text style={styles.subtitle}>
                {selectedStat.sessionsCount} sessioni · {selectedStat.totalSets} serie
              </Text>
            </View>

            <View style={styles.grid}>
              <Stat
                label="Record peso"
                value={selectedStat.maxWeight > 0 ? selectedStat.maxWeight.toLocaleString('it-IT') : '—'}
                unit={selectedStat.maxWeight > 0 ? `kg × ${selectedStat.maxWeightReps}` : ''}
              />
              <Stat
                label="Miglior serie"
                value={Math.round(selectedStat.bestSetVolume).toLocaleString('it-IT')}
                unit="kg di volume"
              />
              <Stat
                label="Volume totale"
                value={Math.round(selectedStat.totalVolume).toLocaleString('it-IT')}
                unit="kg"
              />
              <Stat label="Sessioni" value={String(selectedStat.sessionsCount)} unit="totali" />
            </View>

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Progressi</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip label="Peso max" active={chartMode === 'maxWeight'} onPress={() => setChartMode('maxWeight')} />
                <Chip label="Volume" active={chartMode === 'volume'} onPress={() => setChartMode('volume')} />
              </View>
            </View>

            {!isPremium ? (
              <PremiumCard
                title="I grafici dei progressi sono Premium"
                onSimulate={__DEV__ ? () => setIsPremium(true) : undefined}
              />
            ) : (
              <View style={styles.list}>
                <ProgressChart points={selectedStat.points} mode={chartMode} />
                {selectedStat.points.length < 2 ? (
                  <Text style={[styles.empty, { marginTop: 12 }]}>
                    Registra questo esercizio in altre sessioni per vedere l’andamento nel tempo.
                  </Text>
                ) : null}
              </View>
            )}
          </>
        ) : (
          <>
            <View style={styles.greeting}>
              <Text style={styles.eyebrow}>I TUOI PROGRESSI</Text>
              <Text style={styles.heading}>Statistiche.</Text>
              <Text style={styles.subtitle}>
                Tocca un esercizio per vedere record e andamento.
              </Text>
            </View>

            <View style={styles.grid}>
              <Stat label="Record personali" value={String(recordCount)} unit="esercizi" />
              <Stat label="Esercizi diversi" value={String(exerciseStats.length)} unit="registrati" />
            </View>

            <View style={styles.list}>
              {exerciseStats.length === 0 ? (
                <Text style={styles.empty}>
                  Registra qualche allenamento: qui compariranno record e statistiche per esercizio.
                </Text>
              ) : (
                exerciseStats.map(stat => (
                  <Pressable
                    key={stat.name}
                    style={styles.recentItem}
                    onPress={() => setSelectedStatName(stat.name)}
                  >
                    <Text style={styles.activityIcon}>↗</Text>
                    <View style={styles.activityInfo}>
                      <Text style={styles.activityName}>{stat.name}</Text>
                      <Text style={styles.activityDate}>
                        {stat.sessionsCount} sessioni · {stat.totalSets} serie
                      </Text>
                    </View>
                    <View style={styles.activityRight}>
                      <Text style={styles.activityVolume}>
                        {stat.maxWeight > 0
                          ? `PR ${stat.maxWeight.toLocaleString('it-IT')} kg × ${stat.maxWeightReps}`
                          : 'Nessun PR'}
                      </Text>
                      <Text style={styles.activityDate}>DETTAGLIO →</Text>
                    </View>
                  </Pressable>
                ))
              )}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}
