-- TAKWEEN security hardening — run once in Supabase SQL Editor.
-- Safe to re-run. Does not delete data.

-- 0) Defaults the public form relies on (it sends only
--    name, phone, business, details — never status or timestamps).
alter table public.requests
  alter column status set default 'جديد',
  alter column created_at set default now();

-- 1) Request spam / abuse limits at the database level (client checks
--    can be bypassed, these cannot).
alter table public.requests
  drop constraint if exists requests_name_len,
  drop constraint if exists requests_phone_len,
  drop constraint if exists requests_business_len,
  drop constraint if exists requests_details_len,
  drop constraint if exists requests_status_allowed;
alter table public.requests
  add constraint requests_name_len check (char_length(btrim(name)) between 2 and 80),
  add constraint requests_phone_len check (phone ~ '^[0-9+ ]{9,15}$'),
  add constraint requests_business_len check (business is null or char_length(business) <= 120),
  add constraint requests_details_len check (details is null or char_length(details) <= 1000),
  add constraint requests_status_allowed check (status in ('جديد','قيد المتابعة','تم التواصل','مغلق','مؤرشف'));

-- Public may only create a fresh request with sane fields — never pick
-- its own status, id, or timestamp.
drop policy if exists "public can submit requests" on public.requests;
create policy "public can submit requests" on public.requests
for insert to anon, authenticated
with check (
  status = 'جديد'
  and char_length(btrim(name)) between 2 and 80
  and phone ~ '^[0-9+ ]{9,15}$'
  and (business is null or char_length(business) <= 120)
  and (details is null or char_length(details) <= 1000)
  and created_at > now() - interval '5 minutes'
  and created_at < now() + interval '5 minutes'
);

-- 2) Only the two public contact settings are readable by visitors.
--    Anything else stored in site_settings stays private.
drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings" on public.site_settings
for select to anon, authenticated
using (key in ('whatsapp', 'instagram'));

-- 3) Least-privilege table grants (RLS still applies on top).
revoke all on public.admin_users from anon, authenticated;
revoke all on public.requests from anon;
-- Column-level: visitors can never set status/id/created_at/branch_id.
grant insert (name, phone, business, details) on public.requests to anon, authenticated;
revoke all on public.sites from anon;
grant select on public.sites to anon;
revoke all on public.site_settings from anon;
grant select on public.site_settings to anon;

-- 4) Admin check function: not callable by anonymous visitors.
--    (Exists only if email-code-security.sql was ever applied.)
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'is_verified_admin') then
    execute 'revoke execute on function public.is_verified_admin() from public, anon';
    execute 'grant execute on function public.is_verified_admin() to authenticated';
  end if;
end $$;

-- Branches (if created): nothing for anonymous visitors.
do $$
begin
  if to_regclass('public.branches') is not null then
    execute 'revoke all on public.branches from anon';
  end if;
end $$;
