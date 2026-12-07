-- RSVP Studio — Castle (Dec 7 2026). ADDITIVE, safe to re-run.
-- Run on LIVE before pushing the Castle code.
--   A Premium design for a princess's first birthday (a royal fairytale as fine stationery: pen
--   and watercolour on ivory and baby pink with a little matte gold; a baby-pink envelope sealed
--   in rose wax, her photo in a palace arch with the castle behind, "Our little princess is
--   turning ONE", the celebration with a countdown, the parents' letter, royal attire, the
--   programme, gifts, good to know, the reply card and "…happily ever after"), listed for
--   birthdays and baby events. Next to The Debut Issue in the gallery.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('castle', 'Castle', 'code', 'premium', 'listed', '{birthday,baby}', 16)
on conflict (id) do update set label = excluded.label, tier = 'premium', status = 'listed', event_types = excluded.event_types, updated_at = now();

-- Check: expect one listed Premium row.
select id, label, tier, status, event_types, sort from templates where id = 'castle';
