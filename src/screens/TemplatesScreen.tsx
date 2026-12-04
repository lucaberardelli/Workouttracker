import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import type { WorkoutTemplate } from '../types';
import { Alert } from '../utils/alert';
import { shareViaWhatsApp } from '../utils/pdfReport';
import {
  buildVisualQrMatrix,
  decodeTemplateShareCode,
  encodeTemplateShareCode,
} from '../utils/qrcode';

export function TemplatesScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const {
    setScreen,
    templates,
    startWorkout,
    startFromTemplate,
    deleteTemplate,
    addTemplateDirect,
  } = app;

  const [qrTemplate, setQrTemplate] = useState<WorkoutTemplate | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importCode, setImportCode] = useState('');

  const qrCodeString = qrTemplate ? encodeTemplateShareCode(qrTemplate) : '';
  const qrMatrix = qrCodeString ? buildVisualQrMatrix(qrCodeString) : [];

  const handleImportCode = async () => {
    const decoded = decodeTemplateShareCode(importCode);
    if (!decoded) {
      Alert.alert(
        'Codice non valido',
        'Incolla un codice scheda valido che inizia con WTP1: (generato dalla condivisione QR).'
      );
      return;
    }
    const ok = await addTemplateDirect(decoded.name, decoded.exercises);
    if (ok) {
      setImportCode('');
      setShowImport(false);
      Alert.alert(
        'Scheda importata!',
        `«${decoded.name}» (${decoded.exercises.length} esercizi) è pronta nelle tue Schede.`
      );
    }
  };

  return (
    <ScrollView
      contentContainerStyle={appStyles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>← Dashboard</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>SCHEDE & QR</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>IL TUO PROGRAMMA</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>Schede.</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Avvia subito un programma, condividilo con QR Code (#38) oppure generalo con l’IA.
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <Pressable
            style={[appStyles.secondaryButton, { flex: 1, borderColor: palette.accent }]}
            onPress={startWorkout}
          >
            <Text style={[appStyles.secondaryButtonText, { color: palette.accent }]}>
              + Nuova manuale
            </Text>
          </Pressable>
          <Pressable
            style={[appStyles.secondaryButton, { flex: 1, borderColor: palette.accent }]}
            onPress={() => setScreen('ai_program')}
          >
            <Text style={[appStyles.secondaryButtonText, { color: palette.accent }]}>
              🤖 Genera con IA
            </Text>
          </Pressable>
        </View>

        <Pressable
          style={[
            appStyles.secondaryButton,
            { marginBottom: 16, borderColor: palette.border },
          ]}
          onPress={() => setShowImport(v => !v)}
        >
          <Text style={[appStyles.secondaryButtonText, { color: palette.text }]}>
            📷 Importa scheda da QR / Codice condiviso
          </Text>
        </Pressable>

        {showImport ? (
          <View
            style={[
              appStyles.exerciseCard,
              { backgroundColor: palette.surface, borderColor: palette.accent },
            ]}
          >
            <Text style={[appStyles.label, { color: palette.muted }]}>
              INCOLLA CODICE QR SCHEDA (WTP1:...)
            </Text>
            <TextInput
              style={[
                appStyles.input,
                {
                  backgroundColor: palette.light,
                  borderColor: palette.border,
                  color: palette.text,
                  marginBottom: 10,
                },
              ]}
              value={importCode}
              onChangeText={setImportCode}
              placeholder="WTP1:eyJuIjoi..."
              placeholderTextColor={palette.muted}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable
              style={[appStyles.finishButton, { marginTop: 0, backgroundColor: palette.accent }]}
              onPress={() => {
                void handleImportCode();
              }}
            >
              <Text style={[appStyles.finishText, { color: palette.accentText }]}>
                Importa scheda
              </Text>
            </Pressable>
          </View>
        ) : null}

        {templates.length === 0 ? (
          <Text style={[appStyles.empty, { color: palette.muted }]}>
            Non hai ancora nessuna scheda. Creane una o usa il Generatore IA!
          </Text>
        ) : (
          templates.map(t => (
            <View
              key={t.id}
              style={[
                appStyles.exerciseCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[appStyles.exerciseTitle, { color: palette.text }]}>{t.name}</Text>
              <Text style={[appStyles.activityDate, { color: palette.muted, marginBottom: 12 }]}>
                {t.exercises.map(e => `${e.name} (${e.sets} serie)`).join(' · ')}
              </Text>
              <Pressable
                style={[
                  appStyles.finishButton,
                  { marginTop: 4, padding: 13, backgroundColor: palette.accent },
                ]}
                onPress={() => startFromTemplate(t)}
              >
                <Text style={[appStyles.finishText, { color: palette.accentText }]}>
                  Avvia allenamento
                </Text>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <Pressable
                  style={[
                    appStyles.secondaryButton,
                    { flex: 1, borderColor: palette.border },
                  ]}
                  onPress={() => setQrTemplate(t)}
                >
                  <Text style={[appStyles.secondaryButtonText, { color: palette.text }]}>
                    📱 Condividi QR
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    appStyles.secondaryButton,
                    { flex: 1, borderColor: '#E58A8A' },
                  ]}
                  onPress={() => deleteTemplate(t.id)}
                >
                  <Text style={[appStyles.secondaryButtonText, { color: '#E58A8A' }]}>
                    Elimina
                  </Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Modale QR Code scheda (#38) */}
      <Modal
        visible={Boolean(qrTemplate)}
        transparent
        animationType="fade"
        onRequestClose={() => setQrTemplate(null)}
      >
        <View style={localStyles.backdrop}>
          <View
            style={[
              localStyles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.4 }}>
              CONDIVIDI SCHEDA · QR CODE
            </Text>
            <Text style={{ color: palette.text, fontSize: 18, fontWeight: '800', marginTop: 4 }}>
              {qrTemplate?.name}
            </Text>

            <View style={localStyles.qrFrame}>
              {qrMatrix.map((row, rIdx) => (
                <View key={rIdx} style={{ flexDirection: 'row' }}>
                  {row.map((on, cIdx) => (
                    <View
                      key={cIdx}
                      style={{
                        width: 8,
                        height: 8,
                        backgroundColor: on ? '#09090B' : '#FFFFFF',
                      }}
                    />
                  ))}
                </View>
              ))}
            </View>

            <Text
              style={{
                color: palette.muted,
                fontSize: 10,
                textAlign: 'center',
                marginBottom: 10,
              }}
              numberOfLines={2}
              selectable
            >
              {qrCodeString}
            </Text>

            <Pressable
              style={[localStyles.btn, { backgroundColor: '#25D366' }]}
              onPress={() => {
                void shareViaWhatsApp(
                  `📋 Ti condivido la mia scheda *${qrTemplate?.name}* per Workout Tracker Pro!\nImportala in Schede → Importa da QR:\n\n${qrCodeString}`
                );
              }}
            >
              <Text style={{ color: '#052E16', fontWeight: '900', fontSize: 13 }}>
                📲 Invia codice via WhatsApp
              </Text>
            </Pressable>

            <Pressable
              style={[localStyles.btn, { backgroundColor: palette.light, marginTop: 8 }]}
              onPress={() => {
                void Share.share({ message: qrCodeString, title: qrTemplate?.name });
              }}
            >
              <Text style={{ color: palette.text, fontWeight: '700', fontSize: 13 }}>
                Condividi codice
              </Text>
            </Pressable>

            <Pressable
              style={{ marginTop: 12, alignItems: 'center', paddingVertical: 6 }}
              onPress={() => setQrTemplate(null)}
            >
              <Text style={{ color: palette.accent, fontWeight: '800', fontSize: 13 }}>
                Chiudi
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    alignItems: 'center',
  },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    marginVertical: 16,
  },
  btn: {
    width: '100%',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
});
