-- Pamasko opens at midnight on Christmas (00:00 Dec 25 2026, Francis's call on Dec 23), instead
-- of midnight on New Year's. Midnight in each tree owner's own time zone, as before.
--
-- Moves the opening time for new trees (pamasko_opens) and for every tree already made. Nothing
-- else changes: gifts still close at that moment, and messages stay sealed until then.
--
-- Run once on live (ref ubonzkfflxqwcwlbemmy) BEFORE pushing the code. Safe to re-run.

create or replace function pamasko_opens(p_tz text) returns timestamptz
language sql stable as $$ select ('2026-12-25 00:00:00'::timestamp at time zone p_tz) $$;

update pamasko_trees set opens_at = pamasko_opens(tz) where opens_at is distinct from pamasko_opens(tz);

-- Check: every tree now opens at 00:00 Dec 25 local (in Manila that's 16:00 UTC on Dec 24).
select
  pamasko_opens('Asia/Manila') as manila_opens,
  (select count(*) from pamasko_trees) as trees,
  (select count(*) from pamasko_trees where opens_at <> pamasko_opens(tz)) as not_moved;
