-- RSVP Studio: unsubscribing from mailing-list emails (Dec 12 2026). ADDITIVE, safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE pushing the code that uses it (api/notify.ts ?op=unsubscribe).
--
-- Mailing-list sends (the Bunot Christmas email first) carry a signed "Unsubscribe" link per address
-- (support-mail.ts mailToken) and a one-click List-Unsubscribe header. Either one adds the address here.
-- Studio → Mailing list leaves them out from then on, and every send script skips them.
-- Only news is affected: RSVP confirmations and other emails about their own events still go out.

create table if not exists mail_optouts (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table mail_optouts enable row level security;
drop policy if exists "staff read mail optouts" on mail_optouts;
create policy "staff read mail optouts" on mail_optouts for select using (coalesce(is_staff(), false));
-- written only by the server (service role), never from the browser

-- studio_mailing_list(): as in mailing-list-all-sources.sql, without anyone who unsubscribed.
create or replace function studio_mailing_list()
returns table (email text, name text, source text, sources text[], events text[], first_seen timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare
  legacy text := '';
  r record;
begin
  if not coalesce(is_staff(), false) then
    raise exception 'Staff only' using errcode = '42501';
  end if;

  -- Old per-event RSVP tables (tercel_rsvps, francesjash_rsvps …), when they still exist.
  for r in
    select e.id, e.table_name from events e
    where e.table_name is not null
      and to_regclass(format('public.%I', e.table_name)) is not null
      and (select count(*) from information_schema.columns c
           where c.table_schema = 'public' and c.table_name = e.table_name
             and c.column_name in ('email', 'name', 'created_at')) = 3
  loop
    legacy := legacy || format(
      ' union all select t.email::text, t.name::text, ''guest'', %L::uuid, t.created_at::timestamptz from public.%I t',
      r.id, r.table_name);
  end loop;

  return query execute $q$
    with raw (email, name, source, event_id, at) as (
      select l.email, null::text, case when l.source = 'account' then 'account' else 'signup' end, null::uuid, l.created_at
        from launch_signups l
      union all select p.email, p.full_name, 'account', null, p.created_at
        from profiles p where not coalesce(p.is_staff, false)
      union all select x.email, x.name, 'guest', x.event_id, x.created_at from rsvps x
      union all select i.contact, i.name, 'invite', i.event_id, i.created_at
        from invitees i where i.contact like '%@%'
      union all select q.email, q.name, 'lead', q.event_id, q.created_at
        from enquiries q where q.status <> 'spam'
      union all select pa.email, pa.name, 'partner', null, pa.created_at from partners pa
      union all select v.email, null, 'cohost', v.event_id, v.created_at from event_invites v
      union all select e.client_email, e.client_name, 'client', e.id, coalesce(e.client_invited_at, e.created_at)
        from events e $q$ || legacy || $q$
    ),
    clean as (
      select lower(trim(raw.email)) as email, nullif(trim(raw.name), '') as name, raw.source, raw.event_id, raw.at
      from raw
      where raw.email is not null and lower(trim(raw.email)) ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    ),
    kept as (
      select c.* from clean c
      where c.email !~ '@([^@]+\.)?(example\.(com|net|org)|[^@]+\.(test|example|invalid|localhost))$'
        and c.email !~ '@(thersvpstudio|hunacreatives)\.com$'
        and not exists (select 1 from profiles s where coalesce(s.is_staff, false) and lower(s.email) = c.email)
        and not exists (select 1 from mail_optouts o where o.email = c.email)
    )
    select k.email::text,
      ((array_agg(k.name order by k.at) filter (where k.name is not null))[1])::text,
      ((array_agg(k.source order by k.at))[1])::text,
      array_agg(distinct k.source)::text[],
      coalesce(array_agg(distinct ev.name::text) filter (where ev.name is not null), '{}'::text[]),
      min(k.at)::timestamptz
    from kept k left join events ev on ev.id = k.event_id
    group by k.email
    order by min(k.at) desc
  $q$;
end $$;

revoke all on function studio_mailing_list() from public, anon;
grant execute on function studio_mailing_list() to authenticated;

-- Check: expect "mail_optouts | 0" and "function | 1".
select 'mail_optouts' as what, count(*) from mail_optouts
union all select 'function', count(*) from pg_proc where proname = 'studio_mailing_list';
