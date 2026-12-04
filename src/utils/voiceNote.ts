import { Platform } from 'react-native';
import type { VoiceNote } from '../types';

export function isVoiceRecordingSupported(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  return Boolean(
    typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
  );
}

export type ActiveRecorder = {
  stop: () => Promise<VoiceNote | null>;
  cancel: () => void;
};

export async function startVoiceRecording(): Promise<ActiveRecorder | null> {
  if (!isVoiceRecordingSupported()) return null;

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : MediaRecorder.isTypeSupported('audio/mp4')
    ? 'audio/mp4'
    : '';
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  const startedAt = Date.now();

  recorder.ondataavailable = event => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.start();

  const cleanup = () => {
    stream.getTracks().forEach(track => track.stop());
  };

  return {
    cancel: () => {
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // noop
      }
      cleanup();
    },
    stop: () =>
      new Promise<VoiceNote | null>(resolve => {
        recorder.onstop = () => {
          cleanup();
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = () => {
            const dataUrl = typeof reader.result === 'string' ? reader.result : '';
            if (!dataUrl) {
              resolve(null);
              return;
            }
            const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
            resolve({
              id: `vn-${Date.now()}`,
              createdAt: new Date().toISOString(),
              durationSec,
              dataUrl,
            });
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        };
        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          } else {
            cleanup();
            resolve(null);
          }
        } catch {
          cleanup();
          resolve(null);
        }
      }),
  };
}

let activeAudio: HTMLAudioElement | null = null;

export function playVoiceNote(dataUrl: string, onEnd?: () => void): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
    const audio = new Audio(dataUrl);
    activeAudio = audio;
    audio.onended = () => {
      activeAudio = null;
      onEnd?.();
    };
    void audio.play();
  } catch {
    onEnd?.();
  }
}
