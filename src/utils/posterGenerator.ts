import { Platform, Share } from 'react-native';
import type { AdaptiveMuscleReport } from '../logic/adaptiveMuscleMap';
import { summarizeSessionBodyweight } from '../logic/bodyweight';
import { formatDuration, getSessionVolume } from '../logic/sessions';
import type { ThemePalette } from '../theme';
import type { LibraryExercise, NewPRRecord, WeightUnit, WorkoutSession } from '../types';
import { formatVolume, formatWeight } from './units';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawMuscleSilhouette(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  isFront: boolean,
  colors: Record<string, string>,
  muted: string,
  text: string
) {
  // Etichetta vista
  ctx.fillStyle = muted;
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isFront ? 'FRONTE' : 'RETRO', centerX, topY);

  const headY = topY + 26;
  // Testa
  ctx.fillStyle = '#27272A';
  ctx.beginPath();
  ctx.arc(centerX, headY + 28, 28, 0, Math.PI * 2);
  ctx.fill();

  const torsoY = headY + 70;
  const torsoW = 148;
  const armW = 36;
  const armGap = 12;

  // Braccia sx e dx
  ctx.fillStyle = colors.Braccia || '#27272A';
  roundRect(ctx, centerX - torsoW / 2 - armGap - armW, torsoY + 12, armW, 160, 18);
  ctx.fill();
  roundRect(ctx, centerX + torsoW / 2 + armGap, torsoY + 12, armW, 160, 18);
  ctx.fill();

  // Spalle
  ctx.fillStyle = colors.Spalle || '#27272A';
  roundRect(ctx, centerX - torsoW / 2, torsoY, torsoW, 44, 14);
  ctx.fill();

  if (isFront) {
    // Petto
    ctx.fillStyle = colors.Petto || '#27272A';
    roundRect(ctx, centerX - torsoW / 2, torsoY + 52, torsoW, 64, 14);
    ctx.fill();
    // Core
    ctx.fillStyle = colors.Core || '#27272A';
    roundRect(ctx, centerX - torsoW / 2 + 8, torsoY + 124, torsoW - 16, 62, 14);
    ctx.fill();
  } else {
    // Dorso
    ctx.fillStyle = colors.Dorso || '#27272A';
    roundRect(ctx, centerX - torsoW / 2, torsoY + 52, torsoW, 134, 16);
    ctx.fill();
  }

  // Gambe
  const legsY = torsoY + 200;
  ctx.fillStyle = colors.Gambe || '#27272A';
  roundRect(ctx, centerX - 66, legsY, 58, 152, 20);
  ctx.fill();
  roundRect(ctx, centerX + 8, legsY, 58, 152, 20);
  ctx.fill();

  // Piccole label interne leggibili
  ctx.fillStyle = text;
  ctx.font = '800 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('SPALLE', centerX, torsoY + 29);
  if (isFront) {
    ctx.fillText('PETTO', centerX, torsoY + 91);
    ctx.fillText('CORE', centerX, torsoY + 162);
  } else {
    ctx.fillText('DORSO', centerX, torsoY + 126);
  }
}

export async function generateAndShareWorkoutPosterPng(params: {
  session: WorkoutSession;
  palette: ThemePalette;
  unit: WeightUnit;
  library: LibraryExercise[];
  muscleReport: AdaptiveMuscleReport;
  newPRs?: NewPRRecord[];
}): Promise<{ ok: boolean; method: 'share' | 'download' | 'text'; message: string }> {
  const { session, palette, unit, library, muscleReport, newPRs = [] } = params;
  const totalSets = session.exercises.reduce((n, ex) => n + ex.sets.length, 0);
  const volumeKg = Math.round(getSessionVolume(session));
  const bw = summarizeSessionBodyweight(session, library);
  const dateStr = new Date(session.date).toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    const fallback = [
      `🏋️ ${session.name} (${dateStr})`,
      `⏱️ ${formatDuration(session.durationSeconds)} · ✅ ${totalSets} serie · ⚖️ ${formatVolume(volumeKg, unit)}`,
      bw.bodyweightReps > 0 ? `🤸 Corpo libero: ${bw.bodyweightReps} reps` : null,
      newPRs.length > 0
        ? `🏆 PR: ${newPRs.map(p => `${p.exerciseName} ${formatWeight(p.weightKg, unit)}`).join(', ')}`
        : null,
    ]
      .filter(Boolean)
      .join('\n');
    await Share.share({ message: fallback, title: `${session.name} — Workout Tracker Pro` });
    return { ok: true, method: 'text', message: 'Riepilogo condiviso!' };
  }

  // Rendering Story 1080 × 1920 ad alta risoluzione su Canvas 2D offscreen
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { ok: false, method: 'download', message: 'Canvas non disponibile sul browser.' };
  }

  // Sfondo OLED / Tema attivo + glow radiale accent
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 260, 620);
  glow.addColorStop(0, `${palette.accent}38`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 900);

  // Header Brand
  const pad = 72;
  ctx.fillStyle = palette.accent;
  roundRect(ctx, pad, 84, 68, 68, 22);
  ctx.fill();
  ctx.fillStyle = palette.accentText;
  ctx.font = '900 40px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('W', pad + 34, 132);

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.text;
  ctx.font = '800 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('WORKOUT TRACKER', pad + 88, 114);
  ctx.fillStyle = palette.accent;
  ctx.font = '900 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('PRO · SESSION POSTER', pad + 88, 144);

  // Data
  ctx.fillStyle = palette.muted;
  ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(dateStr.toUpperCase(), pad, 232);

  // Titolo Sessione
  ctx.fillStyle = palette.text;
  ctx.font = '900 66px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const titleText =
    session.name.length > 22 ? `${session.name.slice(0, 21)}…` : session.name;
  ctx.fillText(titleText, pad, 314);

  // 4 Metriche chiave (2x2 cards)
  const cardGap = 24;
  const cardW = (W - pad * 2 - cardGap) / 2;
  const cardH = 162;
  const gridY = 368;

  const volumeLabel =
    volumeKg > 0
      ? formatVolume(volumeKg, unit)
      : bw.bodyweightReps > 0
      ? `${bw.bodyweightReps} reps BW`
      : bw.isometricSeconds > 0
      ? `${bw.isometricSeconds}s hold`
      : `0 ${unit}`;

  const kpis = [
    { label: 'DURATA', value: formatDuration(session.durationSeconds), accent: false },
    { label: 'VOLUME TOTALE', value: volumeLabel, accent: true },
    { label: 'SERIE COMPLETATE', value: `${totalSets} serie`, accent: false },
    {
      label: bw.bodyweightReps > 0 ? 'CORPO LIBERO' : 'ESERCIZI',
      value:
        bw.bodyweightReps > 0
          ? `${bw.bodyweightReps} reps`
          : `${session.exercises.length} esercizi`,
      accent: false,
    },
  ];

  kpis.forEach((kpi, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = pad + col * (cardW + cardGap);
    const y = gridY + row * (cardH + cardGap);

    ctx.fillStyle = palette.surface;
    roundRect(ctx, x, y, cardW, cardH, 28);
    ctx.fill();
    ctx.strokeStyle = kpi.accent ? palette.accent : palette.border;
    ctx.lineWidth = kpi.accent ? 3 : 2;
    ctx.stroke();

    ctx.fillStyle = palette.muted;
    ctx.font = '800 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(kpi.label, x + 30, y + 52);

    ctx.fillStyle = kpi.accent ? palette.accent : palette.text;
    ctx.font = '900 44px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(kpi.value, x + 30, y + 118);
  });

  // Box Muscle Map Adattiva Illuminata
  const mapY = 746;
  const mapH = 610;
  ctx.fillStyle = palette.surface;
  roundRect(ctx, pad, mapY, W - pad * 2, mapH, 32);
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.accent;
  ctx.font = '900 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('MUSCLE MAP ADATTIVA', pad + 36, mapY + 56);

  ctx.fillStyle = palette.text;
  ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(muscleReport.headline, pad + 36, mapY + 96);

  const muscleColorMap: Record<string, string> = {};
  muscleReport.muscles.forEach(m => {
    muscleColorMap[m.key] = m.color;
  });

  drawMuscleSilhouette(ctx, W * 0.33, mapY + 148, true, muscleColorMap, palette.muted, '#FFFFFF');
  drawMuscleSilhouette(ctx, W * 0.67, mapY + 148, false, muscleColorMap, palette.muted, '#FFFFFF');

  // PR Battuti o Top Esercizi della sessione
  const bottomY = 1396;
  const bottomH = 340;
  ctx.fillStyle = palette.surface;
  roundRect(ctx, pad, bottomY, W - pad * 2, bottomH, 32);
  ctx.fill();
  ctx.strokeStyle = newPRs.length > 0 ? palette.accent : palette.border;
  ctx.lineWidth = newPRs.length > 0 ? 3 : 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  if (newPRs.length > 0) {
    ctx.fillStyle = palette.accent;
    ctx.font = '900 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`🏆 ${newPRs.length} NUOVI RECORD PERSONALI`, pad + 36, bottomY + 58);

    newPRs.slice(0, 4).forEach((pr, idx) => {
      ctx.fillStyle = palette.text;
      ctx.font = '800 30px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const label = pr.prLabel ?? `${formatWeight(pr.weightKg, unit)} × ${pr.reps}`;
      ctx.fillText(`• ${pr.exerciseName} — ${label}`, pad + 36, bottomY + 118 + idx * 52);
    });
  } else {
    ctx.fillStyle = palette.accent;
    ctx.font = '900 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('ESERCIZI COMPLETATI', pad + 36, bottomY + 58);

    session.exercises.slice(0, 4).forEach((ex, idx) => {
      ctx.fillStyle = palette.text;
      ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(
        `• ${ex.name} (${ex.sets.length} serie)`,
        pad + 36,
        bottomY + 118 + idx * 52
      );
    });
  }

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.muted;
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('TRACCIATO CON WORKOUT TRACKER PRO · OFFLINE-FIRST', W / 2, H - 84);

  const blob = await new Promise<Blob | null>(resolve =>
    canvas.toBlob(b => resolve(b), 'image/png', 1)
  );
  if (!blob) {
    return { ok: false, method: 'download', message: 'Errore nella generazione del PNG.' };
  }

  const fileName = `workout-poster-${new Date(session.date).toISOString().slice(0, 10)}.png`;

  // Prova prima il Share Sheet nativo (iPhone Safari / PWA → Instagram Stories / Salva in Foto / WhatsApp)
  try {
    const file = new File([blob], fileName, { type: 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
    };
    if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
      await nav.share({
        files: [file],
        title: `${session.name} — Workout Tracker Pro`,
        text: `${session.name} · ${formatDuration(session.durationSeconds)} · ${volumeLabel}`,
      });
      return { ok: true, method: 'share', message: 'Poster PNG pronto per la condivisione!' };
    }
  } catch (err) {
    // Se l'utente annulla o il browser rifiuta file share, procedi al download PNG diretto
    if ((err as { name?: string })?.name === 'AbortError') {
      return { ok: true, method: 'share', message: 'Condivisione chiusa.' };
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);

  return { ok: true, method: 'download', message: 'Poster PNG salvato sul dispositivo!' };
}
