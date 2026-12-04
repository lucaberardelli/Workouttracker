import type { WorkoutTemplate } from '../types';

const SHARE_PREFIX = 'WTP1:';

function toBase64(str: string): string {
  try {
    if (typeof btoa === 'function') {
      return btoa(unescape(encodeURIComponent(str)));
    }
  } catch {
    // fallback
  }
  return encodeURIComponent(str);
}

function fromBase64(b64: string): string {
  try {
    if (typeof atob === 'function') {
      return decodeURIComponent(escape(atob(b64)));
    }
  } catch {
    // fallback
  }
  return decodeURIComponent(b64);
}

export function encodeTemplateShareCode(template: WorkoutTemplate): string {
  const compact = {
    n: template.name,
    e: template.exercises.map(ex => [ex.name, ex.sets]),
  };
  return SHARE_PREFIX + toBase64(JSON.stringify(compact));
}

export function decodeTemplateShareCode(
  raw: string
): { name: string; exercises: Array<{ name: string; sets: number }> } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const payload = trimmed.startsWith(SHARE_PREFIX)
      ? fromBase64(trimmed.slice(SHARE_PREFIX.length))
      : trimmed;
    const parsed = JSON.parse(payload) as {
      n?: unknown;
      name?: unknown;
      e?: unknown;
      exercises?: unknown;
    };
    const name = String(parsed.n ?? parsed.name ?? '').trim();
    if (!name) return null;

    const rawEx = Array.isArray(parsed.e)
      ? parsed.e
      : Array.isArray(parsed.exercises)
      ? parsed.exercises
      : [];

    const exercises: Array<{ name: string; sets: number }> = [];
    for (const item of rawEx) {
      if (Array.isArray(item) && typeof item[0] === 'string') {
        exercises.push({ name: item[0], sets: Math.max(1, Number(item[1]) || 3) });
      } else if (item && typeof item === 'object' && typeof (item as { name?: unknown }).name === 'string') {
        const obj = item as { name: string; sets?: unknown };
        exercises.push({ name: obj.name, sets: Math.max(1, Number(obj.sets) || 3) });
      }
    }
    if (exercises.length === 0) return null;
    return { name, exercises };
  } catch {
    return null;
  }
}

// Genera una matrice 21x21 stile QR (con finder patterns standard 7x7 ai tre angoli + dati codificati)
// per il rendering immediato offline senza dipendenze native.
export function buildVisualQrMatrix(text: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          grid[rr][cc] = false;
        } else if (
          r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          grid[rr][cc] = true;
        } else {
          grid[rr][cc] = false;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic bit stream dal payload
  const bits: boolean[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    for (let b = 7; b >= 0; b--) {
      bits.push(((code >> b) & 1) === 1);
    }
  }
  if (bits.length === 0) bits.push(true, false, true, true);

  let idx = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (reserved[r][c]) continue;
      const bit = bits[idx % bits.length];
      const mask = (r + c) % 2 === 0;
      grid[r][c] = bit !== mask;
      idx++;
    }
  }

  return grid;
}
