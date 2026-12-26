-- RSVP Studio — Suralta year-end party & retirement celebration (Dec 29 2026), a BESPOKE, semi-custom site.
--   Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE the code is pushed. ONE STEP, safe to re-run.
--   1. a hidden template row (never in the gallery), 2. the event in Fretz Suralta's account with this
--   design, its details and link picture, published at /invite/jaimesuralta, 3. their Mesa seating
--   chart linked to it. The page itself appears once the code is pushed.
do $$
declare
  v_owner uuid := 'feb457ee-83fc-495a-8665-17f45d2b7afa';   -- Fretz Suralta's account
  v_event uuid;
  v_event_owner uuid;
  v_content jsonb;
  v_pres jsonb;
begin
  if not exists (select 1 from profiles where id = v_owner) then raise exception 'Fretz Suralta''s account was not found'; end if;

  insert into templates (id, label, kind, tier, status, event_types, sort)
  values ('suralta', 'Suralta year-end (bespoke)', 'code', 'premium', 'hidden', '{other}', 999)
  on conflict (id) do update set label = excluded.label, tier = 'premium', status = 'hidden', updated_at = now();

  select ws.event_id, e.owner_id into v_event, v_event_owner
  from wedding_sites ws join events e on e.id = ws.event_id where ws.slug = 'jaimesuralta';
  if v_event is not null and v_event_owner is distinct from v_owner then raise exception 'The link jaimesuralta is already used by another event'; end if;
  if v_event is null then
    insert into events (owner_id, name, event_type, event_date, table_name, managed_by_studio)
    values (v_owner, 'Year-End Party & Retirement Celebration', 'other', '2026-12-29', null, true)
    returning id into v_event;
    insert into wedding_sites (event_id, slug, draft_content, draft_presentation)
    values (v_event, 'jaimesuralta', '{}'::jsonb, '{}'::jsonb);
  end if;

  v_content := jsonb_build_object(
    'id', v_event::text,
    'slug', 'jaimesuralta',
    'occasion', 'other',
    'hosts', jsonb_build_array(jsonb_build_object('id', 'su-h1', 'name', 'Jaime Suralta Sr.')),
    'eventDate', '2026-12-29T10:30:00',
    'primaryLocation', jsonb_build_object('id', 'su-loc', 'name', 'PIT Gymnasium',
      'addressLine', 'Palompon Institute of Technology, Palompon, Leyte',
      'mapUrl', 'https://www.google.com/maps/dir/?api=1&destination=11.0533557,124.3880326'),
    'schedule', '[]'::jsonb, 'accommodations', '[]'::jsonb, 'travelInformation', '[]'::jsonb, 'galleries', '[]'::jsonb,
    'registryLinks', '[]'::jsonb, 'faqs', '[]'::jsonb, 'keyPeople', '[]'::jsonb,
    'rsvpTableName', '',
    'rsvpDeadline', '2026-12-28',
    'custom', '{}'::jsonb);

  v_pres := jsonb_build_object(
    'activeTemplateId', 'suralta',
    'byTemplate', jsonb_build_object('suralta', jsonb_build_object(
      'paletteId', 'suralta', 'fontPairingId', 'instrument-manrope',
      'sectionVisibility', '{"hero":true,"hostIntro":true,"schedule":true,"venue":true,"gallery":true,"accommodations":true,"travelInformation":true,"registry":true,"faqs":true,"rsvp":true}'::jsonb,
      'heroImage', jsonb_build_object(
        'id', 'suralta-cover',
        'masterUrl', 'https://thersvpstudio.com/event-templates/suralta/cover.jpg?v=1',
        'width', 2400, 'height', 1260,
        'alt', 'Year-End Party & Retirement Celebration in honor of Jaime Suralta Sr., December 29, 10:30 AM, PIT Gymnasium.',
        'focalPoint', jsonb_build_object('x', 0.5, 'y', 0.5),
        'createdAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))));

  update events set managed_by_studio = true, updated_at = now() where id = v_event;
  update wedding_sites
  set draft_content = v_content, draft_presentation = v_pres,
      published_content = v_content, published_presentation = v_pres,
      published_at = coalesce(published_at, now()), updated_at = now()
  where event_id = v_event;

  -- their Mesa plan "Year-End & Jaime's Retirement Party" (only if it isn't linked to something else)
  update seating_charts set event_id = v_event
  where id = 'cyfyjngnvhd' and owner_id = v_owner and (event_id is null or event_id = v_event);
end $$;

-- Check: one row · Fretz's email · jaimesuralta · suralta · published true · premium true · chart = Year-End & Jaime's Retirement Party.
select e.name, p.email as owner, ws.slug, ws.published_presentation->>'activeTemplateId' as design,
       ws.published_at is not null as published, event_is_premium(e.id) as premium,
       (select title from seating_charts s where s.event_id = e.id limit 1) as chart
from wedding_sites ws join events e on e.id = ws.event_id left join profiles p on p.id = e.owner_id
where ws.slug = 'jaimesuralta';
