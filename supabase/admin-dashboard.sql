-- TAKWEEN separate admin dashboard permissions. Run once in Supabase SQL Editor.
-- Safe to re-run. Visitors stay unable to read/update/delete customer requests.
alter table public.requests drop constraint if exists requests_status_allowed;
alter table public.requests add constraint requests_status_allowed
  check (status in ('جديد','قيد المتابعة','تم التواصل','مغلق','مؤرشف'));

grant select, update, delete on public.requests to authenticated;
grant select, insert, update, delete on public.site_settings to authenticated;
grant select, insert, update, delete on public.sites to authenticated;
grant select on public.admin_users to authenticated;
revoke update, delete, truncate, references, trigger on all tables in schema public from anon;

drop policy if exists "admins manage requests" on public.requests;
create policy "admins manage requests" on public.requests for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "admins manage settings" on public.site_settings;
create policy "admins manage settings" on public.site_settings for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "admins manage sites" on public.sites;
create policy "admins manage sites" on public.sites for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "admin reads own membership" on public.admin_users;
create policy "admin reads own membership" on public.admin_users for select to authenticated
using (user_id = auth.uid());
