-- Beat Vault Afrika - Supabase schema (free tier)
-- Run this once in Supabase Dashboard -> SQL Editor -> New query -> Run.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Producers (mirrors auth.users, public profile data only)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  slug text unique,
  bio text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Beats listed in the marketplace
-- ---------------------------------------------------------------------------
create table if not exists public.beats (
  id uuid primary key default gen_random_uuid(),
  producer_id uuid references public.profiles (id) on delete set null,
  title text not null,
  genre text not null,
  bpm integer check (bpm between 40 and 300),
  musical_key text,
  duration_seconds integer,
  price_cents integer not null default 800,
  audio_path text,
  cover_url text,
  description text,
  status text not null default 'published' check (status in ('draft', 'pending', 'published', 'rejected')),
  plays integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists beats_genre_idx on public.beats (genre);
create index if not exists beats_status_idx on public.beats (status);

-- ---------------------------------------------------------------------------
-- Orders (one row per licence purchase)
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  local_id text,
  beat_id uuid references public.beats (id) on delete set null,
  title text,
  producer_slug text,
  genre text,
  license text not null,
  price numeric(10, 2) not null,
  fee numeric(10, 2) not null default 0,
  total numeric(10, 2) not null,
  producer_payout numeric(10, 2) not null default 0,
  buyer_name text,
  buyer_email text,
  project text,
  country text,
  payment_method text,
  payment_reference text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded')),
  created_at timestamptz not null default now()
);

create index if not exists orders_created_idx on public.orders (created_at desc);

-- ---------------------------------------------------------------------------
-- Uploads waiting for review
-- ---------------------------------------------------------------------------
create table if not exists public.beat_uploads (
  id uuid primary key default gen_random_uuid(),
  local_id text,
  producer_id uuid references public.profiles (id) on delete set null,
  title text not null,
  producer_name text,
  genre text,
  bpm integer,
  description text,
  license text,
  file_name text,
  file_size bigint,
  file_type text,
  audio_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.beats enable row level security;
alter table public.orders enable row level security;
alter table public.beat_uploads enable row level security;

-- Profiles: public read, owner write
drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles
  for select using (true);

drop policy if exists "own profile write" on public.profiles;
create policy "own profile write" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- Beats: published beats are public; producers manage their own
drop policy if exists "published beats are public" on public.beats;
create policy "published beats are public" on public.beats
  for select using (status = 'published' or producer_id = auth.uid());

drop policy if exists "producers manage own beats" on public.beats;
create policy "producers manage own beats" on public.beats
  for all using (producer_id = auth.uid()) with check (producer_id = auth.uid());

-- Orders: anonymous checkout inserts allowed; reads restricted to the producer
drop policy if exists "anyone can create an order" on public.orders;
create policy "anyone can create an order" on public.orders
  for insert with check (true);

drop policy if exists "producers read own orders" on public.orders;
create policy "producers read own orders" on public.orders
  for select using (
    producer_slug in (
      select slug from public.profiles where id = auth.uid()
    )
  );

-- Uploads: anyone can submit, producer reads their own, service role approves
drop policy if exists "anyone can submit an upload" on public.beat_uploads;
create policy "anyone can submit an upload" on public.beat_uploads
  for insert with check (true);

drop policy if exists "producers read own uploads" on public.beat_uploads;
create policy "producers read own uploads" on public.beat_uploads
  for select using (producer_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Table privileges (RLS above still decides which rows each role sees)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant insert, update, delete on public.profiles to authenticated;

grant select on public.beats to anon, authenticated;
grant insert, update, delete on public.beats to authenticated;

grant insert on public.orders to anon, authenticated;
grant select on public.orders to authenticated;

grant insert on public.beat_uploads to anon, authenticated;
grant select on public.beat_uploads to authenticated;

-- ---------------------------------------------------------------------------
-- Storage bucket for audio (run once; safe if it already exists)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('beat-audio', 'beat-audio', true)
on conflict (id) do nothing;

drop policy if exists "beat audio is public" on storage.objects;
create policy "beat audio is public" on storage.objects
  for select using (bucket_id = 'beat-audio');

drop policy if exists "authenticated uploads" on storage.objects;
create policy "authenticated uploads" on storage.objects
  for insert to authenticated with check (bucket_id = 'beat-audio');
