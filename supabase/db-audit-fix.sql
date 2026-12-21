-- TAKWEEN database audit fix — run once in Supabase SQL Editor (safe to re-run).
-- Indexes for the exact queries the site/dashboard run under load.
create index if not exists requests_created_at_idx on public.requests (created_at desc);
create index if not exists requests_phone_created_idx on public.requests (phone, created_at desc);
create index if not exists requests_status_idx on public.requests (status);
create index if not exists sites_published_slug_idx on public.sites (published, slug);
-- Rate limit must not be bypassed by spacing/formatting the same number.
create or replace function public.requests_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare digits text := regexp_replace(new.phone, '\D', '', 'g');
begin
  if (select count(*) from public.requests
      where regexp_replace(phone, '\D', '', 'g') = digits
        and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate limit: too many requests for this phone';
  end if;
  if (select count(*) from public.requests where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'rate limit: too many requests';
  end if;
  return new;
end $$;
revoke execute on function public.requests_rate_limit() from public, anon, authenticated;
drop trigger if exists requests_rate_limit_trg on public.requests;
create trigger requests_rate_limit_trg before insert on public.requests
for each row execute function public.requests_rate_limit();
-- Sanity constraints for dashboard-edited content (new rows; NOT VALID so
-- legacy rows can never make this script fail).
alter table public.sites drop constraint if exists sites_category_allowed;
alter table public.sites add constraint sites_category_allowed
  check (category in ('مطعم','كافيه','مخبز','ملابس','بقالة','ورود')) not valid;
alter table public.sites drop constraint if exists sites_title_len;
alter table public.sites add constraint sites_title_len
  check (char_length(btrim(title)) between 2 and 80) not valid;
alter table public.sites drop constraint if exists sites_image_https;
alter table public.sites add constraint sites_image_https
  check (image like 'https://%') not valid;
alter table public.site_settings drop constraint if exists site_settings_value_len;
alter table public.site_settings add constraint site_settings_value_len
  check (char_length(value) <= 300) not valid;
-- Dead code: drop the old email-code helper only if no policy uses it.
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
             where n.nspname='public' and p.proname='is_verified_admin')
     and not exists (select 1 from pg_policies
                     where schemaname='public'
                       and (coalesce(qual,'')||coalesce(with_check,'')) like '%is_verified_admin%') then
    execute 'drop function public.is_verified_admin()';
  end if;
end $$;
