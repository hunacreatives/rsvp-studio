-- Bunot draw day (Dec 6 2026). ADDITIVE, safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE the push.
-- On each exchange's draw date, the daily job (api/support-cron.ts, ~9 AM Manila) draws the names if they
-- aren't drawn yet, then emails everyone who joined by RSVP ("Names are drawn, open your paper") and the
-- organizer ("Today's the draw, post the reminder in the group chat"). Once per exchange:
-- draw_day_mailed_at is claimed before sending. Changing the draw date clears it, so the new date gets its emails.

alter table bunot_groups add column if not exists draw_day_mailed_at timestamptz;

create or replace function bunot_draw_day_reset() returns trigger
language plpgsql as $$
begin
  if new.draw_on is distinct from old.draw_on then new.draw_day_mailed_at := null; end if;
  return new;
end;
$$;
drop trigger if exists bunot_draw_day_reset on bunot_groups;
create trigger bunot_draw_day_reset before update of draw_on on bunot_groups
  for each row execute function bunot_draw_day_reset();

-- The job draws through bunot_maybe_draw (it checks the date, the kind and the 3-person minimum itself).
grant execute on function bunot_maybe_draw(uuid) to service_role;

-- Check: the column exists, and which exchanges have a draw date coming up.
select id, name, kind, join_mode, draw_on, drawn_at is not null as drawn, draw_day_mailed_at
from bunot_groups where draw_on is not null order by draw_on;
