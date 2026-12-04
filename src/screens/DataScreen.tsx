import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Stat } from '../components/Stat';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles } from '../styles';
import { C, useTheme } from '../theme';
import { exportProgressPdfReport } from '../utils/pdfReport';

export function DataScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const {
    preferences,
    exerciseStats,
    setScreen,
    sessions,
    customExercises,
    templates,
    bodyMetrics,
    exportData,
    importDataFromJson,
    deleteAllData,
    cloud,
    isPremium,
    setIsPremium,
  } = app;

  const [showPasteImport, setShowPasteImport] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [importing, setImporting] = useState(false);

  async function runImport(raw: string) {
    if (importing) return;
    setImporting(true);
    setImportStatus(null);
    try {
      const res = await importDataFromJson(raw);
      setImportStatus({ ok: res.ok, text: res.message });
      if (res.ok) {
        setPasteText('');
        setShowPasteImport(false);
      }
    } finally {
      setImporting(false);
    }
  }

  function openWebFilePicker() {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      setShowPasteImport(true);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        void runImport(text);
      };
      reader.readAsText(file);
    };
    input.click();
  }

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setScreen('home')} hitSlop={10}>
            <Text style={styles.back}>← Dashboard</Text>
          </Pressable>
          <Text style={styles.brandPro}>I TUOI DATI</Text>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>PRIVACY E BACKUP</Text>
          <Text style={styles.heading}>I tuoi dati.</Text>
          <Text style={styles.subtitle}>
            {cloud.user
              ? 'I dati sono salvati su questo dispositivo e nel cloud del tuo account.'
              : 'I dati sono salvati localmente su questo dispositivo (o browser). Esporta un backup JSON quando vuoi e reimportalo su qualsiasi dispositivo.'}
          </Text>
        </View>

        <View style={styles.grid}>
          <Stat label="Allenamenti" value={String(sessions.length)} unit="sessioni" />
          <Stat label="Schede" value={String(templates.length)} unit="salvate" />
          <Stat label="Esercizi custom" value={String(customExercises.length)} unit="creati" />
          <Stat label="Misure corporee" value={String(bodyMetrics.length)} unit="voci" />
        </View>

        {__DEV__ ? (
          <Pressable
            style={[styles.secondaryButton, { marginBottom: 12 }]}
            onPress={() => setIsPremium(!isPremium)}
          >
            <Text style={styles.secondaryButtonText}>
              Sviluppo · Pro {isPremium ? 'attivo' : 'disattivo'} (tocca per cambiare)
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          style={[styles.finishButton, { backgroundColor: palette.accent }]}
          onPress={() => {
            void exportData();
          }}
        >
          <Text style={[styles.finishText, { color: palette.accentText }]}>
            Esporta backup completo (JSON)
          </Text>
        </Pressable>

        {/* #23 Esportazione PDF dei progressi */}
        <Pressable
          style={[styles.secondaryButton, { marginTop: 12, borderColor: palette.accent }]}
          onPress={() => {
            void exportProgressPdfReport({
              sessions,
              exerciseStats,
              bodyMetrics,
              unit: preferences.unit,
            });
          }}
        >
          <Text style={[styles.secondaryButtonText, { color: palette.accent }]}>
            📄 Esporta Report Progressi (PDF / Stampa PT)
          </Text>
        </Pressable>

        <Pressable
          style={[styles.secondaryButton, { marginTop: 12 }]}
          onPress={openWebFilePicker}
          disabled={importing}
        >
          <Text style={styles.secondaryButtonText}>
            {importing
              ? 'Importazione in corso...'
              : Platform.OS === 'web'
              ? 'Importa backup da file (.json)'
              : 'Importa backup (JSON)'}
          </Text>
        </Pressable>

        {Platform.OS === 'web' ? (
          <Pressable
            style={{ alignItems: 'center', paddingVertical: 10 }}
            onPress={() => setShowPasteImport(v => !v)}
          >
            <Text style={[styles.activityDate, { color: C.accent, fontWeight: '700' }]}>
              {showPasteImport ? 'Nascondi incolla JSON' : 'Oppure incolla JSON manualmente'}
            </Text>
          </Pressable>
        ) : null}

        {showPasteImport ? (
          <View style={[styles.exerciseCard, { marginTop: 6 }]}>
            <Text style={styles.label}>INCOLLA CONTENUTO BACKUP JSON</Text>
            <TextInput
              style={[styles.input, { minHeight: 110, textAlignVertical: 'top', marginBottom: 12 }]}
              value={pasteText}
              onChangeText={setPasteText}
              placeholder='{"sessions": [...]}'
              placeholderTextColor={C.muted}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable
              style={[styles.finishButton, { marginTop: 0 }, importing && styles.disabledButton]}
              onPress={() => {
                void runImport(pasteText);
              }}
              disabled={importing}
            >
              <Text style={styles.finishText}>
                {importing ? 'Importazione...' : 'Conferma importazione'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {importStatus ? (
          <View
            style={[
              styles.exerciseCard,
              {
                marginTop: 12,
                borderColor: importStatus.ok ? C.accent : '#EF4444',
              },
            ]}
          >
            <Text
              style={[
                styles.activityDate,
                { color: importStatus.ok ? C.accent : '#EF4444', marginTop: 0, fontSize: 12 },
              ]}
            >
              {importStatus.ok ? '✓ ' : '⚠ '}
              {importStatus.text}
            </Text>
          </View>
        ) : null}

        <Pressable
          style={[styles.secondaryButton, { marginTop: 18, borderColor: '#E58A8A' }]}
          onPress={deleteAllData}
        >
          <Text style={[styles.secondaryButtonText, { color: '#E58A8A' }]}>
            Cancella tutti i miei dati
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
