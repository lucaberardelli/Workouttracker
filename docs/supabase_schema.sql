-- ============================================================================
-- Workout Tracker Pro — Supabase Schema Migration (Idempotente + RLS)
-- Eseguire nel SQL Editor di Supabase per abilitare sync esteso, social e feedback.
-- ============================================================================

-- 1. Misure corporee sincronizzate (#20, #62, #91)
create table if not exists public.body_metrics (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null,
  client_updated_at bigint not null default 0,
  deleted boolean not null default false,
  primary key (user_id, id)
);
alter table public.body_metrics enable row level security;
drop policy if exists "body_metrics_owner" on public.body_metrics;
create policy "body_metrics_owner" on public.body_metrics
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. Preferenze utente (#46-#57, #97)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_preferences enable row level security;
drop policy if exists "user_preferences_owner" on public.user_preferences;
create policy "user_preferences_owner" on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. Profili pubblici opzionali (#33)
create table if not exists public.social_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  handle text unique,
  bio text default '',
  avatar_emoji text default '🏋️',
  is_public boolean not null default false,
  share_workouts boolean not null default true,
  share_prs boolean not null default true,
  share_badges boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.social_profiles enable row level security;
drop policy if exists "social_profiles_read" on public.social_profiles;
create policy "social_profiles_read" on public.social_profiles
  for select using (is_public = true or auth.uid() = user_id);
drop policy if exists "social_profiles_write" on public.social_profiles;
create policy "social_profiles_write" on public.social_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Feed allenamenti amici, reazioni e commenti (#34, #36)
create table if not exists public.social_posts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_name text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.social_posts enable row level security;
drop policy if exists "social_posts_read" on public.social_posts;
create policy "social_posts_read" on public.social_posts
  for select using (true);
drop policy if exists "social_posts_owner_write" on public.social_posts;
create policy "social_posts_owner_write" on public.social_posts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. Feedback & Bug Report (#99)
create table if not exists public.app_feedback (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  category text not null,
  message text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.app_feedback enable row level security;
drop policy if exists "app_feedback_insert" on public.app_feedback;
create policy "app_feedback_insert" on public.app_feedback
  for insert with check (true);
drop policy if exists "app_feedback_read_own" on public.app_feedback;
create policy "app_feedback_read_own" on public.app_feedback
  for select using (auth.uid() = user_id);
