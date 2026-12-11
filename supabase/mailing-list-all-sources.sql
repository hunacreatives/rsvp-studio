-- RSVP Studio: Studio → Mailing list shows every email we have, grouped by how we got it (Dec 12 2026).
-- Run on LIVE (ubonzkfflxqwcwlbemmy) before pushing. Safe to re-run. Reads only; changes no data.
--
-- One row per email (lowercased), filed under the FIRST way we got it, with any other ways listed too:
--   signup   "Notify me" / news sign-ups            launch_signups (source not 'account')
--   account  made an account                         profiles + launch_signups 'account'
--   guest    RSVP'd on an event website              rsvps + the old per-event tables (events.table_name)
--   invite   on a host's invite list / Save the Date invitees.contact (emails only, not mobiles)
--   lead     sent an inquiry form                    enquiries (not spam)
--   partner  partner / coordinator                   partners
--   cohost   invited to help run an event            event_invites
--   client   invited to a project we built for them  events.client_email
-- Left off: staff, @thersvpstudio.com / @hunacreatives.com, test addresses (example.com, *.test …),
-- and the cold outreach list (outreach_contacts), which never gave us their email.
-- New emails show up by themselves: this reads the source tables each time the page opens.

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

-- Check (in the SQL editor you're not "staff", so test the parts instead): expect a count per way.
select 'signup' as way, count(*) from launch_signups where source is distinct from 'account'
union all select 'account', count(*) from profiles where not coalesce(is_staff, false) and email is not null
union all select 'guest', count(*) from rsvps where email is not null
union all select 'invite', count(*) from invitees where contact like '%@%'
union all select 'lead', count(*) from enquiries where status <> 'spam' and email is not null
union all select 'function', count(*) from pg_proc where proname = 'studio_mailing_list';
