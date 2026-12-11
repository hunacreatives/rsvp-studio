-- RSVP Studio — Bunot "Opened" after a redraw (Dec 11 2026). Safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy).
-- No app code change: the pill already reads `seen` from bunot_status.
--
-- Bug: "Redraw everyone" hands out new names but never cleared seen_at, so everyone who had opened
-- their old paper still showed "Opened". Now any change to someone's pick (full redraw, a reset,
-- a swap, a reslot) clears their seen_at. They show "Not yet" until bunot_me hands them the new
-- name. If a redraw happens to give someone the same name, they keep "Opened".

create or replace function bunot_pick_unseen() returns trigger
language plpgsql as $$
begin
  new.seen_at := null;
  return new;
end;
$$;
drop trigger if exists bunot_pick_unseen on bunot_secrets;
create trigger bunot_pick_unseen before update of receiver_id on bunot_secrets
  for each row when (old.receiver_id is distinct from new.receiver_id)
  execute function bunot_pick_unseen();

-- Preview: who the backfill below will flip back to "Not yet" (opened before the latest draw, or
-- before their pick last changed).
select g.name as exchange, p.name, s.seen_at, g.drawn_at, s.pick_changed_at
  from bunot_secrets s
  join bunot_people p on p.id = s.person_id
  join bunot_groups g on g.id = p.group_id
 where s.seen_at is not null
   and (s.seen_at < g.drawn_at or s.seen_at < s.pick_changed_at)
 order by g.name, p.name;

-- Backfill: existing exchanges that were already redrawn.
update bunot_secrets s
   set seen_at = null
  from bunot_people p join bunot_groups g on g.id = p.group_id
 where p.id = s.person_id
   and s.seen_at is not null
   and (s.seen_at < g.drawn_at or s.seen_at < s.pick_changed_at);

-- Check: seen | claimed | people per exchange (seen <= claimed)
select g.name, count(*) filter (where s.seen_at is not null) as seen,
       count(*) filter (where s.claimed_at is not null) as claimed, count(*) as people
  from bunot_secrets s join bunot_people p on p.id = s.person_id join bunot_groups g on g.id = p.group_id
 group by g.name order by g.name;
