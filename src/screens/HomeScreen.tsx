import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Stat } from '../components/Stat';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { formatDuration, getSessionVolume } from '../logic/sessions';
import { styles } from '../styles';
import { useTheme } from '../theme';
import { formatVolume } from '../utils/units';

export function HomeScreen({
  app,
  onOpenSpotlight,
}: {
  app: WorkoutApp;
  onOpenSpotlight?: () => void;
}) {
  const { palette, fs } = useTheme();
  const {
    preferences,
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
    nextScheduledTemplate,
    dayStreak,
    weekStreak,
    badges,
    goals,
    adaptiveMuscleReport,
    t,
  } = app;

  const unit = preferences.unit;
  const hasActiveSession = exercises.length > 0 || startedAt !== null;
  const unlockedBadges = badges.filter(b => b.unlocked).length;

  // Allenamenti effettuati negli ultimi 7 giorni per il widget settimanale (#50)
  const weeklyDone = sessions.filter(
    s => Date.now() - new Date(s.date).getTime() <= 7 * 24 * 60 * 60 * 1000
  ).length;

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
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={styles.brand}>
            <View style={[styles.logo, { backgroundColor: palette.accent }]}>
              <Text style={[styles.logoText, { color: palette.accentText }]}>W</Text>
            </View>
            <View>
              <Text style={[styles.brandName, { color: palette.text }]}>WORKOUT TRACKER</Text>
              <Text style={[styles.brandPro, { color: palette.accent }]}>PRO</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {/* #60 Spotlight search */}
            {onOpenSpotlight ? (
              <Pressable
                style={[styles.avatar, { backgroundColor: palette.light }]}
                onPress={onOpenSpotlight}
                hitSlop={8}
                accessibilityLabel="Ricerca universale"
              >
                <Text style={{ fontSize: 16 }}>🔍</Text>
              </Pressable>
            ) : null}
            {/* #46 Impostazioni */}
            <Pressable
              style={[styles.avatar, { backgroundColor: palette.light }]}
              onPress={() => setScreen('settings')}
              hitSlop={8}
              accessibilityLabel="Impostazioni"
            >
              <Text style={{ fontSize: 16 }}>⚙️</Text>
            </Pressable>
            <Pressable
              style={[styles.avatar, { backgroundColor: palette.light }]}
              onPress={() => setScreen('account')}
              hitSlop={8}
              accessibilityLabel="Account"
            >
              <Text style={[styles.avatarText, { color: palette.text }]}>
                {cloud.user?.email ? cloud.user.email[0].toUpperCase() : 'U'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.greeting}>
          <Text style={[styles.eyebrow, { color: palette.accent }]}>LA TUA ATTIVITÀ</Text>
          <Text style={[styles.heading, { color: palette.text, fontSize: fs(31) }]}>
            {t('welcome')}
          </Text>
          <Text style={[styles.subtitle, { color: palette.muted }]}>{t('subtitle')}</Text>
          {cloud.user ? (
            <Text style={[styles.cloudLine, { color: palette.accent }]}>
              ☁ {cloud.statusLabel}
            </Text>
          ) : null}
        </View>

        {/* #50 Widget rapido Home: streak, obiettivo settimanale, badge */}
        <View
          style={{
            flexDirection: 'row',
            gap: 8,
            marginBottom: 18,
          }}
        >
          <View
            style={{
              flex: 1,
              minWidth: 0,
              backgroundColor: palette.surface,
              borderColor: palette.border,
              borderWidth: 1,
              borderRadius: 14,
              padding: 11,
            }}
          >
            <Text style={{ color: palette.muted, fontSize: 9, fontWeight: '800' }}>STREAK</Text>
            <Text style={{ color: palette.accent, fontSize: 16, fontWeight: '900', marginTop: 3 }}>
              🔥 {weekStreak}s · {dayStreak}g
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              minWidth: 0,
              backgroundColor: palette.surface,
              borderColor: palette.border,
              borderWidth: 1,
              borderRadius: 14,
              padding: 11,
            }}
          >
            <Text style={{ color: palette.muted, fontSize: 9, fontWeight: '800' }}>7 GIORNI</Text>
            <Text style={{ color: palette.text, fontSize: 16, fontWeight: '900', marginTop: 3 }}>
              {weeklyDone}/{preferences.weeklyGoalDays} sedute
            </Text>
          </View>
          <Pressable
            onPress={() => setScreen('achievements')}
            style={{
              flex: 1,
              minWidth: 0,
              backgroundColor: palette.surface,
              borderColor: palette.border,
              borderWidth: 1,
              borderRadius: 14,
              padding: 11,
            }}
          >
            <Text style={{ color: palette.muted, fontSize: 9, fontWeight: '800' }}>MEDAGLIE</Text>
            <Text style={{ color: palette.text, fontSize: 16, fontWeight: '900', marginTop: 3 }}>
              🏅 {unlockedBadges}/{badges.length}
            </Text>
          </Pressable>
        </View>

        {/* Pill adattiva Muscle Map coerente con obiettivo e frequenza settimanale (#4) */}
        <Pressable
          onPress={() => setScreen('heatmap')}
          style={{
            backgroundColor: `${adaptiveMuscleReport.accentColor}16`,
            borderColor: adaptiveMuscleReport.accentColor,
            borderWidth: 1,
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 11,
            marginBottom: 16,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{
                color: adaptiveMuscleReport.accentColor,
                fontSize: 12,
                fontWeight: '900',
              }}
              numberOfLines={1}
            >
              🔥 {adaptiveMuscleReport.headline}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 11, marginTop: 2 }} numberOfLines={1}>
              {adaptiveMuscleReport.workoutsInPeriod}/{adaptiveMuscleReport.targetWorkoutsInPeriod}{' '}
              sedute · Piano {adaptiveMuscleReport.weeklyGoalDays}×/sett · Apri Muscle Map
            </Text>
          </View>
          <Text style={{ color: adaptiveMuscleReport.accentColor, fontWeight: '800', fontSize: 13 }}>
            →
          </Text>
        </Pressable>

        {/* #55 Pulsante Quick Start intelligente */}
        {!hasActiveSession && nextScheduledTemplate ? (
          <Pressable
            style={[
              styles.startButton,
              { backgroundColor: palette.accent, marginBottom: 12 },
              !storageReady && styles.disabledButton,
            ]}
            onPress={() => startWorkoutFromTemplate(nextScheduledTemplate.template)}
            disabled={!storageReady}
          >
            <View style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
              <Text style={[styles.startEyebrow, { color: palette.accentText, opacity: 0.78 }]}>
                ⚡ {nextScheduledTemplate.reason.toUpperCase()}
              </Text>
              <Text
                style={[styles.startTitle, { color: palette.accentText }]}
                numberOfLines={1}
              >
                {nextScheduledTemplate.template.name}
              </Text>
              <Text style={[styles.startSubtitle, { color: palette.accentText, opacity: 0.85 }]}>
                {nextScheduledTemplate.template.exercises.length} esercizi · Tocca per iniziare subito
              </Text>
            </View>
            <Text style={[styles.plus, { color: palette.accentText }]}>▶</Text>
          </Pressable>
        ) : null}

        <Pressable
          style={[
            styles.startButton,
            {
              backgroundColor:
                !hasActiveSession && nextScheduledTemplate ? palette.surface : palette.accent,
              borderWidth: !hasActiveSession && nextScheduledTemplate ? 1 : 0,
              borderColor: palette.accent,
            },
            !storageReady && styles.disabledButton,
          ]}
          onPress={hasActiveSession ? () => setScreen('workout') : startWorkout}
          disabled={!storageReady}
        >
          <View style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
            <Text
              style={[
                styles.startEyebrow,
                {
                  color:
                    !hasActiveSession && nextScheduledTemplate
                      ? palette.accent
                      : palette.accentText,
                  opacity: 0.82,
                },
              ]}
            >
              {!storageReady
                ? 'CARICAMENTO IN CORSO'
                : hasActiveSession
                ? 'SESSIONE IN CORSO'
                : 'ALLENAMENTO LIBERO'}
            </Text>
            <Text
              style={[
                styles.startTitle,
                {
                  color:
                    !hasActiveSession && nextScheduledTemplate
                      ? palette.text
                      : palette.accentText,
                },
              ]}
            >
              {hasActiveSession ? t('resumeWorkout') : t('newWorkout')}
            </Text>
            <Text
              style={[
                styles.startSubtitle,
                {
                  color:
                    !hasActiveSession && nextScheduledTemplate
                      ? palette.muted
                      : palette.accentText,
                  opacity: 0.85,
                },
              ]}
            >
              {hasActiveSession
                ? `${exercises.length} esercizi in bozza salvata`
                : 'Registra esercizi, serie, RPE e progressi'}
            </Text>
          </View>
          <Text
            style={[
              styles.plus,
              {
                color:
                  !hasActiveSession && nextScheduledTemplate
                    ? palette.accent
                    : palette.accentText,
              },
            ]}
          >
            {hasActiveSession ? '→' : '+'}
          </Text>
        </Pressable>

        <Text style={[styles.sectionTitle, { color: palette.text }]}>{t('overview')}</Text>
        <View style={styles.grid}>
          <Stat label="Allenamenti" value={String(sessions.length)} unit="sessioni" />
          <Stat label="Media serie" value={avgSets} unit="per seduta" />
          <Stat label="Tempo totale" value={String(totalMinutes)} unit="min" />
          <Stat label="Record personali" value={String(recordCount)} unit="esercizi" />
        </View>

        {templates.length > 0 ? (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>Le tue schede</Text>
              <Pressable onPress={() => setScreen('templates')} hitSlop={8}>
                <Text style={[styles.mutedSmall, { color: palette.muted }]}>GESTISCI →</Text>
              </Pressable>
            </View>
            <View style={styles.menuGrid}>
              {templates.slice(0, 4).map(tpl => (
                <Pressable
                  key={tpl.id}
                  style={[
                    styles.menuCard,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                  onPress={() => startWorkoutFromTemplate(tpl)}
                >
                  <Text style={[styles.menuTitle, { color: palette.text }]} numberOfLines={1}>
                    {tpl.name}
                  </Text>
                  <Text style={[styles.menuSub, { color: palette.muted }]}>
                    {tpl.exercises.length} esercizi · Tocca per avviare
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Strumenti & Moduli Pro
          </Text>
        </View>
        <View style={styles.menuGrid}>
          {(
            [
              { key: 'goals', icon: '🎯', title: 'Roadmap & ETA', sub: `${goals.length} obiettivi PR` },
              { key: 'heatmap', icon: '🔥', title: 'Mappa Muscoli', sub: 'Adattiva al target' },
              { key: 'ai_program', icon: '🤖', title: 'Generatore IA', sub: 'Schede su misura' },
              { key: 'pr', icon: '🏆', title: 'Record (PR)', sub: 'Pesi & corpo libero' },
              { key: 'stats', icon: '📈', title: 'Statistiche & PDF', sub: 'Grafici e calendario' },
              { key: 'achievements', icon: '🏅', title: 'Medaglie', sub: `${unlockedBadges}/${badges.length} traguardi` },
              { key: 'wrapped', icon: '✨', title: 'Wrapped Annuale', sub: 'Il tuo anno in cifre' },
              { key: 'tools', icon: '🛠️', title: '1RM, Dischi & HIIT', sub: 'Tabata e calcolatori' },
              { key: 'body', icon: '📏', title: 'Misure Corporee', sub: 'Peso, vita, braccia' },
              { key: 'templates', icon: '📋', title: 'Schede & QR', sub: 'Programmi e condivisione' },
              { key: 'library', icon: '🏋️', title: 'Libreria Esercizi', sub: 'Guide, custom e riposi' },
              { key: 'social', icon: '👥', title: 'Community & Sfide', sub: 'Feed amici e classifiche' },
              { key: 'data', icon: '💾', title: 'Backup & Report', sub: 'JSON, PDF e import' },
              { key: 'account', icon: '☁️', title: 'Account Cloud', sub: 'Supabase e conflitti' },
              { key: 'paywall', icon: '💎', title: 'Piano Pro', sub: 'Trial 14gg e vantaggi' },
              { key: 'settings', icon: '⚙️', title: 'Impostazioni', sub: `Tema, ${unit}, lingua` },
              { key: 'about', icon: '💬', title: 'Chi Siamo & Bug', sub: 'Filosofia e feedback' },
            ] as const
          ).map(item => (
            <Pressable
              key={item.key}
              style={[
                styles.menuCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              onPress={() => {
                setSelectedStatName(null);
                setScreen(item.key);
              }}
            >
              <Text style={{ fontSize: 18, marginBottom: 5 }}>{item.icon}</Text>
              <Text style={[styles.menuTitle, { color: palette.text }]}>{item.title}</Text>
              <Text style={[styles.menuSub, { color: palette.muted }]}>{item.sub}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            {t('recentActivity')}
          </Text>
          <Pressable onPress={() => setScreen('history')} hitSlop={8}>
            <Text style={[styles.mutedSmall, { color: palette.muted }]}>{t('seeAll')}</Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.list,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {sessions.length === 0 ? (
            <Text style={[styles.empty, { color: palette.muted }]}>
              I tuoi allenamenti completati appariranno qui.
            </Text>
          ) : (
            sessions.slice(0, 10).map(session => {
              const setCount = session.exercises.reduce(
                (n, ex) => n + ex.sets.length,
                0
              );
              const date = new Date(session.date).toLocaleDateString('it-IT');
              const volumeKg = Math.round(getSessionVolume(session));

              return (
                <Pressable
                  key={session.id}
                  style={[styles.recentItem, { borderBottomColor: palette.border }]}
                  onPress={() => openSession(session.id)}
                >
                  <Text style={[styles.activityIcon, { color: palette.accent }]}>↗</Text>
                  <View style={styles.activityInfo}>
                    <Text style={[styles.activityName, { color: palette.text }]}>
                      {session.name}
                    </Text>
                    <Text style={[styles.activityDate, { color: palette.muted }]}>
                      {date} · {session.exercises.length} esercizi · {setCount} serie
                    </Text>
                  </View>
                  <View style={styles.activityRight}>
                    <Text style={[styles.activityVolume, { color: palette.text }]}>
                      {formatVolume(volumeKg, unit)}
                    </Text>
                    <Text style={[styles.activityUnit, { color: palette.muted }]}>
                      {formatDuration(session.durationSeconds)}
                    </Text>
                    <Text style={[styles.activityDate, { color: palette.muted }]}>APRI →</Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

        <Text style={[styles.footer, { color: palette.muted }]}>
          WORKOUT TRACKER PRO · VERSIONE 2.0
        </Text>
      </View>
    </ScrollView>
  );
}
