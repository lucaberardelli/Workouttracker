import { supabase } from '../cloud/supabase';

export type SubscriptionStatus = {
  isPremium: boolean;
  plan: string | null;
  expiresAt: string | null;
};

// Legge dal database Supabase se l'utente ha un abbonamento Premium attivo.
// La tabella user_subscriptions è protetta da RLS: solo il server/webhook può scriverci.
export async function fetchServerSubscription(userId: string): Promise<SubscriptionStatus> {
  if (!supabase) return { isPremium: false, plan: null, expiresAt: null };
  try {
    const { data, error } = await supabase
      .from('user_subscriptions')
      .select('is_premium, plan, expires_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) {
      return { isPremium: false, plan: null, expiresAt: null };
    }

    const notExpired = !data.expires_at || new Date(data.expires_at).getTime() > Date.now();
    return {
      isPremium: Boolean(data.is_premium) && notExpired,
      plan: (data.plan as string | null) ?? null,
      expiresAt: (data.expires_at as string | null) ?? null,
    };
  } catch (err) {
    console.error('Errore lettura abbonamento:', err);
    return { isPremium: false, plan: null, expiresAt: null };
  }
}
