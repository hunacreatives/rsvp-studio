-- RSVP Studio — Bunot follow-ups (Dec 9 2026). ADDITIVE, safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy)
-- BEFORE pushing the matching code. Needs bunot-seen.sql (already run).
-- The daily job (api/support-cron.ts, ~9 AM Manila) emails the organizer 1 and 3 days after the draw
-- when some people still haven't opened their paper. nudges_sent counts them (claimed before sending);
-- a new draw date starts the count again.

alter table bunot_groups add column if not exists nudges_sent smallint not null default 0;
alter table bunot_groups add column if not exists last_nudged_on date;

create or replace function bunot_draw_day_reset() returns trigger
language plpgsql as $$
begin
  if new.draw_on is distinct from old.draw_on then
    new.draw_day_mailed_at := null;
    new.nudges_sent := 0;
    new.last_nudged_on := null;
  end if;
  return new;
end;
$$;

-- The organizer can always copy someone's personal link (it still needs that person's PIN, and wrong
-- guesses are capped). Before, it vanished once they set a PIN, so a guest who set one before the draw and
-- lost the email had no way back. bunot_status as in bunot-seen.sql, with the token always sent.
create or replace function bunot_status(p_group uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare g bunot_groups := bunot_assert_owner(p_group);
begin
  perform bunot_maybe_draw(p_group);
  select * into g from bunot_groups where id = p_group;
  return bunot_group_json(g) || jsonb_build_object('id', g.id, 'event_id', g.event_id, 'open_link', g.open_link, 'revealed', g.revealed_at is not null, 'people', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', p.id, 'name', p.name, 'pair', p.pair_key, 'by_rsvp', p.rsvp_id is not null,
             'left', p.left_at is not null,
             'looked', s.claimed_at is not null,
             'seen', s.claimed_at is not null and s.seen_at is not null,
             'flagged', s.flagged_at is not null,
             'wished', jsonb_array_length(s.wishes) > 0,
             'in_draw', s.receiver_id is not null,
             'token', s.token) order by p.sort, p.created_at)
      from bunot_people p join bunot_secrets s on s.person_id = p.id
     where p.group_id = p_group), '[]'::jsonb));
end;
$$;
grant execute on function bunot_status(uuid) to authenticated;

-- check: exchanges that are drawn, not revealed, and how many reminders each has had
select name, draw_on, drawn_at::date as drawn, party_date, nudges_sent from bunot_groups
 where drawn_at is not null and revealed_at is null order by drawn_at desc;
