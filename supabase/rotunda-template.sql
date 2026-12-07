-- RSVP Studio — Rotunda (Dec 8 2026). ADDITIVE, safe to re-run.
-- Run on LIVE before pushing the Rotunda code.
--   A free wedding design: a flat phone invitation in loose hand-painted watercolour (a white
--   domed rotunda on its stairs between cypresses and roses, the couple kissing). It opens on a
--   bank of peach clouds that part on "Enter"; the painting washes in and the whole garden moves
--   in one wind; "Kindly reply" glides down to a garden table with the RSVP. On a desktop it shows
--   as a phone with a QR code to open it on a phone.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('rotunda', 'Rotunda', 'code', 'free', 'listed', '{wedding}', 17)
on conflict (id) do update set label = excluded.label, tier = 'free', status = 'listed', event_types = excluded.event_types, updated_at = now();

-- Check: expect one listed Free row.
select id, label, tier, status, event_types, sort from templates where id = 'rotunda';
