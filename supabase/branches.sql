-- TAKWEEN branches (optional upgrade; run once in Supabase SQL Editor)
-- The dashboard already works without this via site_settings JSON keys
-- ('branches' and 'request_branches'). Run this when you want first-class
-- branch rows and a branch_id column on requests for reporting at scale.
create extension if not exists pgcrypto;

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  whatsapp text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.requests
  add column if not exists branch_id uuid references public.branches(id) on delete set null;

alter table public.branches enable row level security;

drop policy if exists "admins manage branches" on public.branches;
create policy "admins manage branches" on public.branches
for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Requests per branch, for reporting:
-- select b.name, count(r.id) as requests
-- from public.branches b
-- left join public.requests r on r.branch_id = b.id
-- group by b.name order by requests desc;
