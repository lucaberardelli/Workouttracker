// @ts-nocheck
import { View, Text, Pressable } from 'react-native';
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
    
      {/* Mini-Banner Allenamento in Corso (Visibile in background) */}
      {app.screen !== 'workout' && app.exercises && app.exercises.length > 0 && (
        <Pressable 
          onPress={() => app.setScreen('workout')} 
          style={{
            position: 'absolute', bottom: 20, left: 16, right: 16,
            backgroundColor: '#10B981', borderRadius: 16, padding: 14,
            flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
            shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6,
            elevation: 8, zIndex: 999
          }}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Text style={{fontSize: 20, marginRight: 10}}>⚡</Text>
            <View>
              <Text style={{color: '#FFFFFF', fontWeight: '800', fontSize: 15}}>Allenamento in corso</Text>
              <Text style={{color: '#ECFDF5', fontSize: 12}}>Tocca per riprendere la sessione</Text>
            </View>
          </View>
          <View style={{backgroundColor: 'rgba(0,0,0,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10}}>
            <Text style={{color: '#FFF', fontWeight: '700', fontSize: 13}}>Riprendi →</Text>
          </View>
        </Pressable>
      )}
    </SafeAreaView>
    </SafeAreaProvider>
  );
}