-- ─────────────────────────────────────────────────────────────
--  Snip-Z – Supabase Schema
--  Run this in the Supabase SQL editor (Dashboard → SQL Editor)
-- ─────────────────────────────────────────────────────────────

create extension if not exists "pgcrypto";
create extension if not exists "pg_cron";       -- for scheduled triggers

-- ── Profiles ─────────────────────────────────────────────────
create table if not exists profiles (
  id                    uuid references auth.users on delete cascade primary key,
  full_name             text,
  avatar_url            text,
  niche                 text,
  heygen_avatar_id      text,
  elevenlabs_voice_id   text,
  onboarding_complete   boolean default false,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

alter table profiles enable row level security;
create policy "Users can view own profile"   on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ── Plans & Schedules ─────────────────────────────────────────
-- plan controls how many videos/week the automation produces
create table if not exists schedules (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references auth.users on delete cascade not null unique,
  plan        text not null default 'starter',  -- starter | growth | pro
  videos_per_week int not null default 3,        -- 3 | 7 | 21
  run_days    text[] default array['mon','wed','fri'],  -- days of week to publish
  run_time    time not null default '09:00',     -- local time to publish
  timezone    text not null default 'UTC',
  active      boolean default true,
  next_run    timestamptz,
  last_run    timestamptz,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

alter table schedules enable row level security;
create policy "Users can CRUD own schedule" on schedules for all using (auth.uid() = user_id);

-- ── Videos ───────────────────────────────────────────────────
create table if not exists videos (
  id                  uuid default gen_random_uuid() primary key,
  user_id             uuid references auth.users on delete cascade not null,
  -- pipeline inputs
  topic               text not null,
  niche               text,
  research            jsonb,
  -- pipeline outputs
  script              jsonb,
  audio_storage_path  text,     -- path in Supabase Storage bucket
  audio_public_url    text,
  heygen_video_id     text,
  video_url           text,
  thumbnail_url       text,
  youtube_video_id    text,
  youtube_url         text,
  youtube_studio_url  text,
  -- pipeline state machine
  pipeline_status     text not null default 'pending',
  -- pending → researching → scripting → voicing → rendering →
  -- thumbnailing → uploading → done | failed
  pipeline_error      text,
  automated           boolean default true,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

alter table videos enable row level security;
create policy "Users can CRUD own videos" on videos for all using (auth.uid() = user_id);

-- ── updated_at trigger ────────────────────────────────────────
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger set_profiles_updated_at  before update on profiles  for each row execute procedure set_updated_at();
create trigger set_schedules_updated_at before update on schedules for each row execute procedure set_updated_at();
create trigger set_videos_updated_at    before update on videos    for each row execute procedure set_updated_at();

-- ── YouTube OAuth tokens ─────────────────────────────────────
create table if not exists youtube_tokens (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid references auth.users on delete cascade not null unique,
  access_token  text not null,
  refresh_token text not null,
  expiry_date   bigint,
  channel_id    text,
  channel_title text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

alter table youtube_tokens enable row level security;
create policy "Users can CRUD own youtube tokens" on youtube_tokens for all using (auth.uid() = user_id);
create trigger set_youtube_tokens_updated_at before update on youtube_tokens for each row execute procedure set_updated_at();

-- ── Storage bucket for audio files ───────────────────────────
insert into storage.buckets (id, name, public)
values ('snip-z-audio', 'snip-z-audio', true)
on conflict (id) do nothing;

create policy "Users upload own audio"
  on storage.objects for insert
  with check (bucket_id = 'snip-z-audio' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Public read audio"
  on storage.objects for select
  using (bucket_id = 'snip-z-audio');

-- ── pg_cron: trigger orchestrator every hour ──────────────────
-- This calls the pipeline-orchestrator edge function every hour.
-- Replace <YOUR_PROJECT_REF> and <YOUR_SERVICE_ROLE_KEY> with your values.
--
select cron.schedule(
  'snip-z-hourly-pipeline',
  '0 * * * *',
  $$
  select net.http_post(
    url := 'https://wkdievbnnrzpjkawgeyt.supabase.co/functions/v1/pipeline-orchestrator',
    headers := '{"Authorization": "Bearer YOUR_SUPABASE_SERVICE_ROLE_KEY", "Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

select cron.schedule(
  'snip-z-video-completer',
  '*/3 * * * *',
  $$
  select net.http_post(
    url := 'https://wkdievbnnrzpjkawgeyt.supabase.co/functions/v1/video-completer',
    headers := '{"Authorization": "Bearer YOUR_SUPABASE_SERVICE_ROLE_KEY", "Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
