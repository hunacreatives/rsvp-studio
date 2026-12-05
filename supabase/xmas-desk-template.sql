-- Office desk (src/pages/wedding-sites/templates/xmas-desk): a FREE Christmas party invite, LISTED in
-- the builder's gallery and offered by Bunot after an exchange is set up. Safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy) before pushing.

insert into templates (id, label, kind, tier, status, event_types, sort)
values ('xmas-desk', 'Office desk', 'code', 'free', 'listed', '{}', 5)
on conflict (id) do update
  set label = 'Office desk', tier = 'free', status = 'listed', updated_at = now();

-- Check: should print xmas-desk | free | listed
select id, tier, status from templates where id = 'xmas-desk';
