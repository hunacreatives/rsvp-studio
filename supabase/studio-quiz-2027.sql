-- Studio → Projects → 2027 quiz (Dec 25 2026). ADDITIVE, safe to re-run. Run on LIVE
-- (ubonzkfflxqwcwlbemmy) BEFORE the push. One staff-only function that only reads, and the
-- counter now uses Manila days. No table changes, nothing already counted is lost.
-- Counts only: no names, no email addresses, no answers.

create or replace function quiz2027_count(p_event text) returns void
language sql security definer set search_path = public as $$
  insert into quiz2027_counts (day, event, n) values ((now() at time zone 'Asia/Manila')::date, left(p_event, 20), 1)
  on conflict (day, event) do update set n = quiz2027_counts.n + 1
$$;
revoke all on function quiz2027_count(text) from public, anon, authenticated;
grant execute on function quiz2027_count(text) to service_role;

create or replace function studio_quiz2027_usage()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if not coalesce(is_staff(), false) then raise exception 'NOT_ALLOWED'; end if;
  return jsonb_build_object(
    -- every counter so far: {"open": 12, "finish": 7, ...}
    'totals', coalesce((select jsonb_object_agg(e.event, e.n) from (select event, sum(n) as n from quiz2027_counts group by event) e), '{}'::jsonb),
    'emails', (select count(*) from quiz2027_reports),
    'on_map', (select count(*) from quiz2027_people),
    'days', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'opened', d.opened, 'finished', d.finished) order by d.day)
      from (
        select day::date as day,
          (select coalesce(sum(n), 0) from quiz2027_counts c where c.day = g.day::date and c.event in ('open', 'open_friend')) as opened,
          (select coalesce(sum(n), 0) from quiz2027_counts c where c.day = g.day::date and c.event = 'finish') as finished
        from generate_series(
          coalesce((select min(day) from quiz2027_counts), (now() at time zone 'Asia/Manila')::date),
          (now() at time zone 'Asia/Manila')::date,
          interval '1 day'
        ) as g(day)
      ) d
    ), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(jsonb_build_object('country', c.country, 'n', c.n) order by c.n desc, c.country) from (select country, count(*) as n from quiz2027_people group by country) c), '[]'::jsonb),
    'characters', coalesce((select jsonb_agg(jsonb_build_object('name', c.me, 'n', c.n) order by c.n desc, c.me) from (select me, count(*) as n from quiz2027_people group by me) c), '[]'::jsonb)
  );
end;
$$;
revoke all on function studio_quiz2027_usage() from public, anon;
grant execute on function studio_quiz2027_usage() to authenticated;

-- Check: expect 1 and false.
select (select count(*) from pg_proc where proname = 'studio_quiz2027_usage') as fn,
  has_function_privilege('anon', 'studio_quiz2027_usage()', 'execute') as visitors_can_read;
