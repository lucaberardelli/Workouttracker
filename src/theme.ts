import React, { createContext, useContext } from 'react';
import type { AppearanceMode, FontScale, ThemeId } from './types';

export type ThemePalette = {
  id: ThemeId;
  name: string;
  bg: string;
  surface: string;
  light: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  darkAccent: string;
  accentText: string;
  isLight: boolean;
};

export const THEME_META: Record<
  ThemeId,
  { name: string; accent: string; darkAccent: string; accentText: string }
> = {
  emerald: {
    name: 'Verde Smeraldo OLED',
    accent: '#10B981',
    darkAccent: '#059669',
    accentText: '#09110A',
  },
  cobalt: {
    name: 'Cobalt Blue',
    accent: '#3B82F6',
    darkAccent: '#2563EB',
    accentText: '#FFFFFF',
  },
  amber: {
    name: 'Cyberpunk Amber',
    accent: '#F59E0B',
    darkAccent: '#D97706',
    accentText: '#140E02',
  },
  crimson: {
    name: 'Crimson Red',
    accent: '#EF4444',
    darkAccent: '#DC2626',
    accentText: '#FFFFFF',
  },
  monolith: {
    name: 'Minimal Monolith',
    accent: '#E4E4E7',
    darkAccent: '#A1A1AA',
    accentText: '#09090B',
  },
};

export function resolveTheme(
  themeId: ThemeId,
  appearance: AppearanceMode,
  systemScheme: 'light' | 'dark' | null | undefined
): ThemePalette {
  const meta = THEME_META[themeId] ?? THEME_META.emerald;
  const isLight =
    appearance === 'light' || (appearance === 'system' && systemScheme === 'light');

  if (isLight) {
    const lightAccent = themeId === 'monolith' ? '#18181B' : meta.darkAccent;
    return {
      id: themeId,
      name: meta.name,
      bg: '#F4F4F5',
      surface: '#FFFFFF',
      light: '#E4E4E7',
      border: '#D4D4D8',
      text: '#09090B',
      muted: '#52525B',
      accent: lightAccent,
      darkAccent: meta.darkAccent,
      accentText: '#FFFFFF',
      isLight: true,
    };
  }

  return {
    id: themeId,
    name: meta.name,
    bg: '#09090B',
    surface: '#121215',
    light: '#18181B',
    border: '#27272A',
    text: '#FAFAFA',
    muted: '#A1A1AA',
    accent: meta.accent,
    darkAccent: meta.darkAccent,
    accentText: meta.accentText,
    isLight: false,
  };
}

export function fontMultiplier(scale: FontScale): number {
  if (scale === 'large') return 1.12;
  if (scale === 'xlarge') return 1.24;
  return 1;
}

// Palette di default esportata per compatibilità con i fogli di stile statici.
export const C = {
  bg: '#09090B',
  surface: '#121215',
  light: '#18181B',
  border: '#27272A',
  text: '#FAFAFA',
  muted: '#A1A1AA',
  accent: '#10B981',
  darkAccent: '#059669',
};

type ThemeContextValue = {
  palette: ThemePalette;
  fontScale: FontScale;
  fs: (size: number) => number;
};

export const ThemeContext = createContext<ThemeContextValue>({
  palette: resolveTheme('emerald', 'dark', 'dark'),
  fontScale: 'normal',
  fs: size => size,
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
