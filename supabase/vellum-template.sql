-- RSVP Studio — Vellum (Dec 10 2026). ADDITIVE, safe to re-run.
-- Run on LIVE (project ubonzkfflxqwcwlbemmy) before pushing the Vellum code.
--   A free wedding design: the invitation photographed from above on a linen tablecloth. A
--   deckled cotton card under a frosted vellum jacket, tied with a silk ribbon (Blender renders,
--   tinted by the palette). A tap on the bow slides the ribbon off and lifts the vellum away;
--   the page goes on down the cloth as a photo print and one insert card per section, ending
--   on the reply card.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('vellum', 'Vellum', 'code', 'free', 'listed', '{wedding}', 16)
on conflict (id) do update set label = excluded.label, tier = 'free', status = 'listed', event_types = excluded.event_types, updated_at = now();

-- Check: expect one listed Free row.
select id, label, tier, status, event_types, sort from templates where id = 'vellum';
