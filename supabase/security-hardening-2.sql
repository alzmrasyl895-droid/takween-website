-- TAKWEEN max hardening 2 — run once in Supabase SQL Editor. Safe to re-run.
-- Rate limit: max 3 requests per phone per hour, max 30 requests/hour total.
create or replace function public.requests_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.requests where phone = new.phone and created_at > now() - interval '1 hour') >= 3 then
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
-- No public updates/deletes anywhere; RLS on every public table.
alter table public.requests enable row level security;
alter table public.site_settings enable row level security;
alter table public.sites enable row level security;
alter table public.admin_users enable row level security;
-- anon only: revoking authenticated here would break the admin dashboard
-- (admin-dashboard.sql re-grants it; order must not matter).
revoke update, delete, truncate, references, trigger on all tables in schema public from anon;
