-- SUPERSEDED / DO NOT RUN: the dashboard was removed and live policies
-- were reverted to listed-admin only. Running this would lock admins out.
-- Kept for history only.

-- TAKWEEN admin: password + email code.
-- A password-only session must NOT reach admin data. The session that opens
-- the dashboard is created by verifying the 6-digit email code, so its JWT
-- amr claim contains an "otp" entry. These policies require both: listed
-- admin AND otp-verified session.
create or replace function public.is_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users a where a.user_id = auth.uid())
     and exists (
       select 1
       from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as e
       where e ->> 'method' = 'otp'
     );
$$;

drop policy if exists "admins manage requests" on public.requests;
create policy "admins manage requests" on public.requests
for all to authenticated
using (public.is_verified_admin())
with check (public.is_verified_admin());

drop policy if exists "admins manage sites" on public.sites;
create policy "admins manage sites" on public.sites
for all to authenticated
using (public.is_verified_admin())
with check (public.is_verified_admin());

drop policy if exists "admins manage settings" on public.site_settings;
create policy "admins manage settings" on public.site_settings
for all to authenticated
using (public.is_verified_admin())
with check (public.is_verified_admin());
