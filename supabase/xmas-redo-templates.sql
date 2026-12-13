-- Dec 14 2026: the Christmas-season invites, redone. Safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy) before pushing.
--
-- About 74 invites (41 published) already use the first three designs, so those stay exactly as they are:
-- xmas-desk / xmas-table / xmas-raffle keep rendering, but leave the gallery (hidden) and get "(paper)" in
-- their names so Studio's design list tells them apart. The redesigns take the names in the gallery under
-- new ids, next to the two new designs.

insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('xmas-office', 'Office desk', 'code', 'free', 'listed', '{}', 5),
  ('xmas-nochebuena', 'The gift table', 'code', 'free', 'listed', '{}', 6),
  ('xmas-stage', 'Raffle night', 'code', 'free', 'listed', '{}', 7),
  ('xmas-videoke', 'Videoke night', 'code', 'free', 'listed', '{}', 8),
  ('xmas-medianoche', 'Media Noche', 'code', 'free', 'listed', '{}', 9)
on conflict (id) do update
  set label = excluded.label, tier = 'free', status = 'listed', sort = excluded.sort, updated_at = now();

update templates set status = 'hidden', label = 'Office desk (paper)', updated_at = now() where id = 'xmas-desk';
update templates set status = 'hidden', label = 'The gift table (paper)', updated_at = now() where id = 'xmas-table';
update templates set status = 'hidden', label = 'Raffle night (paper)', updated_at = now() where id = 'xmas-raffle';

-- Check: five listed, the first three hidden
select id, label, tier, status, sort from templates where id like 'xmas-%' order by status, sort;
