import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { useTheme } from '../theme';
import { formatWeight } from '../utils/units';

export function SpotlightModal({
  visible,
  onClose,
  app,
}: {
  visible: boolean;
  onClose: () => void;
  app: WorkoutApp;
}) {
  const [query, setQuery] = useState('');
  const { palette } = useTheme();
  const unit = app.preferences.unit;
  const q = query.trim().toLocaleLowerCase('it-IT');

  const results = useMemo(() => {
    if (!q) {
      return {
        sessions: app.sessions.slice(0, 3),
        templates: app.templates.slice(0, 3),
        exercises: app.allExercises.slice(0, 5),
        prs: app.exerciseStats.filter(s => s.maxWeight > 0).slice(0, 3),
      };
    }
    return {
      sessions: app.sessions
        .filter(
          s =>
            s.name.toLocaleLowerCase('it-IT').includes(q) ||
            s.exercises.some(e => e.name.toLocaleLowerCase('it-IT').includes(q))
        )
        .slice(0, 5),
      templates: app.templates
        .filter(
          t =>
            t.name.toLocaleLowerCase('it-IT').includes(q) ||
            t.exercises.some(e => e.name.toLocaleLowerCase('it-IT').includes(q))
        )
        .slice(0, 5),
      exercises: app.allExercises
        .filter(
          e =>
            e.name.toLocaleLowerCase('it-IT').includes(q) ||
            e.group.toLocaleLowerCase('it-IT').includes(q)
        )
        .slice(0, 6),
      prs: app.exerciseStats
        .filter(s => s.maxWeight > 0 && s.name.toLocaleLowerCase('it-IT').includes(q))
        .slice(0, 5),
    };
  }, [q, app.sessions, app.templates, app.allExercises, app.exerciseStats]);

  const closeAndReset = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={closeAndReset}>
      <View style={localStyles.backdrop}>
        <View
          style={[
            localStyles.sheet,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={localStyles.topRow}>
            <Text style={[localStyles.title, { color: palette.text }]}>
              🔍 Ricerca Universale
            </Text>
            <Pressable onPress={closeAndReset} hitSlop={10}>
              <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 13 }}>
                Chiudi
              </Text>
            </Pressable>
          </View>

          <TextInput
            style={[
              localStyles.input,
              {
                backgroundColor: palette.light,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            value={query}
            onChangeText={setQuery}
            placeholder={app.t('searchPlaceholder')}
            placeholderTextColor={palette.muted}
            autoFocus
            autoCapitalize="none"
          />

          <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
            {results.templates.length > 0 ? (
              <View style={localStyles.section}>
                <Text style={[localStyles.sectionTitle, { color: palette.muted }]}>
                  SCHEDE
                </Text>
                {results.templates.map(t => (
                  <Pressable
                    key={t.id}
                    style={[localStyles.item, { borderBottomColor: palette.border }]}
                    onPress={() => {
                      app.startWorkoutFromTemplate(t);
                      closeAndReset();
                    }}
                  >
                    <Text style={[localStyles.itemTitle, { color: palette.text }]}>
                      📋 {t.name}
                    </Text>
                    <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '700' }}>
                      Avvia →
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {results.prs.length > 0 ? (
              <View style={localStyles.section}>
                <Text style={[localStyles.sectionTitle, { color: palette.muted }]}>
                  RECORD PERSONALI (PR)
                </Text>
                {results.prs.map(pr => (
                  <Pressable
                    key={pr.name}
                    style={[localStyles.item, { borderBottomColor: palette.border }]}
                    onPress={() => {
                      app.setSelectedStatName(pr.name);
                      app.setScreen('stats');
                      closeAndReset();
                    }}
                  >
                    <Text style={[localStyles.itemTitle, { color: palette.text }]}>
                      🏆 {pr.name}
                    </Text>
                    <Text style={{ color: palette.accent, fontSize: 12, fontWeight: '800' }}>
                      {formatWeight(pr.maxWeight, unit)} × {pr.maxWeightReps}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {results.sessions.length > 0 ? (
              <View style={localStyles.section}>
                <Text style={[localStyles.sectionTitle, { color: palette.muted }]}>
                  SESSIONI PASSATE
                </Text>
                {results.sessions.map(s => (
                  <Pressable
                    key={s.id}
                    style={[localStyles.item, { borderBottomColor: palette.border }]}
                    onPress={() => {
                      app.openSession(s.id);
                      closeAndReset();
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[localStyles.itemTitle, { color: palette.text }]} numberOfLines={1}>
                        🗓️ {s.name}
                      </Text>
                      <Text style={{ color: palette.muted, fontSize: 11 }}>
                        {new Date(s.date).toLocaleDateString('it-IT')} · {s.exercises.length} es.
                      </Text>
                    </View>
                    <Text style={{ color: palette.muted, fontSize: 11, fontWeight: '700' }}>
                      Apri →
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {results.exercises.length > 0 ? (
              <View style={localStyles.section}>
                <Text style={[localStyles.sectionTitle, { color: palette.muted }]}>
                  ESERCIZI LIBRERIA
                </Text>
                {results.exercises.map(ex => (
                  <Pressable
                    key={`${ex.group}-${ex.name}`}
                    style={[localStyles.item, { borderBottomColor: palette.border }]}
                    onPress={() => {
                      app.setLibSearch(ex.name);
                      app.setScreen('library');
                      closeAndReset();
                    }}
                  >
                    <Text style={[localStyles.itemTitle, { color: palette.text }]}>
                      🏋️ {ex.name}
                    </Text>
                    <Text style={{ color: palette.muted, fontSize: 11 }}>{ex.group}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {results.sessions.length === 0 &&
            results.templates.length === 0 &&
            results.exercises.length === 0 &&
            results.prs.length === 0 ? (
              <Text style={{ color: palette.muted, textAlign: 'center', paddingVertical: 24 }}>
                Nessun risultato per «{query}».
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const localStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 16,
  },
  sheet: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    marginBottom: 12,
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 6,
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
});
