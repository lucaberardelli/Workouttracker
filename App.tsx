import React, { useEffect } from 'react';
import { Platform, Pressable, StatusBar, Text, View } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useWorkoutApp } from './src/hooks/useWorkoutApp';
import { formatRestTime } from './src/logic/sessions';
import { AccountScreen } from './src/screens/AccountScreen';
import { BodyMetricsScreen } from './src/screens/BodyMetricsScreen';
import { DataScreen } from './src/screens/DataScreen';
import { DetailScreen } from './src/screens/DetailScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { MuscleHeatmapScreen } from './src/screens/MuscleHeatmapScreen';
import { PRScreen } from './src/screens/PRScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { TemplatesScreen } from './src/screens/TemplatesScreen';
import { ToolsScreen } from './src/screens/ToolsScreen';
import { WorkoutScreen } from './src/screens/WorkoutScreen';
import { styles } from './src/styles';
import { C } from './src/theme';

function AppContent() {
  const app = useWorkoutApp();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    document.documentElement.style.backgroundColor = C.bg;
    document.body.style.backgroundColor = C.bg;

    let viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) {
      viewport = document.createElement('meta');
      viewport.setAttribute('name', 'viewport');
      document.head.appendChild(viewport);
    }
    const content = viewport.getAttribute('content') || 'width=device-width, initial-scale=1';
    if (!content.includes('viewport-fit=cover')) {
      viewport.setAttribute('content', `${content}, viewport-fit=cover`);
    }

    const ensureMeta = (name: string, value: string) => {
      let tag = document.querySelector(`meta[name="${name}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', name);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', value);
    };

    ensureMeta('theme-color', C.bg);
    ensureMeta('apple-mobile-web-app-capable', 'yes');
    ensureMeta('apple-mobile-web-app-title', 'Workout Pro');
    ensureMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');

    const ensureLink = (rel: string, href: string) => {
      let tag = document.querySelector(`link[rel="${rel}"]`);
      if (!tag) {
        tag = document.createElement('link');
        tag.setAttribute('rel', rel);
        document.head.appendChild(tag);
      }
      tag.setAttribute('href', href);
    };

    ensureLink('manifest', '/manifest.json');
    ensureLink('apple-touch-icon', '/apple-touch-icon.png');
  }, []);

  const isIOSWebStandalone =
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    Boolean((window.navigator as { standalone?: boolean }).standalone);

  const extraTopPadding =
    Platform.OS === 'ios'
      ? insets.top > 0
        ? 8
        : 48
      : Platform.OS === 'android' && insets.top === 0
      ? StatusBar.currentHeight ?? 0
      : Platform.OS === 'web'
      ? insets.top > 0
        ? 6
        : isIOSWebStandalone
        ? 44
        : 0
      : 0;

  const hasActiveWorkout =
    app.exercises.length > 0 || app.startedAt !== null || app.restRemaining !== null;
  const bannerSubtitle =
    app.restRemaining !== null
      ? `Recupero: ${formatRestTime(app.restRemaining)} · Tocca per riprendere`
      : app.exercises.length > 0
      ? `${app.completedSets}/${app.totalSets} serie · ${app.exercises.length} ${app.exercises.length === 1 ? 'esercizio' : 'esercizi'}`
      : 'Sessione pronta · Tocca per riprendere';

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { paddingTop: extraTopPadding }]}
    >
      <StatusBar barStyle="light-content" />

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
      {app.screen !== 'workout' && hasActiveWorkout && (
        <Pressable
          onPress={() => app.setScreen('workout')}
          style={{
            position: 'absolute',
            bottom: Math.max(insets.bottom, 12) + 8,
            left: 16,
            right: 16,
            backgroundColor: '#10B981',
            borderRadius: 16,
            paddingVertical: 12,
            paddingHorizontal: 14,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 6,
            elevation: 8,
            zIndex: 999,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, marginRight: 10 }}>
            <Text style={{ fontSize: 18, marginRight: 10 }}>⚡</Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }} numberOfLines={1}>
                Allenamento in corso
              </Text>
              <Text style={{ color: '#ECFDF5', fontSize: 12 }} numberOfLines={1}>
                {bannerSubtitle}
              </Text>
            </View>
          </View>
          <View
            style={{
              backgroundColor: 'rgba(0,0,0,0.2)',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 10,
              flexShrink: 0,
            }}
          >
            <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>Riprendi →</Text>
          </View>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics} style={{ flex: 1, backgroundColor: C.bg }}>
      <AppContent />
    </SafeAreaProvider>
  );
}
