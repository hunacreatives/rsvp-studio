-- RSVP Studio — Whimsical Retro (Dec 30 2026). ADDITIVE, safe to re-run.
-- Run on LIVE (project ubonzkfflxqwcwlbemmy) before pushing the Whimsical Retro code.
--   A free, retro and whimsical wedding website: a striped curtain and an envelope to open, then
--   wavy bands of colour, ribbons that draw themselves round the photos, flowers and line drawings.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('whimsical-retro', 'Whimsical Retro', 'code', 'free', 'listed', '{wedding}', 205)
on conflict (id) do update set label = excluded.label, tier = 'free', status = 'listed', event_types = excluded.event_types, updated_at = now();

-- Check: expect one listed Free row.
select id, label, tier, status, event_types, sort from templates where id = 'whimsical-retro';
