-- RSVP Studio — Circus (Dec 9 2026). ADDITIVE, safe to re-run.
-- Run on LIVE before pushing the Circus code.
--   A SEMI-CUSTOM first-birthday design: the studio sets it up for each client (their words,
--   photo and colours). HIDDEN, so it's never in the self-serve gallery and can't be started
--   there; Studio's design picker lists it (with the bespoke ones) for a client's project.
--   A vintage circus: a large admission ticket in the big top's spotlight opens it (a tap tears
--   the stub off, confetti bursts out and the curtains part), then a circus poster (marquee sign,
--   the date, the place, "Reserve your seat", the big top), the main event with a countdown, the
--   parents' note, what to wear, the line-up, gifts, good to know, the reply on a ticket, and the
--   big top again.
--   To offer it in the self-serve gallery later: status = 'listed' (and drop `offered: false` in
--   templates/circus/index.tsx).
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('circus', 'Circus', 'code', 'premium', 'hidden', '{birthday,baby}', 165)
-- (sort 165: next to Little Prince, 160)
on conflict (id) do update set label = excluded.label, tier = 'premium', status = 'hidden', event_types = excluded.event_types, sort = excluded.sort, updated_at = now();

-- Check: expect one hidden Premium row.
select id, label, tier, status, event_types, sort from templates where id = 'circus';
