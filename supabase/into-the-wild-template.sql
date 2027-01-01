-- RSVP Studio: Jungle Safari (Dec 31 2026). ADDITIVE, safe to re-run.
-- Run on LIVE before pushing the Jungle Safari code.
--   A SEMI-CUSTOM jungle safari birthday design: the studio sets it up for each client. HIDDEN, so it's never in the
--   self-serve gallery; Studio's design picker lists it for a client's project.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('into-the-wild', 'Jungle Safari', 'code', 'premium', 'hidden', '{birthday,baby}', 171)
on conflict (id) do update set label = excluded.label, tier = 'premium', status = 'hidden', event_types = excluded.event_types, sort = excluded.sort, updated_at = now();

-- Check: expect one hidden Premium row.
select id, label, tier, status, event_types, sort from templates where id = 'into-the-wild';
