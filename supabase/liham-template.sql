-- RSVP Studio — Liham (Dec 10 2026). ADDITIVE, safe to re-run.
-- Run on LIVE (project ubonzkfflxqwcwlbemmy) before pushing the Liham code.
--   A free wedding design: the invitation as a real letter on an oak desk (Blender renders,
--   tinted by the palette). An envelope sealed with wax pressed with the couple's initials; a tap
--   on the seal opens it, and the letter's pages carry the invitation and each section, ending on
--   the reply card.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('liham', 'Liham', 'code', 'free', 'listed', '{wedding}', 17)
on conflict (id) do update set label = excluded.label, tier = 'free', status = 'listed', event_types = excluded.event_types, updated_at = now();

-- Check: expect one listed Free row.
select id, label, tier, status, event_types, sort from templates where id = 'liham';
