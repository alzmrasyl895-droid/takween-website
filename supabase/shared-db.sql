-- TAKWEEN shared database layer (run ONCE in Supabase SQL Editor)
-- Links: main platform + 10 demos (branches) + assistant leads + demo orders + events.
-- Existing tables (requests/sites/site_settings/admin_users/ar_*) are untouched.
-- Visitor: INSERT only, never reads others' data. Admin (admin_users): full manage.
create extension if not exists pgcrypto;

-- 1) Demos = branches of the platform (main platform is the head branch)
create table if not exists public.demos (
  slug text primary key,
  name text not null,
  category text not null check (category in ('مطعم','كافيه','مخبز','ملابس','بقالة','ورود')),
  path text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.demos (slug,name,category,path) values
 ('mazaq','مطعم مذاق','مطعم','/demo/mazaq'),
 ('dar-shawarma','دار الشاورما','مطعم','/demo/dar-shawarma'),
 ('burger-house','برجر هاوس','مطعم','/demo/burger-house'),
 ('mandi-aldar','مندي الدار','مطعم','/demo/mandi-aldar'),
 ('oat-ember','شوفان وجمر','كافيه','/oat-ember'),
 ('cafe-layl','مقهى ليل','كافيه','/demo/cafe-layl'),
 ('lawz-bakery','مخبز لوز','مخبز','/demo/lawz-bakery'),
 ('dar-anaqa','دار الأناقة','ملابس','/demo/dar-anaqa'),
 ('souq-alkhayr','سوبرماركت الخير','بقالة','/demo/souq-alkhayr'),
 ('ward-wa-hadaya','ورد وهدايا','ورود','/demo/ward-wa-hadaya')
on conflict (slug) do update set name=excluded.name, category=excluded.category, path=excluded.path, active=true;

-- Client branches (real branches of a client store later; platform row = head)
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  demo_slug text references public.demos(slug) on delete set null,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  city text check (city is null or char_length(city) <= 60),
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9+ ]{9,15}$'),
  is_main boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.branches add column if not exists demo_slug text references public.demos(slug) on delete set null;
alter table public.branches add column if not exists is_main boolean not null default false;
insert into public.branches (name,city,is_main)
select 'منصة تكوين — الفرع الرئيسي','الرياض',true
where not exists (select 1 from public.branches where is_main);

-- 2) Assistant / platform leads (saved only on explicit send tap, with consent flag)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'assistant' check (source in ('assistant','platform','demo')),
  demo_slug text references public.demos(slug) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  name text check (name is null or char_length(name) <= 80),
  phone text check (phone is null or phone ~ '^[0-9+ ]{9,15}$'),
  business text check (business is null or char_length(business) <= 120),
  category text check (category is null or category in ('مطعم','كافيه','مخبز','ملابس','بقالة','ورود')),
  city text check (city is null or char_length(city) <= 60),
  branches_count int check (branches_count is null or branches_count between 0 and 1000),
  need text check (need is null or char_length(need) <= 200),
  plan text check (plan is null or char_length(plan) <= 60),
  summary text check (summary is null or char_length(summary) <= 1000),
  consent boolean not null default false,
  status text not null default 'جديد' check (status in ('جديد','تم التواصل','مهتم','عميل','مؤرشف')),
  created_at timestamptz not null default now()
);

-- 3) Demo orders (trial checkout inside demos; no payment data ever)
create table if not exists public.demo_orders (
  id uuid primary key default gen_random_uuid(),
  demo_slug text not null references public.demos(slug) on delete restrict,
  branch_name text check (branch_name is null or char_length(branch_name) <= 80),
  order_no text check (order_no is null or char_length(order_no) <= 30),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items)='array' and jsonb_array_length(items) <= 50),
  total numeric(12,2) check (total is null or total between 0 and 1000000),
  customer_name text check (customer_name is null or char_length(customer_name) <= 80),
  customer_phone text check (customer_phone is null or customer_phone ~ '^[0-9+ ]{9,15}$'),
  status text not null default 'تجريبي' check (status in ('تجريبي','مؤرشف')),
  created_at timestamptz not null default now()
);

-- 4) Events (anonymous usage signals only; no personal data)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('demo_view','demo_order','assistant_lead','request_submit','match_view')),
  demo_slug text references public.demos(slug) on delete set null,
  source text check (source is null or char_length(source) <= 40),
  created_at timestamptz not null default now()
);

-- Link existing project requests into the shared layer (additive only)
alter table public.requests add column if not exists source text default 'platform';
alter table public.requests add column if not exists demo_slug text references public.demos(slug) on delete set null;
alter table public.requests add column if not exists branch_id uuid references public.branches(id) on delete set null;

create index if not exists leads_created_idx on public.leads(created_at desc);
create index if not exists leads_demo_idx on public.leads(demo_slug);
create index if not exists demo_orders_demo_idx on public.demo_orders(demo_slug, created_at desc);
create index if not exists events_demo_idx on public.events(demo_slug, created_at desc);

-- Anti-spam: max 5 leads / 10 demo orders per phone per hour (when phone given)
create or replace function public.shared_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; lim int; ph text;
begin
  -- to_jsonb: leads.phone vs demo_orders.customer_phone differ; direct
  -- new.<field> references fail on the other table's record type.
  ph := case when tg_table_name='leads' then to_jsonb(new)->>'phone'
             else to_jsonb(new)->>'customer_phone' end;
  if ph is null then return new; end if;
  if tg_table_name='leads' then
    select count(*) into n from public.leads where phone=ph and created_at > now()-interval '1 hour';
    lim := 5;
  else
    select count(*) into n from public.demo_orders where customer_phone=ph and created_at > now()-interval '1 hour';
    lim := 10;
  end if;
  if n >= lim then raise exception 'rate_limited'; end if;
  return new;
end $$;
drop trigger if exists leads_rate on public.leads;
create trigger leads_rate before insert on public.leads for each row execute function public.shared_rate_limit();
drop trigger if exists demo_orders_rate on public.demo_orders;
create trigger demo_orders_rate before insert on public.demo_orders for each row execute function public.shared_rate_limit();

-- RLS: visitor writes own row only; admin manages everything
alter table public.demos enable row level security;
alter table public.branches enable row level security;
alter table public.leads enable row level security;
alter table public.demo_orders enable row level security;
alter table public.events enable row level security;

revoke all on public.demos, public.branches, public.leads, public.demo_orders, public.events from anon;
grant select on public.demos to anon;
grant insert on public.leads, public.demo_orders, public.events to anon;
grant select, insert, update, delete on public.demos, public.branches, public.leads, public.demo_orders, public.events to authenticated;

drop policy if exists "public read demos" on public.demos;
create policy "public read demos" on public.demos for select to anon, authenticated using (active = true);
drop policy if exists "visitor inserts lead" on public.leads;
create policy "visitor inserts lead" on public.leads for insert to anon, authenticated
  with check (consent = true and status = 'جديد');
drop policy if exists "visitor inserts demo order" on public.demo_orders;
create policy "visitor inserts demo order" on public.demo_orders for insert to anon, authenticated
  with check (status = 'تجريبي');
drop policy if exists "visitor inserts event" on public.events;
create policy "visitor inserts event" on public.events for insert to anon, authenticated with check (true);

do $$ declare t text; begin
  foreach t in array array['demos','branches','leads','demo_orders','events'] loop
    execute format('drop policy if exists "admins manage %I" on public.%I', t, t);
    execute format('create policy "admins manage %I" on public.%I for all to authenticated using (exists (select 1 from public.admin_users a where a.user_id = auth.uid())) with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))', t, t);
  end loop;
end $$;

-- Admin reporting: every branch/demo with its leads, orders and views
create or replace view public.demo_stats with (security_invoker = true) as
select d.slug, d.name, d.category, d.path,
  (select count(*) from public.leads l where l.demo_slug=d.slug) as leads,
  (select count(*) from public.demo_orders o where o.demo_slug=d.slug) as demo_orders,
  (select count(*) from public.events e where e.demo_slug=d.slug) as events,
  (select count(*) from public.requests r where r.demo_slug=d.slug) as requests
from public.demos d;
revoke all on public.demo_stats from anon;
grant select on public.demo_stats to authenticated;
