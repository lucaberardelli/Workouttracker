import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// I valori vengono letti dal file .env (riavvia Expo dopo averlo modificato).
// La chiave "publishable" è pensata per stare nell’app: i dati sono protetti dalle regole RLS del database.
// @ts-ignore: process.env viene sostituito da Expo in fase di build
const supabaseUrl: string = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
// @ts-ignore: process.env viene sostituito da Expo in fase di build
const supabaseKey: string = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const isCloudConfigured = supabaseUrl.startsWith('https://') && supabaseKey.length > 20;

export const supabase = isCloudConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        ...(Platform.OS !== 'web' ? { storage: AsyncStorage as any } : {}),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

if (supabase) {
  // Sul telefono, il rinnovo automatico della sessione si ferma quando l’app va in background.
  AppState.addEventListener('change', state => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
