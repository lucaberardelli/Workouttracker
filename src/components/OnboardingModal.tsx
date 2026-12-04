import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

const STEPS = [
  {
    emoji: '📋',
    title: '1. Crea o genera la tua scheda',
    body: 'Usa il Generatore IA per creare un programma su misura oppure salva qualsiasi allenamento come scheda riutilizzabile (e condividila con QR code!).',
  },
  {
    emoji: '🏋️',
    title: '2. Aggiungi esercizi in un tap',
    body: 'Filtra per gruppo muscolare, consulta la tecnica (?) e imposta le soglie di recupero personalizzate per singolo esercizio.',
  },
  {
    emoji: '✅',
    title: '3. Registra serie, RPE e cedimento',
    body: 'Inserisci peso, ripetizioni, RPE, segna il cedimento (🔥) e tocca ✓ per avviare il timer recupero automatico con suono personalizzato.',
  },
  {
    emoji: '⚡',
    title: '4. Auto-incremento & Vista Trainer',
    body: 'L’app analizza la sessione precedente per suggerirti il prossimo carico ideale. Attiva la Vista Trainer per leggere a distanza.',
  },
  {
    emoji: '📈',
    title: '5. Analizza PR, Heatmap e Wrapped',
    body: 'Controlla il calendario annuale stile GitHub, sblocca le medaglie, esporta report PDF per il tuo PT e rivedi il tuo Wrapped annuale.',
  },
];

export function OnboardingModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const { palette } = useTheme();
  const current = STEPS[step];

  const handleClose = () => {
    setStep(0);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={localStyles.backdrop}>
        <View
          style={[
            localStyles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={localStyles.emoji}>{current.emoji}</Text>
          <Text style={[localStyles.stepTag, { color: palette.accent }]}>
            GUIDA RAPIDA · {step + 1} DI {STEPS.length}
          </Text>
          <Text style={[localStyles.title, { color: palette.text }]}>{current.title}</Text>
          <Text style={[localStyles.body, { color: palette.muted }]}>{current.body}</Text>

          <View style={localStyles.dots}>
            {STEPS.map((_, idx) => (
              <View
                key={idx}
                style={[
                  localStyles.dot,
                  {
                    backgroundColor: idx === step ? palette.accent : palette.border,
                    width: idx === step ? 20 : 8,
                  },
                ]}
              />
            ))}
          </View>

          <View style={localStyles.btnRow}>
            <Pressable
              onPress={handleClose}
              style={[localStyles.secBtn, { borderColor: palette.border }]}
            >
              <Text style={{ color: palette.muted, fontWeight: '700', fontSize: 13 }}>
                Salta
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (step < STEPS.length - 1) setStep(s => s + 1);
                else handleClose();
              }}
              style={[localStyles.priBtn, { backgroundColor: palette.accent }]}
            >
              <Text style={{ color: palette.accentText, fontWeight: '900', fontSize: 13 }}>
                {step < STEPS.length - 1 ? 'Avanti →' : 'Inizia!'}
              </Text>
            </Pressable>
          </View>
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
    padding: 18,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  emoji: {
    fontSize: 42,
    textAlign: 'center',
    marginBottom: 10,
  },
  stepTag: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 8,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 10,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 18,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  priBtn: {
    flex: 1.6,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
});
