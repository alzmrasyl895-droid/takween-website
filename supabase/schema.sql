-- TAKWEEN database schema (run this once in Supabase SQL Editor)
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  business text,
  details text,
  status text not null default 'جديد',
  created_at timestamptz not null default now()
);

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'متاجر',
  tag text,
  desc text,
  image text not null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value text not null default ''
);

alter table public.admin_users enable row level security;
alter table public.requests enable row level security;
alter table public.sites enable row level security;
alter table public.site_settings enable row level security;

-- Public visitors can submit requests, but cannot read or edit them.
drop policy if exists "public can submit requests" on public.requests;
create policy "public can submit requests" on public.requests
for insert to anon, authenticated
with check (
  status = 'جديد'
  and char_length(btrim(name)) between 2 and 80
  and phone ~ '^[0-9+ ]{9,15}$'
  and (business is null or char_length(business) <= 120)
  and (details is null or char_length(details) <= 1000)
);

-- Only listed admins can read/update/delete requests and manage site content.
drop policy if exists "admins manage requests" on public.requests;
create policy "admins manage requests" on public.requests
for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "public read published sites" on public.sites;
create policy "public read published sites" on public.sites
for select to anon, authenticated using (published = true);

drop policy if exists "admins manage sites" on public.sites;
create policy "admins manage sites" on public.sites
for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings" on public.site_settings
for select to anon, authenticated using (key in ('whatsapp', 'instagram'));

drop policy if exists "admins manage settings" on public.site_settings;
create policy "admins manage settings" on public.site_settings
for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- IMPORTANT: create your user in Supabase Authentication first, then run:
-- insert into public.admin_users (user_id) values ('YOUR-AUTH-USER-UUID');

-- After first setup also run supabase/security-hardening.sql once.
