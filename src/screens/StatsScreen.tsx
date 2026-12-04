import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Chip } from '../components/Chip';
import { PremiumCard } from '../components/PremiumCard';
import { ProgressChart } from '../components/ProgressChart';
import { Stat } from '../components/Stat';
import { YearlyHeatmap } from '../components/YearlyHeatmap';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles } from '../styles';
import { useTheme } from '../theme';
import { exportProgressPdfReport } from '../utils/pdfReport';
import { formatVolume, formatWeight } from '../utils/units';

export function StatsScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const {
    preferences,
    sessions,
    bodyMetrics,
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

  const unit = preferences.unit;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.container}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <Pressable
            onPress={() => (selectedStat ? setSelectedStatName(null) : setScreen('home'))}
            hitSlop={10}
          >
            <Text style={[styles.back, { color: palette.accent }]}>
              {selectedStat ? '← Tutti gli esercizi' : '← Dashboard'}
            </Text>
          </Pressable>
          <Text style={[styles.brandPro, { color: palette.accent }]}>STATISTICHE</Text>
        </View>

        {selectedStat ? (
          <>
            <View style={styles.greeting}>
              <Text style={[styles.eyebrow, { color: palette.accent }]}>ESERCIZIO</Text>
              <Text style={[styles.heading, { color: palette.text }]}>{selectedStat.name}</Text>
              <Text style={[styles.subtitle, { color: palette.muted }]}>
                {selectedStat.sessionsCount} sessioni · {selectedStat.totalSets} serie
              </Text>
            </View>

            <View style={styles.grid}>
              <Stat
                label="Record peso"
                value={
                  selectedStat.maxWeight > 0
                    ? formatWeight(selectedStat.maxWeight, unit, false)
                    : '—'
                }
                unit={selectedStat.maxWeight > 0 ? `${unit} × ${selectedStat.maxWeightReps}` : ''}
              />
              <Stat
                label="Miglior serie"
                value={formatVolume(selectedStat.bestSetVolume, unit)}
                unit="volume"
              />
              <Stat
                label="Volume totale"
                value={formatVolume(selectedStat.totalVolume, unit)}
                unit="cumulato"
              />
              <Stat label="Sessioni" value={String(selectedStat.sessionsCount)} unit="totali" />
            </View>

            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>Progressi</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip
                  label="Peso max"
                  active={chartMode === 'maxWeight'}
                  onPress={() => setChartMode('maxWeight')}
                />
                <Chip
                  label="Volume"
                  active={chartMode === 'volume'}
                  onPress={() => setChartMode('volume')}
                />
              </View>
            </View>

            {!isPremium ? (
              <PremiumCard
                title="I grafici dei progressi sono Premium"
                onSimulate={__DEV__ ? () => setIsPremium(true) : undefined}
              />
            ) : (
              <View
                style={[
                  styles.list,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <ProgressChart points={selectedStat.points} mode={chartMode} />
                {selectedStat.points.length < 2 ? (
                  <Text style={[styles.empty, { color: palette.muted, marginTop: 12 }]}>
                    Registra questo esercizio in altre sessioni per vedere l’andamento nel tempo.
                  </Text>
                ) : null}
              </View>
            )}
          </>
        ) : (
          <>
            <View style={styles.greeting}>
              <Text style={[styles.eyebrow, { color: palette.accent }]}>I TUOI PROGRESSI</Text>
              <Text style={[styles.heading, { color: palette.text }]}>Statistiche.</Text>
              <Text style={[styles.subtitle, { color: palette.muted }]}>
                Calendario annuale, record personali e report PDF per il tuo Personal Trainer.
              </Text>
            </View>

            {/* #21 Calendario annuale stile GitHub */}
            <YearlyHeatmap sessions={sessions} />

            {/* #23 Esportazione PDF dei progressi */}
            <Pressable
              style={[
                styles.secondaryButton,
                { marginBottom: 18, borderColor: palette.accent },
              ]}
              onPress={() => {
                void exportProgressPdfReport({
                  sessions,
                  exerciseStats,
                  bodyMetrics,
                  unit,
                });
              }}
            >
              <Text style={[styles.secondaryButtonText, { color: palette.accent }]}>
                📄 Esporta Report Progressi PDF (condivisibile con PT)
              </Text>
            </Pressable>

            <View style={styles.grid}>
              <Stat label="Record personali" value={String(recordCount)} unit="esercizi" />
              <Stat
                label="Esercizi diversi"
                value={String(exerciseStats.length)}
                unit="registrati"
              />
            </View>

            <View
              style={[
                styles.list,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              {exerciseStats.length === 0 ? (
                <Text style={[styles.empty, { color: palette.muted }]}>
                  Registra qualche allenamento: qui compariranno record e statistiche per esercizio.
                </Text>
              ) : (
                exerciseStats.map(stat => (
                  <Pressable
                    key={stat.name}
                    style={[styles.recentItem, { borderBottomColor: palette.border }]}
                    onPress={() => setSelectedStatName(stat.name)}
                  >
                    <Text style={[styles.activityIcon, { color: palette.accent }]}>↗</Text>
                    <View style={styles.activityInfo}>
                      <Text style={[styles.activityName, { color: palette.text }]}>
                        {stat.name}
                      </Text>
                      <Text style={[styles.activityDate, { color: palette.muted }]}>
                        {stat.sessionsCount} sessioni · {stat.totalSets} serie
                      </Text>
                    </View>
                    <View style={styles.activityRight}>
                      <Text style={[styles.activityVolume, { color: palette.text }]}>
                        {stat.maxWeight > 0
                          ? `PR ${formatWeight(stat.maxWeight, unit)} × ${stat.maxWeightReps}`
                          : 'Nessun PR'}
                      </Text>
                      <Text style={[styles.activityDate, { color: palette.muted }]}>
                        DETTAGLIO →
                      </Text>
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
