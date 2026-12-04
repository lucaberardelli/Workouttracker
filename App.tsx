import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StatusBar,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { GoalOnboardingModal } from './src/components/GoalOnboardingModal';
import { OnboardingModal } from './src/components/OnboardingModal';
import { SessionSummaryModal } from './src/components/SessionSummaryModal';
import { SpotlightModal } from './src/components/SpotlightModal';
import { useWorkoutApp } from './src/hooks/useWorkoutApp';
import { formatRestTime } from './src/logic/sessions';
import { AboutFeedbackScreen } from './src/screens/AboutFeedbackScreen';
import { AccountScreen } from './src/screens/AccountScreen';
import { AchievementsScreen } from './src/screens/AchievementsScreen';
import { AIProgramScreen } from './src/screens/AIProgramScreen';
import { BodyMetricsScreen } from './src/screens/BodyMetricsScreen';
import { DataScreen } from './src/screens/DataScreen';
import { DetailScreen } from './src/screens/DetailScreen';
import { GoalsScreen } from './src/screens/GoalsScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { MuscleHeatmapScreen } from './src/screens/MuscleHeatmapScreen';
import { PaywallScreen } from './src/screens/PaywallScreen';
import { PRScreen } from './src/screens/PRScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SocialScreen } from './src/screens/SocialScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { TemplatesScreen } from './src/screens/TemplatesScreen';
import { ToolsScreen } from './src/screens/ToolsScreen';
import { WorkoutScreen } from './src/screens/WorkoutScreen';
import { WrappedScreen } from './src/screens/WrappedScreen';
import { loadSocialData, saveSocialData } from './src/storage/social';
import { styles } from './src/styles';
import { C, ThemeContext, fontMultiplier, resolveTheme } from './src/theme';
import type { SessionSummary } from './src/types';
import { Alert } from './src/utils/alert';
import { formatWeight } from './src/utils/units';

function AppContent() {
  const app = useWorkoutApp();
  const insets = useSafeAreaInsets();
  const systemScheme = useColorScheme();
  const [spotlightOpen, setSpotlightOpen] = useState(false);

  const palette = useMemo(
    () =>
      resolveTheme(
        app.preferences.themeId,
        app.preferences.appearance,
        systemScheme
      ),
    [app.preferences.themeId, app.preferences.appearance, systemScheme]
  );

  const themeValue = useMemo(() => {
    const mult = fontMultiplier(app.preferences.fontScale);
    return {
      palette,
      fontScale: app.preferences.fontScale,
      fs: (size: number) => Math.round(size * mult),
    };
  }, [palette, app.preferences.fontScale]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    document.documentElement.style.backgroundColor = palette.bg;
    document.body.style.backgroundColor = palette.bg;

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

    ensureMeta('theme-color', palette.bg);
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
  }, [palette.bg]);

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

  const handlePublishSummaryToFeed = async (summary: SessionSummary) => {
    const social = await loadSocialData();
    const pr = summary.newPRs[0];
    const post = {
      id: `post-${Date.now()}`,
      authorName: social.profile.displayName || 'Tu',
      authorEmoji: social.profile.avatarEmoji,
      isSelf: true,
      workoutName: summary.session.name,
      date: summary.session.date,
      volumeKg: Math.round(summary.totalVolumeKg),
      setsCount: summary.totalSets,
      durationSeconds: summary.durationSeconds,
      prHighlight: pr
        ? `${pr.exerciseName} ${formatWeight(pr.weightKg, app.preferences.unit)} × ${pr.reps}`
        : undefined,
      reactions: { '💪': 1 },
      myReaction: '💪',
      comments: [],
    };
    await saveSocialData({ ...social, feed: [post, ...social.feed] });
    app.setLastSessionSummary(null);
    app.setScreen('social');
    Alert.alert('Salvato!', 'La tua sessione è stata aggiunta alla Bacheca Highlights.');
  };

  return (
    <ThemeContext.Provider value={themeValue}>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[
          styles.safe,
          { backgroundColor: palette.bg, paddingTop: extraTopPadding },
        ]}
      >
        <StatusBar barStyle={palette.isLight ? 'dark-content' : 'light-content'} />

        {app.screen === 'tools' ? (
          <ToolsScreen app={app} />
        ) : app.screen === 'pr' ? (
          <PRScreen app={app} />
        ) : app.screen === 'heatmap' ? (
          <MuscleHeatmapScreen app={app} />
        ) : app.screen === 'body' ? (
          <BodyMetricsScreen app={app} />
        ) : app.screen === 'achievements' ? (
          <AchievementsScreen app={app} />
        ) : app.screen === 'wrapped' ? (
          <WrappedScreen app={app} />
        ) : app.screen === 'ai_program' ? (
          <AIProgramScreen app={app} />
        ) : app.screen === 'social' ? (
          <SocialScreen app={app} />
        ) : app.screen === 'settings' ? (
          <SettingsScreen app={app} />
        ) : app.screen === 'paywall' ? (
          <PaywallScreen app={app} />
        ) : app.screen === 'about' ? (
          <AboutFeedbackScreen app={app} />
        ) : app.screen === 'goals' ? (
          <GoalsScreen app={app} />
        ) : app.screen === 'home' ? (
          <HomeScreen app={app} onOpenSpotlight={() => setSpotlightOpen(true)} />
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
              backgroundColor: palette.accent,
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
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flex: 1,
                minWidth: 0,
                marginRight: 10,
              }}
            >
              <Text style={{ fontSize: 18, marginRight: 10 }}>⚡</Text>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={{ color: palette.accentText, fontWeight: '900', fontSize: 14 }}
                  numberOfLines={1}
                >
                  Allenamento in corso
                </Text>
                <Text
                  style={{ color: palette.accentText, opacity: 0.85, fontSize: 12 }}
                  numberOfLines={1}
                >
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
              <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>Riprendi →</Text>
            </View>
          </Pressable>
        )}

        {/* #98 Prompt rilevamento automatico sessione incompleta all'avvio */}
        <Modal
          visible={app.showDraftResumeModal}
          transparent
          animationType="fade"
          onRequestClose={() => app.setShowDraftResumeModal(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.75)',
              justifyContent: 'center',
              padding: 18,
            }}
          >
            <View
              style={{
                backgroundColor: palette.surface,
                borderColor: palette.accent,
                borderWidth: 1.5,
                borderRadius: 18,
                padding: 20,
                maxWidth: 400,
                width: '100%',
                alignSelf: 'center',
              }}
            >
              <Text style={{ fontSize: 32, textAlign: 'center', marginBottom: 8 }}>⚡</Text>
              <Text
                style={{
                  color: palette.text,
                  fontSize: 18,
                  fontWeight: '800',
                  textAlign: 'center',
                }}
              >
                Hai un allenamento in corso
              </Text>
              <Text
                style={{
                  color: palette.muted,
                  fontSize: 13,
                  textAlign: 'center',
                  marginTop: 8,
                  marginBottom: 18,
                  lineHeight: 19,
                }}
              >
                «{app.workoutName}» ({app.exercises.length} esercizi). Vuoi riprenderlo da dove eri rimasto?
              </Text>
              <Pressable
                style={{
                  backgroundColor: palette.accent,
                  borderRadius: 12,
                  paddingVertical: 13,
                  alignItems: 'center',
                }}
                onPress={() => {
                  app.setShowDraftResumeModal(false);
                  app.setScreen('workout');
                }}
              >
                <Text style={{ color: palette.accentText, fontWeight: '900', fontSize: 14 }}>
                  Riprendi allenamento →
                </Text>
              </Pressable>
              <Pressable
                style={{
                  borderWidth: 1,
                  borderColor: palette.border,
                  borderRadius: 12,
                  paddingVertical: 11,
                  alignItems: 'center',
                  marginTop: 10,
                }}
                onPress={() => app.setShowDraftResumeModal(false)}
              >
                <Text style={{ color: palette.text, fontWeight: '700', fontSize: 13 }}>
                  Più tardi (tieni in background)
                </Text>
              </Pressable>
              <Pressable
                style={{ marginTop: 10, alignItems: 'center', paddingVertical: 6 }}
                onPress={app.discardDraftNow}
              >
                <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 12 }}>
                  Scarta bozza
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* #60 Ricerca Universale Spotlight */}
        <SpotlightModal
          visible={spotlightOpen}
          onClose={() => setSpotlightOpen(false)}
          app={app}
        />

        {/* #10 + #56 + #3 Schermata celebrativa post-allenamento con Poster PNG */}
        <SessionSummaryModal
          summary={app.lastSessionSummary}
          unit={app.preferences.unit}
          library={app.allExercises}
          muscleReport={app.adaptiveMuscleReport}
          onClose={() => app.setLastSessionSummary(null)}
          onShareToFeed={s => {
            void handlePublishSummaryToFeed(s);
          }}
        />

        {/* #4 Onboarding orientato agli obiettivi & Muscle Map Adattiva */}
        <GoalOnboardingModal
          visible={app.showGoalOnboarding}
          preferences={app.preferences}
          onSave={app.updatePreferences}
          onClose={() => app.setShowGoalOnboarding(false)}
        />

        {/* #54 Tutorial interattivo Onboarding */}
        <OnboardingModal
          visible={app.showOnboarding}
          onClose={() => {
            app.setShowOnboarding(false);
            app.updatePreferences({ onboardingDone: true });
          }}
        />
      </SafeAreaView>
    </ThemeContext.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider
      initialMetrics={initialWindowMetrics}
      style={{ flex: 1, backgroundColor: C.bg }}
    >
      <AppContent />
    </SafeAreaProvider>
  );
}
