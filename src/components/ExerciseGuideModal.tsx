import React from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getExerciseGuide } from '../data/exerciseGuides';
import { useTheme } from '../theme';
import type { LibraryExercise } from '../types';

export function ExerciseGuideModal({
  exercise,
  onClose,
}: {
  exercise: LibraryExercise | null;
  onClose: () => void;
}) {
  const { palette } = useTheme();
  if (!exercise) return null;

  const guide = getExerciseGuide(exercise.name, exercise.group);
  const muscles = exercise.muscles && exercise.muscles.length > 0 ? exercise.muscles : guide.muscles;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={localStyles.backdrop}>
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={localStyles.topRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 }}>
                GUIDA TECNICA · {exercise.group.toUpperCase()}
              </Text>
              <Text style={{ color: palette.text, fontSize: 19, fontWeight: '800', marginTop: 4 }}>
                {exercise.name}
              </Text>
              {exercise.equipment ? (
                <Text style={{ color: palette.muted, fontSize: 12, marginTop: 2 }}>
                  Attrezzatura: {exercise.equipment}
                  {exercise.defaultRestSeconds ? ` · Riposo consigliato: ${exercise.defaultRestSeconds}s` : ''}
                </Text>
              ) : null}
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 13 }}>Chiudi</Text>
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
            <View style={[localStyles.box, { backgroundColor: palette.light, borderColor: palette.border }]}>
              <Text style={[localStyles.boxLabel, { color: palette.accent }]}>1. POSIZIONE INIZIALE</Text>
              <Text style={[localStyles.boxText, { color: palette.text }]}>{guide.setup}</Text>
            </View>

            <View style={[localStyles.box, { backgroundColor: palette.light, borderColor: palette.border }]}>
              <Text style={[localStyles.boxLabel, { color: palette.accent }]}>2. ESECUZIONE</Text>
              <Text style={[localStyles.boxText, { color: palette.text }]}>{guide.movement}</Text>
            </View>

            <View style={[localStyles.box, { backgroundColor: palette.light, borderColor: palette.border }]}>
              <Text style={[localStyles.boxLabel, { color: palette.accent }]}>3. TRAIETTORIA & CONSIGLIO PRO</Text>
              <Text style={[localStyles.boxText, { color: palette.text }]}>{guide.trajectory}</Text>
              <Text style={[localStyles.boxText, { color: palette.muted, marginTop: 6 }]}>
                💡 {guide.tips}
              </Text>
            </View>

            <View style={[localStyles.box, { backgroundColor: palette.light, borderColor: palette.border }]}>
              <Text style={[localStyles.boxLabel, { color: palette.accent }]}>MUSCOLI COINVOLTI</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {muscles.map(m => (
                  <View
                    key={m}
                    style={{
                      backgroundColor: `${palette.accent}20`,
                      borderColor: palette.accent,
                      borderWidth: 1,
                      borderRadius: 14,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text style={{ color: palette.text, fontSize: 11, fontWeight: '700' }}>{m}</Text>
                  </View>
                ))}
              </View>
            </View>

            {exercise.mediaUrl ? (
              <Pressable
                style={[localStyles.linkBtn, { backgroundColor: palette.accent }]}
                onPress={() => {
                  void Linking.openURL(exercise.mediaUrl!);
                }}
              >
                <Text style={{ color: palette.accentText, fontWeight: '900', fontSize: 13 }}>
                  ▶ Apri GIF / Video dimostrativo
                </Text>
              </Pressable>
            ) : (
              <Pressable
                style={[localStyles.linkBtn, { borderColor: palette.accent, borderWidth: 1 }]}
                onPress={() => {
                  const q = encodeURIComponent(`${exercise.name} tecnica corretta esecuzione`);
                  void Linking.openURL(`https://www.youtube.com/results?search_query=${q}`);
                }}
              >
                <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 13 }}>
                  ▶ Cerca video dimostrativo
                </Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const localStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
    gap: 10,
  },
  box: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  boxLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 5,
  },
  boxText: {
    fontSize: 13,
    lineHeight: 19,
  },
  linkBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
});
