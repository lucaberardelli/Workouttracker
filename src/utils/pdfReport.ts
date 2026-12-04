import { Linking, Platform, Share } from 'react-native';
import type { BodyMetricEntry, ExerciseStat, WeightUnit, WorkoutSession } from '../types';
import { formatDuration, getSessionVolume } from '../logic/sessions';
import { formatVolume, formatWeight } from './units';

export function buildWhatsAppSummary(
  name: string,
  durationSeconds: number,
  setsCount: number,
  volumeKg: number,
  unit: WeightUnit,
  prNames: string[] = []
): string {
  const lines = [
    `🏋️‍♂️ *${name}* — Workout Tracker Pro`,
    `⏱️ Durata: ${formatDuration(durationSeconds)}`,
    `✅ Serie totali: ${setsCount}`,
    `⚖️ Volume sollevato: ${formatVolume(volumeKg, unit)}`,
  ];
  if (prNames.length > 0) {
    lines.push(`🏆 Nuovi PR: ${prNames.join(', ')}`);
  }
  lines.push('💪 Tracciato con Workout Tracker Pro');
  return lines.join('\n');
}

export async function shareViaWhatsApp(text: string): Promise<void> {
  const encoded = encodeURIComponent(text);
  const url = `https://wa.me/?text=${encoded}`;
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      await Share.share({ message: text, title: 'Workout Tracker Pro' });
    }
  } catch {
    await Share.share({ message: text, title: 'Workout Tracker Pro' });
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function exportProgressPdfReport(params: {
  sessions: WorkoutSession[];
  exerciseStats: ExerciseStat[];
  bodyMetrics: BodyMetricEntry[];
  unit: WeightUnit;
}): Promise<boolean> {
  const { sessions, exerciseStats, bodyMetrics, unit } = params;
  const totalVolumeKg = sessions.reduce((sum, s) => sum + getSessionVolume(s), 0);
  const totalMinutes = Math.floor(
    sessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60
  );
  const generatedAt = new Date().toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const prRows = exerciseStats
    .filter(s => s.maxWeight > 0)
    .slice(0, 20)
    .map(
      s =>
        `<tr><td>${escapeHtml(s.name)}</td><td><strong>${escapeHtml(
          formatWeight(s.maxWeight, unit)
        )} × ${s.maxWeightReps}</strong></td><td>${s.sessionsCount}</td><td>${escapeHtml(
          formatVolume(s.totalVolume, unit)
        )}</td></tr>`
    )
    .join('');

  const sessionRows = sessions
    .slice(0, 25)
    .map(s => {
      const sets = s.exercises.reduce((n, ex) => n + ex.sets.length, 0);
      return `<tr><td>${new Date(s.date).toLocaleDateString('it-IT')}</td><td>${escapeHtml(
        s.name
      )}</td><td>${s.exercises.length} es. / ${sets} serie</td><td>${escapeHtml(
        formatVolume(getSessionVolume(s), unit)
      )}</td><td>${escapeHtml(formatDuration(s.durationSeconds))}</td></tr>`;
    })
    .join('');

  const metricRows = bodyMetrics
    .slice(0, 15)
    .map(
      m =>
        `<tr><td>${new Date(m.date).toLocaleDateString('it-IT')}</td><td>${escapeHtml(
          m.weight || '—'
        )}</td><td>${escapeHtml(m.bodyFat || '—')}%</td><td>${escapeHtml(
          m.waist || '—'
        )} cm</td><td>${escapeHtml(m.arms || '—')} cm</td><td>${escapeHtml(
          m.thighs || '—'
        )} cm</td></tr>`
    )
    .join('');

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<title>Report Progressi — Workout Tracker Pro</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111827; padding: 32px; max-width: 900px; margin: 0 auto; }
  h1 { margin: 0 0 4px; color: #059669; }
  .sub { color: #6B7280; margin-bottom: 24px; font-size: 13px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; }
  .kpi { border: 1px solid #E5E7EB; border-radius: 10px; padding: 14px; background: #F9FAFB; }
  .kpi-label { font-size: 11px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.6px; }
  .kpi-val { font-size: 20px; font-weight: 800; margin-top: 4px; color: #111827; }
  h2 { font-size: 16px; border-bottom: 2px solid #10B981; padding-bottom: 6px; margin-top: 28px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #E5E7EB; }
  th { background: #F3F4F6; font-size: 11px; text-transform: uppercase; color: #374151; }
  @media print { body { padding: 12px; } }
</style>
</head>
<body>
  <h1>Workout Tracker Pro — Report Progressi</h1>
  <div class="sub">Generato il ${escapeHtml(generatedAt)} · Unità: ${unit.toUpperCase()}</div>
  <div class="kpis">
    <div class="kpi"><div class="kpi-label">Allenamenti</div><div class="kpi-val">${sessions.length}</div></div>
    <div class="kpi"><div class="kpi-label">Volume Totale</div><div class="kpi-val">${escapeHtml(formatVolume(totalVolumeKg, unit))}</div></div>
    <div class="kpi"><div class="kpi-label">Tempo Totale</div><div class="kpi-val">${totalMinutes} min</div></div>
    <div class="kpi"><div class="kpi-label">Record (PR)</div><div class="kpi-val">${exerciseStats.filter(e => e.maxWeight > 0).length}</div></div>
  </div>

  <h2>Record Personali (PR)</h2>
  <table>
    <thead><tr><th>Esercizio</th><th>Record</th><th>Sessioni</th><th>Volume cumulato</th></tr></thead>
    <tbody>${prRows || '<tr><td colspan="4">Nessun PR registrato</td></tr>'}</tbody>
  </table>

  <h2>Ultime Sessioni</h2>
  <table>
    <thead><tr><th>Data</th><th>Sessione</th><th>Dettaglio</th><th>Volume</th><th>Durata</th></tr></thead>
    <tbody>${sessionRows || '<tr><td colspan="5">Nessuna sessione registrata</td></tr>'}</tbody>
  </table>

  <h2>Evoluzione Misure Corporee</h2>
  <table>
    <thead><tr><th>Data</th><th>Peso (kg)</th><th>Grasso</th><th>Vita</th><th>Braccia</th><th>Cosce</th></tr></thead>
    <tbody>${metricRows || '<tr><td colspan="6">Nessuna misurazione registrata</td></tr>'}</tbody>
  </table>

  <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      return true;
    }
    // Fallback download HTML report se il browser blocca i popup
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `report-progressi-${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  }

  // Fallback mobile nativo: condivisione riepilogo strutturato pronto per PT / stampa
  const textReport = [
    `WORKOUT TRACKER PRO — REPORT PROGRESSI (${generatedAt})`,
    `Allenamenti: ${sessions.length} | Volume: ${formatVolume(totalVolumeKg, unit)} | Tempo: ${totalMinutes} min`,
    '',
    'TOP PR:',
    ...exerciseStats
      .filter(s => s.maxWeight > 0)
      .slice(0, 10)
      .map(s => `- ${s.name}: ${formatWeight(s.maxWeight, unit)} × ${s.maxWeightReps}`),
  ].join('\n');

  await Share.share({ message: textReport, title: 'Report Progressi Workout Tracker Pro' });
  return true;
}
