-- RSVP Studio — Little Prince (Dec 8 2026). ADDITIVE, safe to re-run.
-- Run on LIVE before pushing the Little Prince code.
--   A SEMI-CUSTOM first-birthday design: the studio sets it up for each client (their words,
--   photo and colours). HIDDEN, so it's never in the self-serve gallery and can't be started
--   there; Studio's design picker lists it (with the bespoke ones) for a client's project.
--   A storybook in soft watercolour up in a pale sky: the moon with the rose under its
--   glass dome opens it, then scalloped sky-blue cards (his name in calligraphy, the little
--   prince reaching for a star, his photo, the celebration with a countdown, the letter, what to
--   wear, the programme, gifts, good to know, the reply card, and the moon and the rose again).
--   To offer it in the self-serve gallery later: status = 'listed' (and drop `offered: false` in
--   templates/little-prince/index.tsx).
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('little-prince', 'Little Prince', 'code', 'premium', 'hidden', '{birthday,baby}', 17)
on conflict (id) do update set label = excluded.label, tier = 'premium', status = 'hidden', event_types = excluded.event_types, updated_at = now();

-- Check: expect one hidden Premium row.
select id, label, tier, status, event_types, sort from templates where id = 'little-prince';
