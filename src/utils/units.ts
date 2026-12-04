import type { WeightUnit } from '../types';

export const KG_TO_LBS = 2.2046226218;

export function parseNumeric(value: unknown): number {
  const num = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(num) ? num : 0;
}

export function kgToDisplay(kg: number, unit: WeightUnit): number {
  if (!Number.isFinite(kg)) return 0;
  if (unit === 'lbs') {
    return Math.round(kg * KG_TO_LBS * 10) / 10;
  }
  return Math.round(kg * 10) / 10;
}

export function displayToKg(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value)) return 0;
  if (unit === 'lbs') {
    return Math.round((value / KG_TO_LBS) * 100) / 100;
  }
  return value;
}

export function formatWeight(kg: number, unit: WeightUnit, includeUnit = true): string {
  const val = kgToDisplay(kg, unit);
  const formatted = val.toLocaleString('it-IT', { maximumFractionDigits: 1 });
  return includeUnit ? `${formatted} ${unit}` : formatted;
}

export function formatVolume(volumeKg: number, unit: WeightUnit): string {
  const val = Math.round(unit === 'lbs' ? volumeKg * KG_TO_LBS : volumeKg);
  return `${val.toLocaleString('it-IT')} ${unit}`;
}

export function kgStringToInput(kgStr: string, unit: WeightUnit): string {
  if (!kgStr.trim()) return '';
  if (unit === 'kg') return kgStr;
  const kg = parseNumeric(kgStr);
  if (kg <= 0) return kgStr;
  return String(kgToDisplay(kg, 'lbs'));
}

export function inputToKgString(rawInput: string, unit: WeightUnit): string {
  const cleaned = rawInput.replace(',', '.');
  if (!cleaned.trim() || unit === 'kg') return rawInput;
  const val = Number(cleaned);
  if (!Number.isFinite(val) || val <= 0) return rawInput;
  return String(Math.round((val / KG_TO_LBS) * 100) / 100);
}
