-- ── Instagram reels ──────────────────────────────────────────────────────────
create table if not exists instagram_reels (
  id                    uuid default gen_random_uuid() primary key,
  user_id               uuid references auth.users on delete cascade not null,
  topic                 text not null,
  niche                 text,
  background_style      text default 'dark_tech',
  overlay_style         text default 'bokeh_orbs',
  research              jsonb,
  hook_text             text,
  script                jsonb,  -- { full_script, caption_segments[], key_stats[], cta_text }
  audio_storage_path    text,
  audio_public_url      text,
  heygen_video_id       text,
  heygen_video_url      text,
  composed_video_path   text,
  composed_video_url    text,
  thumbnail_url         text,
  instagram_media_id    text,
  instagram_permalink   text,
  pipeline_status       text not null default 'pending',
  -- pending → researching → scripting → voicing → rendering → compositing → uploading → done | failed
  pipeline_error        text,
  automated             boolean default false,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

alter table instagram_reels enable row level security;
create policy "Users can CRUD own reels" on instagram_reels
  for all using (auth.uid() = user_id);

create trigger update_instagram_reels_updated_at
  before update on instagram_reels
  for each row execute procedure update_updated_at_column();

-- ── Instagram OAuth tokens ────────────────────────────────────────────────────
create table if not exists instagram_tokens (
  id                    uuid default gen_random_uuid() primary key,
  user_id               uuid references auth.users on delete cascade not null unique,
  access_token          text not null,
  expires_at            timestamptz,
  instagram_user_id     text,
  instagram_username    text,
  page_id               text,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

alter table instagram_tokens enable row level security;
create policy "Users can view own instagram tokens"   on instagram_tokens for select using (auth.uid() = user_id);
create policy "Users can insert own instagram tokens" on instagram_tokens for insert with check (auth.uid() = user_id);
create policy "Users can update own instagram tokens" on instagram_tokens for update using (auth.uid() = user_id);

-- Add Instagram toggle to existing schedules table
alter table schedules add column if not exists instagram_active boolean default false;

-- ── Storage bucket for composed reels ────────────────────────────────────────
insert into storage.buckets (id, name, public)
  values ('snip-z-reels', 'snip-z-reels', true)
  on conflict (id) do nothing;

create policy "Public read for reels" on storage.objects
  for select using (bucket_id = 'snip-z-reels');

create policy "Service role can upload reels" on storage.objects
  for insert with check (bucket_id = 'snip-z-reels');

-- ── pg_cron: Instagram orchestrator every hour ────────────────────────────────
-- Run after applying with service role key substituted (see README)
-- select cron.schedule(
--   'snip-z-instagram-orchestrator',
--   '30 * * * *',   -- offset by 30min from YouTube orchestrator
--   $$
--   select net.http_post(
--     url := 'https://wkdievbnnrzpjkawgeyt.supabase.co/functions/v1/instagram-orchestrator',
--     headers := '{"Authorization": "Bearer YOUR_SUPABASE_SERVICE_ROLE_KEY", "Content-Type": "application/json"}'::jsonb,
--     body := '{}'::jsonb
--   );
--   $$
-- );
--
-- select cron.schedule(
--   'snip-z-instagram-completer',
--   '*/3 * * * *',
--   $$
--   select net.http_post(
--     url := 'https://wkdievbnnrzpjkawgeyt.supabase.co/functions/v1/instagram-completer',
--     headers := '{"Authorization": "Bearer YOUR_SUPABASE_SERVICE_ROLE_KEY", "Content-Type": "application/json"}'::jsonb,
--     body := '{}'::jsonb
--   );
--   $$
-- );
