import { Platform, Vibration } from 'react-native';
import type { SoundPreset } from '../types';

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

export function primeTimerAudio(): void {
  try {
    const ctx = getWebAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // Ignora errori se il browser blocca l'audio
  }
}

export type HapticKind = 'select' | 'setComplete' | 'timerDone' | 'pr' | 'warning';

export function triggerHaptic(kind: HapticKind, enabled = true): void {
  if (!enabled) return;
  const patternMap: Record<HapticKind, number[]> = {
    select: [15],
    setComplete: [35],
    timerDone: [0, 180, 90, 180],
    pr: [0, 80, 60, 80, 60, 180],
    warning: [0, 120, 60, 120],
  };

  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(patternMap[kind]);
      }
    } catch {
      // iOS Safari non espone navigator.vibrate
    }
    return;
  }

  try {
    if (kind === 'select' || kind === 'setComplete') {
      Vibration.vibrate(patternMap[kind][0]);
    } else {
      Vibration.vibrate(patternMap[kind]);
    }
  } catch {
    // Ignora se non disponibile
  }
}

export function playTonePattern(preset: SoundPreset): void {
  if (preset === 'vibration') return;
  if (Platform.OS !== 'web') return;

  try {
    const ctx = getWebAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;

    if (preset === 'gong') {
      // Suono profondo stile gong con armoniche e decadimento lungo
      [220, 330, 440].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(i === 0 ? 0.28 : 0.12, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.4);
      });
      return;
    }

    if (preset === 'digital') {
      // Doppio impulso digitale ad onda quadra morbida
      [1046.5, 1046.5, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.11;
        const end = start + 0.09;
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, end);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(end + 0.02);
      });
      return;
    }

    // Default: 'beep' professionale (triade ascendente pulita)
    [880, 1108.73, 1318.51].forEach((freq, idx) => {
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
  } catch {
    // Fallback silenzioso
  }
}

export function notifyRestFinished(title: string, body: string, enabled: boolean): void {
  if (!enabled || Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/icon-192.png' });
    }
  } catch {
    // Ignora se bloccato
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    const res = await Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

export function playRestFinishedAlert(
  preset: SoundPreset = 'beep',
  hapticsEnabled = true,
  liveNotificationsEnabled = false
): void {
  playTonePattern(preset);
  triggerHaptic('timerDone', hapticsEnabled);
  notifyRestFinished(
    'Workout Tracker Pro',
    'Recupero terminato! Pronto per la prossima serie.',
    liveNotificationsEnabled
  );
}
