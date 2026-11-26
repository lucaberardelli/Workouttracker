// @ts-nocheck
import { ToolsScreen } from './src/screens/ToolsScreen';
import { PRScreen } from './src/screens/PRScreen';
import { MuscleHeatmapScreen } from './src/screens/MuscleHeatmapScreen';
import { BodyMetricsScreen } from './src/screens/BodyMetricsScreen';
import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { styles } from './src/styles';
import { useWorkoutApp } from './src/hooks/useWorkoutApp';
import { HomeScreen } from './src/screens/HomeScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { DetailScreen } from './src/screens/DetailScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { TemplatesScreen } from './src/screens/TemplatesScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { DataScreen } from './src/screens/DataScreen';
import { AccountScreen } from './src/screens/AccountScreen';
import { WorkoutScreen } from './src/screens/WorkoutScreen';

export default function App() {
  const app = useWorkoutApp();

  return (
    <SafeAreaProvider>
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />

      {/* @ts-ignore */}
      {app.screen === 'tools' ? (
        <ToolsScreen app={app} />
      ) : app.screen === 'pr' ? (
        <PRScreen app={app} />
      ) : app.screen === 'heatmap' ? (
        <MuscleHeatmapScreen app={app} />
      ) : app.screen === 'body' ? (
        <BodyMetricsScreen app={app} />
      ) : app.screen === 'home' ? (
        <HomeScreen app={app} />
      ) : app.screen === 'history' ? (
        <HistoryScreen app={app} />
      ) : app.screen === 'detail' ? (
        <DetailScreen app={app} />
      ) : app.screen === 'stats' ? (
        <StatsScreen app={app} />
      ) : app.screen === 'templates' ? (
        <TemplatesScreen app={app} />
      ) : app.screen === 'library' ? (
        <LibraryScreen app={app} />
      ) : app.screen === 'data' ? (
        <DataScreen app={app} />
      ) : app.screen === 'account' ? (
        <AccountScreen app={app} />
      ) : (
        <WorkoutScreen app={app} />
      )}
    </SafeAreaView>
    </SafeAreaProvider>
  );
}
