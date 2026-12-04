import { Platform, Vibration } from 'react-native';

type AudioCtxCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

function getWebAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioCtxCtor;
    webkitAudioContext?: AudioCtxCtor;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  return sharedCtx;
}

// Sblocca l'AudioContext su iOS Safari al primo tap dell'utente (es. avvio timer).
export function primeTimerAudio(): void {
  try {
    const ctx = getWebAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // Ignora errori se il browser blocca l'audio.
  }
}

export function playRestFinishedAlert(): void {
  if (Platform.OS === 'web') {
    try {
      const ctx = getWebAudioContext();
      if (ctx) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const now = ctx.currentTime;
        const notes = [880, 1108.73, 1318.51]; // La5 -> Do#6 -> Mi6
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const start = now + idx * 0.14;
          const end = start + 0.16;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, end);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(end + 0.02);
        });
      }
    } catch {
      // Fallback silenzioso
    }
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([180, 100, 180]);
      }
    } catch {
      // Ignora su iOS Safari dove navigator.vibrate non è supportato
    }
    return;
  }

  try {
    Vibration.vibrate([0, 200, 120, 200]);
  } catch {
    // Ignora se non disponibile
  }
}
