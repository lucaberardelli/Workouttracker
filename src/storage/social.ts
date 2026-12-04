import AsyncStorage from '@react-native-async-storage/async-storage';
import { FEEDBACK_KEY, SOCIAL_KEY } from '../constants';
import type {
  FeedbackReport,
  SocialChallenge,
  SocialPost,
  SocialProfile,
} from '../types';

export type SocialStoreData = {
  profile: SocialProfile;
  feed: SocialPost[];
  challenges: SocialChallenge[];
};

// Nessun utente o post finto/placeholder: tutti i dati appartengono realmente all'utente.
export const DEFAULT_SOCIAL_DATA: SocialStoreData = {
  profile: {
    displayName: 'Il mio profilo atleta',
    handle: '@atleta',
    bio: 'Costanza, tecnica e progressione ogni settimana.',
    avatarEmoji: '🏋️',
    isPublic: false,
    shareWorkouts: true,
    sharePRs: true,
    shareBadges: true,
  },
  feed: [],
  challenges: [
    {
      id: 'ch-workouts',
      title: 'Obiettivo Mensile: 16 Allenamenti',
      metric: 'workouts',
      target: 16,
      unit: 'sessioni',
      joined: true,
      participants: [],
    },
    {
      id: 'ch-volume',
      title: 'Traguardo Mensile: 100 Tonnellate',
      metric: 'volume',
      target: 100000,
      unit: 'kg',
      joined: true,
      participants: [],
    },
    {
      id: 'ch-streak',
      title: 'Costanza: 8 Settimane di Fila',
      metric: 'streak',
      target: 8,
      unit: 'settimane',
      joined: true,
      participants: [],
    },
  ],
};

export async function loadSocialData(): Promise<SocialStoreData> {
  try {
    const raw = await AsyncStorage.getItem(SOCIAL_KEY);
    if (!raw) return DEFAULT_SOCIAL_DATA;
    const parsed = JSON.parse(raw) as Partial<SocialStoreData>;
    // Rimuove eventuali vecchi post demo se presenti da una versione precedente
    const cleanFeed = Array.isArray(parsed.feed)
      ? parsed.feed.filter(p => !p.id.startsWith('demo-post-'))
      : [];
    const cleanChallenges = Array.isArray(parsed.challenges)
      ? parsed.challenges.map(ch => ({ ...ch, participants: [] }))
      : DEFAULT_SOCIAL_DATA.challenges;

    return {
      profile: { ...DEFAULT_SOCIAL_DATA.profile, ...(parsed.profile ?? {}) },
      feed: cleanFeed,
      challenges: cleanChallenges,
    };
  } catch {
    return DEFAULT_SOCIAL_DATA;
  }
}

export async function saveSocialData(data: SocialStoreData): Promise<void> {
  await AsyncStorage.setItem(SOCIAL_KEY, JSON.stringify(data));
}

export async function loadFeedbackReports(): Promise<FeedbackReport[]> {
  try {
    const raw = await AsyncStorage.getItem(FEEDBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FeedbackReport[]) : [];
  } catch {
    return [];
  }
}

export async function saveFeedbackReport(report: FeedbackReport): Promise<FeedbackReport[]> {
  const existing = await loadFeedbackReports();
  const next = [report, ...existing].slice(0, 50);
  await AsyncStorage.setItem(FEEDBACK_KEY, JSON.stringify(next));
  return next;
}
