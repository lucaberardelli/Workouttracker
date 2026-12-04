import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip } from '../components/Chip';
import type { WorkoutApp } from '../hooks/useWorkoutApp';
import { formatDuration, getSessionVolume } from '../logic/sessions';
import {
  DEFAULT_SOCIAL_DATA,
  loadSocialData,
  saveSocialData,
  type SocialStoreData,
} from '../storage/social';
import { styles as appStyles } from '../styles';
import { useTheme } from '../theme';
import { Alert } from '../utils/alert';
import { formatVolume } from '../utils/units';

const REACTIONS = ['💪', '🔥', '👏', '🏆'];
const AVATARS = ['🏋️', '🔥', '⚡', '🦁', '🚀', '💎'];

export function SocialScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const unit = app.preferences.unit;
  const [tab, setTab] = useState<'feed' | 'challenges' | 'profile'>('feed');
  const [social, setSocial] = useState<SocialStoreData>(DEFAULT_SOCIAL_DATA);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    void loadSocialData().then(setSocial);
  }, []);

  const persistSocial = (next: SocialStoreData) => {
    setSocial(next);
    void saveSocialData(next);
  };

  // Metriche reali dell'utente negli ultimi 30 giorni per le classifiche sfide (#37)
  const myMonthlyStats = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = app.sessions.filter(s => new Date(s.date).getTime() >= cutoff);
    return {
      workouts: recent.length,
      volume: Math.round(recent.reduce((sum, s) => sum + getSessionVolume(s), 0)),
      streak: app.weekStreak,
    };
  }, [app.sessions, app.weekStreak]);

  const shareLastSession = () => {
    const last = app.sessions[0];
    if (!last) {
      Alert.alert('Nessuna sessione', 'Completa prima un allenamento per condividerlo nel feed.');
      return;
    }
    const setsCount = last.exercises.reduce((n, ex) => n + ex.sets.length, 0);
    const post = {
      id: `post-${Date.now()}`,
      authorName: social.profile.displayName || 'Tu',
      authorEmoji: social.profile.avatarEmoji,
      isSelf: true,
      workoutName: last.name,
      date: last.date,
      volumeKg: Math.round(getSessionVolume(last)),
      setsCount,
      durationSeconds: last.durationSeconds,
      reactions: { '💪': 1 },
      myReaction: '💪',
      comments: [],
    };
    persistSocial({ ...social, feed: [post, ...social.feed] });
  };

  const toggleReaction = (postId: string, emoji: string) => {
    const nextFeed = social.feed.map(post => {
      if (post.id !== postId) return post;
      const reactions = { ...post.reactions };
      const prev = post.myReaction;
      if (prev === emoji) {
        reactions[emoji] = Math.max(0, (reactions[emoji] ?? 1) - 1);
        return { ...post, reactions, myReaction: undefined };
      }
      if (prev) {
        reactions[prev] = Math.max(0, (reactions[prev] ?? 1) - 1);
      }
      reactions[emoji] = (reactions[emoji] ?? 0) + 1;
      return { ...post, reactions, myReaction: emoji };
    });
    persistSocial({ ...social, feed: nextFeed });
  };

  const addComment = (postId: string) => {
    const text = (commentDrafts[postId] ?? '').trim();
    if (!text) return;
    const nextFeed = social.feed.map(post =>
      post.id !== postId
        ? post
        : {
            ...post,
            comments: [
              ...post.comments,
              {
                id: `cm-${Date.now()}`,
                author: social.profile.displayName || 'Tu',
                text,
                createdAt: new Date().toISOString(),
              },
            ],
          }
    );
    persistSocial({ ...social, feed: nextFeed });
    setCommentDrafts(old => ({ ...old, [postId]: '' }));
  };

  const toggleJoinChallenge = (id: string) => {
    persistSocial({
      ...social,
      challenges: social.challenges.map(ch =>
        ch.id !== id ? ch : { ...ch, joined: !ch.joined }
      ),
    });
  };

  return (
    <ScrollView
      contentContainerStyle={appStyles.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={appStyles.container}>
        <View style={[appStyles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => app.setScreen('home')} hitSlop={10}>
            <Text style={[appStyles.back, { color: palette.accent }]}>{app.t('backHome')}</Text>
          </Pressable>
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>COMMUNITY & SFIDE</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>SOCIAL & COACHING</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>👥 Community</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Condividi i progressi, incoraggia gli amici e partecipa alle sfide mensili.
          </Text>
        </View>

        <View style={appStyles.quickExercises}>
          <Chip label="Feed Amici" active={tab === 'feed'} onPress={() => setTab('feed')} />
          <Chip label="Sfide Mensili" active={tab === 'challenges'} onPress={() => setTab('challenges')} />
          <Chip label="Profilo Pubblico" active={tab === 'profile'} onPress={() => setTab('profile')} />
        </View>

        {tab === 'feed' ? (
          <>
            <Pressable
              style={[appStyles.secondaryButton, { marginBottom: 14, borderColor: palette.accent }]}
              onPress={shareLastSession}
            >
              <Text style={[appStyles.secondaryButtonText, { color: palette.accent }]}>
                + Condividi il tuo ultimo allenamento nel Feed
              </Text>
            </Pressable>

            {social.feed.map(post => (
              <View
                key={post.id}
                style={[
                  localStyles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={localStyles.postHeader}>
                  <Text style={{ fontSize: 22 }}>{post.authorEmoji}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ color: palette.text, fontWeight: '800', fontSize: 14 }}>
                      {post.authorName}
                      {post.isSelf ? ' (Tu)' : ''}
                    </Text>
                    <Text style={{ color: palette.muted, fontSize: 11 }}>
                      {new Date(post.date).toLocaleDateString('it-IT')} ·{' '}
                      {formatDuration(post.durationSeconds)}
                    </Text>
                  </View>
                </View>

                <Text style={{ color: palette.text, fontSize: 16, fontWeight: '800', marginTop: 8 }}>
                  {post.workoutName}
                </Text>
                <Text style={{ color: palette.accent, fontSize: 12, fontWeight: '700', marginTop: 3 }}>
                  {post.setsCount} serie · {formatVolume(post.volumeKg, unit)}
                </Text>
                {post.prHighlight ? (
                  <Text style={{ color: palette.text, fontSize: 12, marginTop: 4 }}>
                    🏆 {post.prHighlight}
                  </Text>
                ) : null}

                {/* Reazioni (#36) */}
                <View style={localStyles.reactionsRow}>
                  {REACTIONS.map(em => {
                    const count = post.reactions[em] ?? 0;
                    const active = post.myReaction === em;
                    return (
                      <Pressable
                        key={em}
                        onPress={() => toggleReaction(post.id, em)}
                        style={[
                          localStyles.reactPill,
                          {
                            backgroundColor: active ? `${palette.accent}24` : palette.light,
                            borderColor: active ? palette.accent : palette.border,
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 13 }}>{em}</Text>
                        {count > 0 ? (
                          <Text style={{ color: palette.text, fontSize: 11, fontWeight: '700' }}>
                            {count}
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>

                {/* Commenti (#36) */}
                {post.comments.length > 0 ? (
                  <View style={[localStyles.commentsBox, { borderTopColor: palette.border }]}>
                    {post.comments.map(c => (
                      <Text key={c.id} style={{ color: palette.text, fontSize: 12, marginTop: 4 }}>
                        <Text style={{ fontWeight: '800', color: palette.accent }}>{c.author}: </Text>
                        {c.text}
                      </Text>
                    ))}
                  </View>
                ) : null}

                <View style={localStyles.commentInputRow}>
                  <TextInput
                    style={[
                      localStyles.commentInput,
                      {
                        backgroundColor: palette.light,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={commentDrafts[post.id] ?? ''}
                    onChangeText={v => setCommentDrafts(old => ({ ...old, [post.id]: v }))}
                    placeholder="Scrivi un commento motivazionale..."
                    placeholderTextColor={palette.muted}
                    onSubmitEditing={() => addComment(post.id)}
                  />
                  <Pressable
                    onPress={() => addComment(post.id)}
                    style={[localStyles.sendBtn, { backgroundColor: palette.accent }]}
                  >
                    <Text style={{ color: palette.accentText, fontWeight: '800', fontSize: 12 }}>
                      Invia
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </>
        ) : tab === 'challenges' ? (
          <>
            {social.challenges.map(ch => {
              const myScore =
                ch.metric === 'workouts'
                  ? myMonthlyStats.workouts
                  : ch.metric === 'volume'
                  ? myMonthlyStats.volume
                  : myMonthlyStats.streak;

              const board = [
                ...ch.participants,
                ...(ch.joined
                  ? [{ name: `${social.profile.displayName} (Tu)`, score: myScore, isSelf: true }]
                  : []),
              ].sort((a, b) => b.score - a.score);

              return (
                <View
                  key={ch.id}
                  style={[
                    localStyles.card,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <View style={localStyles.postHeader}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ color: palette.text, fontSize: 16, fontWeight: '800' }}>
                        🏆 {ch.title}
                      </Text>
                      <Text style={{ color: palette.muted, fontSize: 11, marginTop: 2 }}>
                        Obiettivo: {ch.target.toLocaleString('it-IT')} {ch.unit}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => toggleJoinChallenge(ch.id)}
                      style={[
                        localStyles.joinBtn,
                        {
                          backgroundColor: ch.joined ? palette.light : palette.accent,
                          borderColor: ch.joined ? palette.border : palette.accent,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: ch.joined ? palette.muted : palette.accentText,
                          fontSize: 11,
                          fontWeight: '800',
                        }}
                      >
                        {ch.joined ? 'Iscritto ✓' : 'Partecipa'}
                      </Text>
                    </Pressable>
                  </View>

                  <View style={{ marginTop: 12, gap: 6 }}>
                    {board.map((p, idx) => (
                      <View
                        key={`${p.name}-${idx}`}
                        style={[
                          localStyles.leaderRow,
                          {
                            backgroundColor: p.isSelf ? `${palette.accent}18` : palette.light,
                            borderColor: p.isSelf ? palette.accent : palette.border,
                          },
                        ]}
                      >
                        <Text style={{ color: palette.accent, fontWeight: '900', width: 24 }}>
                          #{idx + 1}
                        </Text>
                        <Text
                          style={{ color: palette.text, fontWeight: p.isSelf ? '800' : '600', flex: 1 }}
                          numberOfLines={1}
                        >
                          {p.name}
                        </Text>
                        <Text style={{ color: palette.text, fontWeight: '800', fontSize: 12 }}>
                          {ch.metric === 'volume'
                            ? formatVolume(p.score, unit)
                            : `${p.score} ${ch.unit}`}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              );
            })}
          </>
        ) : (
          /* Profilo pubblico opzionale (#33) */
          <View
            style={[
              localStyles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[appStyles.label, { color: palette.muted }]}>AVATAR</Text>
            <View style={appStyles.quickExercises}>
              {AVATARS.map(av => (
                <Pressable
                  key={av}
                  onPress={() =>
                    persistSocial({
                      ...social,
                      profile: { ...social.profile, avatarEmoji: av },
                    })
                  }
                  style={[
                    localStyles.avatarPick,
                    {
                      backgroundColor: palette.light,
                      borderColor:
                        social.profile.avatarEmoji === av ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 22 }}>{av}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={[appStyles.label, { color: palette.muted }]}>NOME VISUALIZZATO</Text>
            <TextInput
              style={[
                appStyles.input,
                {
                  backgroundColor: palette.light,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              value={social.profile.displayName}
              onChangeText={v =>
                persistSocial({
                  ...social,
                  profile: { ...social.profile, displayName: v },
                })
              }
            />

            <Text style={[appStyles.label, { color: palette.muted }]}>BIO</Text>
            <TextInput
              style={[
                appStyles.input,
                {
                  backgroundColor: palette.light,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              value={social.profile.bio}
              onChangeText={v =>
                persistSocial({ ...social, profile: { ...social.profile, bio: v } })
              }
            />

            <Text style={[appStyles.label, { color: palette.muted }]}>PRIVACY PROFILO</Text>
            {(
              [
                { key: 'isPublic', label: 'Profilo pubblico visibile agli amici' },
                { key: 'shareWorkouts', label: 'Mostra allenamenti completati' },
                { key: 'sharePRs', label: 'Mostra Record Personali (PR)' },
                { key: 'shareBadges', label: 'Mostra Medaglie sbloccate' },
              ] as const
            ).map(item => {
              const active = social.profile[item.key];
              return (
                <Pressable
                  key={item.key}
                  onPress={() =>
                    persistSocial({
                      ...social,
                      profile: { ...social.profile, [item.key]: !active },
                    })
                  }
                  style={[
                    localStyles.toggleRow,
                    { borderBottomColor: palette.border },
                  ]}
                >
                  <Text style={{ color: palette.text, fontSize: 13, flex: 1, paddingRight: 10 }}>
                    {item.label}
                  </Text>
                  <Text style={{ color: active ? palette.accent : palette.muted, fontWeight: '800', fontSize: 12 }}>
                    {active ? 'ATTIVO ✓' : 'PRIVATO'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    marginBottom: 14,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reactionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  reactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  commentsBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  commentInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  commentInput: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  sendBtn: {
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  avatarPick: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
});
