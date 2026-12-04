import React, { useState } from 'react';
import { Linking, ScrollView, Text, View, Pressable, TextInput } from 'react-native';
import { PremiumCard } from '../components/PremiumCard';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { styles } from '../styles';
import { C } from '../theme';

export function AccountScreen({ app }: { app: WorkoutApp }) {
  const { setScreen, cloud, isPremium, setIsPremium } = app;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(mode: 'signin' | 'signup') {
    if (busy) return;
    if (!email.includes('@')) {
      setMessage({ ok: false, text: 'Inserisci un indirizzo email valido.' });
      return;
    }
    if (password.length < 6) {
      setMessage({ ok: false, text: 'La password deve avere almeno 6 caratteri.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const result = mode === 'signin'
        ? await cloud.signIn(email, password)
        : await cloud.signUp(email, password);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) setPassword('');
    } finally {
      setBusy(false);
    }
  }

  async function removeAccount() {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await cloud.deleteAccount();
      if (!result.cancelled) setMessage({ ok: result.ok, text: result.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    if (busy) return;
    if (!email.includes('@')) {
      setMessage({ ok: false, text: 'Scrivi la tua email nel campo qui sopra, poi premi «Password dimenticata?».' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const result = await cloud.resetPassword(email);
      setMessage({ ok: result.ok, text: result.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveNewPassword() {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await cloud.updatePassword(newPassword);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) setNewPassword('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setScreen('home')}>
            <Text style={styles.back}>← Dashboard</Text>
          </Pressable>
          <Text style={styles.brandPro}>ACCOUNT</Text>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>CLOUD E SINCRONIZZAZIONE</Text>
          <Text style={styles.heading}>Il tuo account.</Text>
          <Text style={styles.subtitle}>
            Accedi per salvare gli allenamenti nel cloud e ritrovarli su tutti i tuoi dispositivi. L’app funziona anche senza account.
          </Text>
        </View>

        {!cloud.configured ? (
          <View style={styles.exerciseCard}>
            <Text style={styles.exerciseTitle}>Cloud non configurato</Text>
            <Text style={[styles.activityDate, { marginTop: 8 }]}>
              Mancano URL e chiave di Supabase nel file .env del progetto. Compilali, poi ferma Expo (Ctrl + C) e riavvialo con: npx expo start --web -c
            </Text>
          </View>
        ) : !cloud.authReady ? (
          <Text style={styles.empty}>Caricamento…</Text>
        ) : cloud.user ? (
          <>
            {cloud.passwordRecovery ? (
              <View style={styles.addExerciseCard}>
                <Text style={styles.eyebrow}>RECUPERO PASSWORD</Text>
                <Text style={styles.exerciseTitle}>Imposta una nuova password</Text>
                <Text style={[styles.label, { marginTop: 12 }]}>NUOVA PASSWORD</Text>
                <TextInput
                  style={styles.input}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Almeno 6 caratteri"
                  placeholderTextColor={C.muted}
                  secureTextEntry
                  autoCapitalize="none"
                />
                <Pressable
                  style={[styles.finishButton, { marginTop: 4 }, busy && styles.disabledButton]}
                  onPress={() => { void handleSaveNewPassword(); }}
                  disabled={busy}
                >
                  <Text style={styles.finishText}>{busy ? 'Salvataggio…' : 'Salva nuova password'}</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.exerciseCard}>
              <Text style={styles.label}>CONNESSO COME</Text>
              <Text style={styles.exerciseTitle}>{cloud.user.email}</Text>
              <Text style={[styles.activityDate, { marginTop: 10 }]}>{cloud.statusLabel}</Text>
              {cloud.syncError ? (
                <Text style={[styles.activityDate, { color: '#E58A8A' }]}>{cloud.syncError}</Text>
              ) : null}
              {!cloud.online ? (
                <Text style={[styles.activityDate, { color: '#E58A8A' }]}>
                  Sei offline: puoi continuare ad allenarti, tutto viene salvato sul dispositivo e inviato appena torna la connessione.
                </Text>
              ) : null}
            </View>

            {!isPremium ? (
              <PremiumCard
                title="Sincronizzazione sospesa"
                onSimulate={__DEV__ ? () => setIsPremium(true) : undefined}
              />
            ) : null}

            {cloud.conflictCount > 0 ? (
              <View style={styles.exerciseCard}>
                <Text style={styles.exerciseTitle}>
                  ⚠ {cloud.conflictCount}{' '}
                  {cloud.conflictCount === 1
                    ? 'conflitto di sincronizzazione archiviato'
                    : 'conflitti di sincronizzazione archiviati'}
                </Text>
                <Text style={[styles.activityDate, { marginTop: 8 }]}>
                  Una modifica più recente da un altro dispositivo ha vinto sul merge automatico. La tua versione locale è conservata nel backup JSON sotto «overwrittenVersions».
                </Text>
                <Pressable
                  style={[styles.secondaryButton, { marginTop: 10 }]}
                  onPress={() => {
                    void cloud.clearSavedConflicts();
                  }}
                >
                  <Text style={styles.secondaryButtonText}>
                    Segna conflitti come risolti
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <Pressable
              style={[styles.finishButton, (cloud.status === 'syncing' || !cloud.online || !isPremium) && styles.disabledButton]}
              onPress={() => { void cloud.syncNow(); }}
              disabled={cloud.status === 'syncing' || !cloud.online || !isPremium}
            >
              <Text style={styles.finishText}>Sincronizza ora</Text>
            </Pressable>
            <Pressable
              style={[styles.secondaryButton, { marginTop: 12 }]}
              onPress={() => { void cloud.signOut(); }}
            >
              <Text style={styles.secondaryButtonText}>Esci dall’account</Text>
            </Pressable>
            <Text style={[styles.activityDate, { marginTop: 16 }]}>
              Uscendo, i dati restano su questo dispositivo. Per cancellare anche i dati nel cloud usa «Cancella tutti i miei dati» nella sezione Dati.
            </Text>

            <Pressable
              style={[styles.secondaryButton, { marginTop: 24, borderColor: '#E58A8A' }, busy && styles.disabledButton]}
              onPress={() => { void removeAccount(); }}
              disabled={busy}
            >
              <Text style={[styles.secondaryButtonText, { color: '#E58A8A' }]}>Elimina il mio account</Text>
            </Pressable>
            {message ? (
              <Text style={[styles.activityDate, { color: message.ok ? C.accent : '#E58A8A', marginTop: 12 }]}>
                {message.text}
              </Text>
            ) : null}
          </>
        ) : !isPremium ? (
          <PremiumCard
            title="Il cloud è una funzione Premium"
            onSimulate={__DEV__ ? () => setIsPremium(true) : undefined}
          />
        ) : (
          <View style={styles.addExerciseCard}>
            <Text style={styles.label}>EMAIL</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="nome@esempio.it"
              placeholderTextColor={C.muted}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <Text style={styles.label}>PASSWORD</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Almeno 6 caratteri"
              placeholderTextColor={C.muted}
              secureTextEntry
              autoCapitalize="none"
            />

            {message ? (
              <Text style={[styles.activityDate, { color: message.ok ? C.accent : '#E58A8A', marginBottom: 12 }]}>
                {message.text}
              </Text>
            ) : null}

            <Pressable
              style={[styles.finishButton, { marginTop: 4 }, busy && styles.disabledButton]}
              onPress={() => { void submit('signin'); }}
              disabled={busy}
            >
              <Text style={styles.finishText}>{busy ? 'Attendi…' : 'Accedi'}</Text>
            </Pressable>
            <Pressable
              style={[styles.secondaryButton, { marginTop: 12 }]}
              onPress={() => { void submit('signup'); }}
              disabled={busy}
            >
              <Text style={styles.secondaryButtonText}>Crea un account</Text>
            </Pressable>

            {/* #91 Accesso rapido Google e Apple ID via Supabase OAuth */}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Pressable
                style={[styles.secondaryButton, { flex: 1, borderColor: C.border }]}
                onPress={async () => {
                  const res = await cloud.signInWithProvider('google');
                  setMessage({ ok: res.ok, text: res.message });
                }}
                disabled={busy}
              >
                <Text style={[styles.secondaryButtonText, { color: C.text }]}>
                  G · Google
                </Text>
              </Pressable>
              <Pressable
                style={[styles.secondaryButton, { flex: 1, borderColor: C.border }]}
                onPress={async () => {
                  const res = await cloud.signInWithProvider('apple');
                  setMessage({ ok: res.ok, text: res.message });
                }}
                disabled={busy}
              >
                <Text style={[styles.secondaryButtonText, { color: C.text }]}>
                   · Apple ID
                </Text>
              </Pressable>
            </View>
            <Pressable
              style={{ marginTop: 16, alignItems: 'center', paddingVertical: 6 }}
              onPress={() => { void handleForgotPassword(); }}
              disabled={busy}
            >
              <Text style={[styles.activityDate, { color: C.accent, fontWeight: '700' }]}>
                Password dimenticata?
              </Text>
            </Pressable>
          </View>
        )}
        <Pressable
          style={{ marginTop: 28, alignItems: 'center', paddingVertical: 8 }}
          onPress={() => { void Linking.openURL('https://lucaberardelli.github.io/workout-tracker-pro-legal/privacy'); }}
        >
          <Text style={[styles.activityDate, { textDecorationLine: 'underline' }]}>
            Informativa sulla privacy
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
