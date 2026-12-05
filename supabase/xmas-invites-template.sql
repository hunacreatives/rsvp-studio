-- The three free Christmas party invites (src/pages/wedding-sites/templates/xmas-*): LISTED in the
-- builder's gallery and offered by Bunot after an exchange is set up. Safe to re-run (includes
-- Office desk, so it doesn't matter whether xmas-desk-template.sql ran first).
-- Run on LIVE (ubonzkfflxqwcwlbemmy) before pushing.

insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('xmas-desk', 'Office desk', 'code', 'free', 'listed', '{}', 5),
  ('xmas-table', 'The gift table', 'code', 'free', 'listed', '{}', 6),
  ('xmas-raffle', 'Raffle night', 'code', 'free', 'listed', '{}', 7)
on conflict (id) do update
  set label = excluded.label, tier = 'free', status = 'listed', sort = excluded.sort, updated_at = now();

-- Check: should list all three as free | listed
select id, label, tier, status from templates where id like 'xmas-%' order by sort;
