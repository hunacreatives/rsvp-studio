-- RSVP Studio — JCI Zugbuana · 36th Induction & Turn-over (Jan 15 2027), a BESPOKE site. Run on LIVE (ubonzkfflxqwcwlbemmy).
--   Not a template: the design (templates/jci36) is for this one event. Its catalog row is HIDDEN, so it's
--   never in the gallery and can't be started; it exists only so the site renders here, with the Guests
--   tab, an email for every reply and the link preview.
--   No client email yet: the event lives in the studio account (hello@thersvpstudio.com) for the preview
--   link. To hand it over later, see PART 3.
--
-- PART 1 — before the code is pushed. ADDITIVE, safe to re-run.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('jci36', 'JCI Zugbuana 36th (bespoke)', 'code', 'premium', 'hidden', '{other}', 999)
on conflict (id) do update set label = excluded.label, tier = 'premium', status = 'hidden', updated_at = now();

-- Check: one hidden row.
select id, label, tier, status from templates where id = 'jci36';


-- PART 2 — ONE STEP (Dec 5: "sounds very clunky"). Creates the event in the studio's own account,
--   hello@thersvpstudio.com (no client email yet; reply alerts go to hello@), attaches the design + content + cover, and PUBLISHES it: thersvpstudio.com/invite/jci36 works as
--   soon as this runs. No builder steps. Safe to re-run: it finds the jci36 site and just updates/republishes.
do $$
declare
  v_owner uuid;
  v_event uuid;
  v_content jsonb;
  v_pres jsonb;
begin
  select id into v_owner from profiles where lower(email) = 'hello@thersvpstudio.com';
  if v_owner is null then raise exception 'No account for hello@thersvpstudio.com'; end if;

  select event_id into v_event from wedding_sites where slug = 'jci36';
  if v_event is null then
    insert into events (owner_id, name, event_type, event_date, table_name, managed_by_studio)
    values (v_owner, 'JCI Zugbuana · 36th Induction & Turn-over', 'other', '2027-01-15', null, true)
    returning id into v_event;
    insert into wedding_sites (event_id, slug, draft_content, draft_presentation)
    values (v_event, 'jci36', '{}'::jsonb, '{}'::jsonb);
  end if;

  v_content := jsonb_build_object(
    'id', v_event::text,
    'slug', 'jci36',
    'occasion', 'other',
    'hosts', jsonb_build_array(jsonb_build_object('id', 'jci-h1', 'name', 'JCI Zugbuana')),
    'eventDate', '2027-01-15T17:00:00',
    'primaryLocation', jsonb_build_object('id', 'jci-loc', 'name', 'Casino Español de Cebu', 'addressLine', 'Salon de España Ballroom · Cebu City'),
    'schedule', jsonb_build_array(
      jsonb_build_object('id', 'jci-s1', 'startTime', '2027-01-15T17:00:00', 'label', 'Twinning Ceremony'),
      jsonb_build_object('id', 'jci-s2', 'startTime', '2027-01-15T18:00:00', 'label', 'Induction Proper')),
    'accommodations', '[]'::jsonb, 'travelInformation', '[]'::jsonb, 'galleries', '[]'::jsonb,
    'registryLinks', '[]'::jsonb, 'faqs', '[]'::jsonb, 'keyPeople', '[]'::jsonb,
    'rsvpTableName', '',
    'rsvpDeadline', '2027-01-08',
    -- the form's own fields; answers come in under these labels (api/wedding-rsvp.ts)
    'rsvpQuestions', jsonb_build_array(
      jsonb_build_object('id', 'chapter', 'label', 'LO Chapter', 'type', 'text', 'required', true),
      jsonb_build_object('id', 'position', 'label', 'Chapter Position', 'type', 'text', 'required', true),
      jsonb_build_object('id', 'arrival', 'label', 'Date of Arrival', 'type', 'text'),
      jsonb_build_object('id', 'arrivalFlight', 'label', 'Arrival Flight Number', 'type', 'text'),
      jsonb_build_object('id', 'departure', 'label', 'Date of Departure', 'type', 'text'),
      jsonb_build_object('id', 'departureFlight', 'label', 'Departure Flight Number', 'type', 'text'),
      jsonb_build_object('id', 'hotel', 'label', 'Hotel Staying', 'type', 'text')),   -- Food Allergies = the reply's dietary note
    'custom', '{}'::jsonb);

  v_pres := jsonb_build_object(
    'activeTemplateId', 'jci36',
    'byTemplate', jsonb_build_object('jci36', jsonb_build_object(
      'paletteId', 'jci36', 'fontPairingId', 'instrument-manrope',
      'sectionVisibility', '{"hero":true,"hostIntro":true,"schedule":true,"venue":true,"gallery":true,"accommodations":true,"travelInformation":true,"registry":true,"faqs":true,"rsvp":true}'::jsonb,
      'heroImage', jsonb_build_object(
        'id', 'jci36-cover',
        'masterUrl', 'https://thersvpstudio.com/event-templates/jci36/cover.jpg?v=1',
        'width', 2400, 'height', 1260,
        'alt', 'You’re invited. JCI Zugbuana, 36th Induction & Turn-over, January 15, 2027.',
        'focalPoint', jsonb_build_object('x', 0.5, 'y', 0.5),
        'createdAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))));

  update events set managed_by_studio = true, updated_at = now() where id = v_event;
  update wedding_sites
  set draft_content = v_content, draft_presentation = v_pres,
      published_content = v_content, published_presentation = v_pres,
      published_at = coalesce(published_at, now()), updated_at = now()
  where event_id = v_event;
end $$;

-- Check: one row · managed_by_studio true · jci36 · design jci36 · published · premium true.
select e.name, e.managed_by_studio, ws.slug, ws.published_presentation->>'activeTemplateId' as design,
       ws.published_at is not null as published, event_is_premium(e.id) as premium
from wedding_sites ws join events e on e.id = ws.event_id where ws.slug = 'jci36';
-- Then open thersvpstudio.com/invite/jci36


-- PART 2b — Dec 5 client feedback: add Flight Details to the live site's questions (Food Allergies
--   uses the built-in dietary note). Safe to re-run.
update wedding_sites ws
set published_content = jsonb_set(ws.published_content, '{rsvpQuestions}', (ws.published_content->'rsvpQuestions') || '[{"id":"flight","label":"Flight Details","type":"text"}]'::jsonb),
    draft_content = jsonb_set(ws.draft_content, '{rsvpQuestions}', (ws.draft_content->'rsvpQuestions') || '[{"id":"flight","label":"Flight Details","type":"text"}]'::jsonb),
    updated_at = now()
where ws.slug = 'jci36'
  and not (ws.published_content->'rsvpQuestions') @> '[{"id":"flight"}]'::jsonb;
-- Check: 6 questions, the last is Flight Details.
select jsonb_array_length(published_content->'rsvpQuestions') as n, published_content->'rsvpQuestions'->-1->>'label' as last
from wedding_sites where slug = 'jci36';


-- PART 2c — Dec 5 round 2: a flight number after each date (replaces Flight Details); dates optional.
--   Sets the whole question list, so it's safe to re-run.
update wedding_sites
set published_content = jsonb_set(published_content, '{rsvpQuestions}', q.v),
    draft_content = jsonb_set(draft_content, '{rsvpQuestions}', q.v),
    updated_at = now()
from (select '[
  {"id":"chapter","label":"LO Chapter","type":"text","required":true},
  {"id":"position","label":"Chapter Position","type":"text","required":true},
  {"id":"arrival","label":"Date of Arrival","type":"text"},
  {"id":"arrivalFlight","label":"Arrival Flight Number","type":"text"},
  {"id":"departure","label":"Date of Departure","type":"text"},
  {"id":"departureFlight","label":"Departure Flight Number","type":"text"},
  {"id":"hotel","label":"Hotel Staying","type":"text"}]'::jsonb as v) q
where slug = 'jci36';
-- Check: 7 questions · Arrival Flight Number 4th · Hotel Staying last.
select jsonb_array_length(published_content->'rsvpQuestions') as n,
       published_content->'rsvpQuestions'->3->>'label' as fourth,
       published_content->'rsvpQuestions'->-1->>'label' as last
from wedding_sites where slug = 'jci36';


-- PART 2d — Dec 5: the Guests tab sorts replies by LO Chapter (counts per chapter to tap through, a
--   Chapter Position dropdown, and Download Excel = a Summary sheet + one sheet per chapter). Safe to re-run.
update wedding_sites
set published_content = published_content || '{"guestGroupBy":["LO Chapter","Chapter Position"]}'::jsonb,
    draft_content = draft_content || '{"guestGroupBy":["LO Chapter","Chapter Position"]}'::jsonb,
    updated_at = now()
where slug = 'jci36';
-- Check: ["LO Chapter", "Chapter Position"]
select published_content->'guestGroupBy' as group_by from wedding_sites where slug = 'jci36';


-- PART 3 — HAND-OVER (Dec 5): the client is Crystal Roche, crystal.roche09@gmail.com.
--   Takes the event out of hello@thersvpstudio.com and records Crystal as the client. The link, design,
--   content and replies don't change. Next, Studio → this project → Client access → "Send their invite":
--   that makes her account if she has none, makes her the owner and emails her a sign-in link.
--   (The invite refuses while another account owns the event, which is why the owner is cleared here.)
--   Until then, reply alerts pause, because they go to the owner. Run this, then press Send right away.

-- Preview: one row, owner hello@thersvpstudio.com.
select e.id, e.name, p.email as owner, e.client_name, e.client_email, e.project_status, ws.slug
from wedding_sites ws join events e on e.id = ws.event_id left join profiles p on p.id = e.owner_id
where ws.slug = 'jci36';

update events e
set owner_id = null,
    client_name = 'Crystal Roche',
    client_email = 'crystal.roche09@gmail.com',
    managed_by_studio = true,
    project_status = coalesce(e.project_status, 'in_progress'),
    updated_at = now()
from wedding_sites ws
where ws.event_id = e.id and ws.slug = 'jci36';

-- Check: owner empty · Crystal Roche · crystal.roche09@gmail.com · still published.
select e.name, e.owner_id, e.client_name, e.client_email, e.managed_by_studio, ws.published_at is not null as published
from wedding_sites ws join events e on e.id = ws.event_id where ws.slug = 'jci36';
