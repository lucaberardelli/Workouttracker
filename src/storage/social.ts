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

export const DEFAULT_SOCIAL_DATA: SocialStoreData = {
  profile: {
    displayName: 'Atleta Pro',
    handle: '@atleta_pro',
    bio: 'Costanza, tecnica e progressione ogni settimana.',
    avatarEmoji: '🏋️',
    isPublic: false,
    shareWorkouts: true,
    sharePRs: true,
    shareBadges: true,
  },
  feed: [
    {
      id: 'demo-post-1',
      authorName: 'Marco R.',
      authorEmoji: '🔥',
      workoutName: 'Push Day — Petto e Tricipiti',
      date: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      volumeKg: 9450,
      setsCount: 18,
      durationSeconds: 3420,
      prHighlight: 'Panca piana 95 kg × 5',
      reactions: { '💪': 4, '🔥': 3, '👏': 2 },
      comments: [
        {
          id: 'c-1',
          author: 'Giulia T.',
          text: 'Ottima progressione sulla panca!',
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
      ],
    },
    {
      id: 'demo-post-2',
      authorName: 'Elena V.',
      authorEmoji: '⚡',
      workoutName: 'Lower Body — Squat & Hip Thrust',
      date: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
      volumeKg: 11200,
      setsCount: 20,
      durationSeconds: 3900,
      reactions: { '💪': 6, '🔥': 5 },
      comments: [],
    },
  ],
  challenges: [
    {
      id: 'ch-workouts',
      title: 'Sfida Mensile: 16 Allenamenti',
      metric: 'workouts',
      target: 16,
      unit: 'sessioni',
      joined: true,
      participants: [
        { name: 'Marco R.', score: 12 },
        { name: 'Elena V.', score: 10 },
        { name: 'Davide L.', score: 8 },
      ],
    },
    {
      id: 'ch-volume',
      title: 'Club 100 Tonnellate (Mese)',
      metric: 'volume',
      target: 100000,
      unit: 'kg',
      joined: true,
      participants: [
        { name: 'Elena V.', score: 68500 },
        { name: 'Marco R.', score: 54200 },
        { name: 'Giulia T.', score: 41000 },
      ],
    },
    {
      id: 'ch-streak',
      title: 'Streak Settimanale',
      metric: 'streak',
      target: 8,
      unit: 'settimane',
      joined: false,
      participants: [
        { name: 'Davide L.', score: 6 },
        { name: 'Marco R.', score: 5 },
      ],
    },
  ],
};

export async function loadSocialData(): Promise<SocialStoreData> {
  try {
    const raw = await AsyncStorage.getItem(SOCIAL_KEY);
    if (!raw) return DEFAULT_SOCIAL_DATA;
    const parsed = JSON.parse(raw) as Partial<SocialStoreData>;
    return {
      profile: { ...DEFAULT_SOCIAL_DATA.profile, ...(parsed.profile ?? {}) },
      feed: Array.isArray(parsed.feed) ? parsed.feed : DEFAULT_SOCIAL_DATA.feed,
      challenges: Array.isArray(parsed.challenges)
        ? parsed.challenges
        : DEFAULT_SOCIAL_DATA.challenges,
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
