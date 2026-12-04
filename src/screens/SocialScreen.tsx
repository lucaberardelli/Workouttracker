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
import { buildWhatsAppSummary, shareViaWhatsApp } from '../utils/pdfReport';
import { formatVolume } from '../utils/units';

const REACTIONS = ['💪', '🔥', '👏', '🏆'];
const AVATARS = ['🏋️', '🔥', '⚡', '🦁', '🚀', '💎'];

export function SocialScreen({ app }: { app: WorkoutApp }) {
  const { palette } = useTheme();
  const unit = app.preferences.unit;
  const [tab, setTab] = useState<'challenges' | 'feed' | 'profile'>('challenges');
  const [social, setSocial] = useState<SocialStoreData>(DEFAULT_SOCIAL_DATA);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    void loadSocialData().then(setSocial);
  }, []);

  const persistSocial = (next: SocialStoreData) => {
    setSocial(next);
    void saveSocialData(next);
  };

  const myMonthlyStats = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = app.sessions.filter(s => new Date(s.date).getTime() >= cutoff);
    return {
      workouts: recent.length,
      volume: Math.round(
        recent.reduce(
          (sum, s) => sum + getSessionVolume(s, app.latestUserBodyWeightKg, app.allExercises),
          0
        )
      ),
      streak: app.weekStreak,
    };
  }, [app.sessions, app.weekStreak, app.latestUserBodyWeightKg, app.allExercises]);

  const shareLastSession = () => {
    const last = app.sessions[0];
    if (!last) {
      Alert.alert(
        'Nessuna sessione',
        'Completa prima un allenamento per aggiungerlo alla tua bacheca.'
      );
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
      volumeKg: Math.round(
        getSessionVolume(last, app.latestUserBodyWeightKg, app.allExercises)
      ),
      setsCount,
      durationSeconds: last.durationSeconds,
      reactions: { '💪': 1 },
      myReaction: '💪',
      comments: [],
    };
    persistSocial({ ...social, feed: [post, ...social.feed] });
  };

  const deletePost = (postId: string) => {
    persistSocial({
      ...social,
      feed: social.feed.filter(p => p.id !== postId),
    });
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
                author: social.profile.displayName || 'Nota',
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
          <Text style={[appStyles.brandPro, { color: palette.accent }]}>SFIDE & BACHECA</Text>
        </View>

        <View style={appStyles.greeting}>
          <Text style={[appStyles.eyebrow, { color: palette.accent }]}>SFIDE & CONDIVISIONE</Text>
          <Text style={[appStyles.heading, { color: palette.text }]}>🏆 Sfide & Profilo</Text>
          <Text style={[appStyles.subtitle, { color: palette.muted }]}>
            Monitora le tue sfide mensili reali, salva gli highlights e condividili con i tuoi amici.
          </Text>
        </View>

        <View style={appStyles.quickExercises}>
          <Chip
            label="Sfide Mensili"
            active={tab === 'challenges'}
            onPress={() => setTab('challenges')}
          />
          <Chip
            label="Bacheca Highlights"
            active={tab === 'feed'}
            onPress={() => setTab('feed')}
          />
          <Chip
            label="Profilo Atleta"
            active={tab === 'profile'}
            onPress={() => setTab('profile')}
          />
        </View>

        {tab === 'challenges' ? (
          <>
            {social.challenges.map(ch => {
              const myScore =
                ch.metric === 'workouts'
                  ? myMonthlyStats.workouts
                  : ch.metric === 'volume'
                  ? myMonthlyStats.volume
                  : myMonthlyStats.streak;
              const ratio = Math.min(1, ch.target > 0 ? myScore / ch.target : 0);
              const pct = `${Math.round(ratio * 100)}%` as `${number}%`;
              const completed = myScore >= ch.target;

              return (
                <View
                  key={ch.id}
                  style={[
                    localStyles.card,
                    {
                      backgroundColor: palette.surface,
                      borderColor: completed ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <View style={localStyles.postHeader}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ color: palette.text, fontSize: 16, fontWeight: '800' }}>
                        {completed ? '🏅 ' : '🏆 '}
                        {ch.title}
                      </Text>
                      <Text style={{ color: palette.muted, fontSize: 12, marginTop: 3 }}>
                        Avanzamento:{' '}
                        <Text style={{ color: palette.accent, fontWeight: '800' }}>
                          {ch.metric === 'volume'
                            ? formatVolume(myScore, unit)
                            : `${myScore} ${ch.unit}`}
                        </Text>{' '}
                        / {ch.metric === 'volume' ? formatVolume(ch.target, unit) : `${ch.target} ${ch.unit}`}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => toggleJoinChallenge(ch.id)}
                      style={[
                        localStyles.joinBtn,
                        {
                          backgroundColor: ch.joined ? `${palette.accent}20` : palette.light,
                          borderColor: ch.joined ? palette.accent : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: ch.joined ? palette.accent : palette.muted,
                          fontSize: 11,
                          fontWeight: '800',
                        }}
                      >
                        {ch.joined ? 'Attiva ✓' : 'Attiva'}
                      </Text>
                    </Pressable>
                  </View>

                  <View style={[localStyles.track, { backgroundColor: palette.light }]}>
                    <View
                      style={[
                        localStyles.fill,
                        { width: pct, backgroundColor: palette.accent },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </>
        ) : tab === 'feed' ? (
          <>
            <Pressable
              style={[appStyles.secondaryButton, { marginBottom: 14, borderColor: palette.accent }]}
              onPress={shareLastSession}
            >
              <Text style={[appStyles.secondaryButtonText, { color: palette.accent }]}>
                + Salva il tuo ultimo allenamento in Bacheca
              </Text>
            </Pressable>

            {social.feed.length === 0 ? (
              <View
                style={[
                  localStyles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={{ color: palette.muted, textAlign: 'center', lineHeight: 20 }}>
                  La tua bacheca highlights è vuota. Tocca il pulsante sopra o pubblica una sessione a fine allenamento per conservare i tuoi momenti migliori.
                </Text>
              </View>
            ) : (
              social.feed.map(post => (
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
                      </Text>
                      <Text style={{ color: palette.muted, fontSize: 11 }}>
                        {new Date(post.date).toLocaleDateString('it-IT')} ·{' '}
                        {formatDuration(post.durationSeconds)}
                      </Text>
                    </View>
                    <Pressable onPress={() => deletePost(post.id)} hitSlop={8}>
                      <Text style={appStyles.delete}>Elimina</Text>
                    </Pressable>
                  </View>

                  <Text
                    style={{ color: palette.text, fontSize: 16, fontWeight: '800', marginTop: 8 }}
                  >
                    {post.workoutName}
                  </Text>
                  <Text
                    style={{ color: palette.accent, fontSize: 12, fontWeight: '700', marginTop: 3 }}
                  >
                    {post.setsCount} serie · {formatVolume(post.volumeKg, unit)}
                  </Text>
                  {post.prHighlight ? (
                    <Text style={{ color: palette.text, fontSize: 12, marginTop: 4 }}>
                      🏆 {post.prHighlight}
                    </Text>
                  ) : null}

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
                    <Pressable
                      onPress={() => {
                        const msg = buildWhatsAppSummary(
                          post.workoutName,
                          post.durationSeconds,
                          post.setsCount,
                          post.volumeKg,
                          unit,
                          post.prHighlight ? [post.prHighlight] : []
                        );
                        void shareViaWhatsApp(msg);
                      }}
                      style={[
                        localStyles.reactPill,
                        { backgroundColor: palette.light, borderColor: palette.border },
                      ]}
                    >
                      <Text style={{ color: palette.accent, fontSize: 11, fontWeight: '800' }}>
                        📲 Invia
                      </Text>
                    </Pressable>
                  </View>

                  {post.comments.length > 0 ? (
                    <View style={[localStyles.commentsBox, { borderTopColor: palette.border }]}>
                      {post.comments.map(c => (
                        <Text key={c.id} style={{ color: palette.text, fontSize: 12, marginTop: 4 }}>
                          <Text style={{ fontWeight: '800', color: palette.accent }}>
                            {c.author}:{' '}
                          </Text>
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
                      placeholder="Aggiungi una nota personale..."
                      placeholderTextColor={palette.muted}
                      onSubmitEditing={() => addComment(post.id)}
                    />
                    <Pressable
                      onPress={() => addComment(post.id)}
                      style={[localStyles.sendBtn, { backgroundColor: palette.accent }]}
                    >
                      <Text style={{ color: palette.accentText, fontWeight: '800', fontSize: 12 }}>
                        Salva
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </>
        ) : (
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

            <Text style={[appStyles.label, { color: palette.muted }]}>NOME ATLETA</Text>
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

            <Text style={[appStyles.label, { color: palette.muted }]}>MOTTO / BIO</Text>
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
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 12,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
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
    fontSize: 16,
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
  avatarPick: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
