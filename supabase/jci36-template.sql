-- RSVP Studio — JCI Zugbuana · 36th Induction & Turn-over (Jan 15 2027), a BESPOKE site. Run on LIVE (ubonzkfflxqwcwlbemmy).
--   Not a template: the design (templates/jci36) is for this one event. Its catalog row is HIDDEN, so it's
--   never in the gallery and can't be started; it exists only so the site renders here, with the Guests
--   tab, an email for every reply and the link preview.
--   No client email yet: the event lives in Francis's own account for the preview link. To hand it over
--   later, see PART 3.
--
-- PART 1 — before the code is pushed. ADDITIVE, safe to re-run.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('jci36', 'JCI Zugbuana 36th (bespoke)', 'code', 'premium', 'hidden', '{other}', 999)
on conflict (id) do update set label = excluded.label, tier = 'premium', status = 'hidden', updated_at = now();

-- Check: one hidden row.
select id, label, tier, status from templates where id = 'jci36';


-- PART 2 — after you've created the event in YOUR account (francisfielroble@gmail.com):
--   type Other · name anything (it's renamed below) · date Jan 15 2027.
--   · a studio project: Premium (every reply emailed to you), never pays to publish, stays online
--   · its site: the bespoke design, the link thersvpstudio.com/invite/jci36, the content (date, venue,
--     reply-by Jan 8, and the form's questions so the Guests tab shows them), and the cover (also the
--     link preview)
--   Preview first: expect exactly ONE row, the Jan 15 2027 event.
select e.id, e.name, e.event_date, e.managed_by_studio, ws.slug
from events e join profiles p on p.id = e.owner_id left join wedding_sites ws on ws.event_id = e.id
where lower(p.email) = 'francisfielroble@gmail.com' and e.event_date = '2027-01-15' and e.deleted_at is null;

-- Then this block. It changes nothing unless there's exactly one such event with a site, and the link
-- jci36 isn't taken by another site.
do $$
declare
  v_event uuid;
  v_n int;
  v_cover jsonb := jsonb_build_object(
    'id', 'jci36-cover',
    'masterUrl', 'https://thersvpstudio.com/event-templates/jci36/cover.jpg?v=1',
    'width', 2400, 'height', 1260,
    'alt', 'You’re invited. JCI Zugbuana, 36th Induction & Turn-over, January 15, 2027.',
    'focalPoint', jsonb_build_object('x', 0.5, 'y', 0.5),
    'createdAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
begin
  select count(*), min(e.id::text)::uuid into v_n, v_event
  from events e join profiles p on p.id = e.owner_id join wedding_sites ws on ws.event_id = e.id
  where lower(p.email) = 'francisfielroble@gmail.com' and e.event_date = '2027-01-15' and e.deleted_at is null;
  if v_n <> 1 then
    raise exception 'Expected one Jan 15 2027 event with a site in that account, found %', v_n;
  end if;
  if exists (select 1 from wedding_sites where slug = 'jci36' and event_id <> v_event) then
    raise exception 'The link jci36 is already used by another site';
  end if;

  update events set managed_by_studio = true, name = 'JCI Zugbuana · 36th Induction & Turn-over', updated_at = now() where id = v_event;

  update wedding_sites
  set slug = 'jci36',
      draft_content = coalesce(draft_content, '{}'::jsonb) || jsonb_build_object(
        'slug', 'jci36',
        'occasion', 'other',
        'hosts', jsonb_build_array(jsonb_build_object('id', 'jci-h1', 'name', 'JCI Zugbuana')),
        'eventDate', '2027-01-15T17:00:00',
        'primaryLocation', jsonb_build_object('id', 'jci-loc', 'name', 'Casino Español de Cebu', 'addressLine', 'Salon de España Ballroom · Cebu City'),
        'schedule', jsonb_build_array(
          jsonb_build_object('id', 'jci-s1', 'startTime', '2027-01-15T17:00:00', 'label', 'Twinning Ceremony'),
          jsonb_build_object('id', 'jci-s2', 'startTime', '2027-01-15T18:00:00', 'label', 'Induction Proper')),
        'rsvpDeadline', '2027-01-08',
        -- the form's own fields; answers come in under these labels (api/wedding-rsvp.ts)
        'rsvpQuestions', jsonb_build_array(
          jsonb_build_object('id', 'chapter', 'label', 'LO Chapter', 'type', 'text', 'required', true),
          jsonb_build_object('id', 'position', 'label', 'Chapter Position', 'type', 'text', 'required', true),
          jsonb_build_object('id', 'arrival', 'label', 'Date of Arrival', 'type', 'text', 'required', true),
          jsonb_build_object('id', 'departure', 'label', 'Date of Departure', 'type', 'text', 'required', true),
          jsonb_build_object('id', 'hotel', 'label', 'Hotel Staying', 'type', 'text'))),
      -- the same shape the builder stores: { activeTemplateId, byTemplate: { <id>: settings } }
      draft_presentation = coalesce(draft_presentation, '{}'::jsonb) || jsonb_build_object(
        'activeTemplateId', 'jci36',
        'byTemplate', coalesce(draft_presentation -> 'byTemplate', '{}'::jsonb) || jsonb_build_object('jci36',
          coalesce(draft_presentation #> '{byTemplate,jci36}', jsonb_build_object(
            'paletteId', 'jci36', 'fontPairingId', 'instrument-manrope',
            'sectionVisibility', '{"hero":true,"hostIntro":true,"schedule":true,"venue":true,"gallery":true,"accommodations":true,"travelInformation":true,"registry":true,"faqs":true,"rsvp":true}'::jsonb))
          || jsonb_build_object('heroImage', v_cover))),
      updated_at = now()
  where event_id = v_event;
end $$;

-- Check: JCI Zugbuana · 36th … · managed_by_studio true · jci36 · jci36 · premium true.
select e.name, e.managed_by_studio, ws.slug, ws.draft_presentation->>'activeTemplateId' as design, event_is_premium(e.id) as premium
from events e join profiles p on p.id = e.owner_id left join wedding_sites ws on ws.event_id = e.id
where lower(p.email) = 'francisfielroble@gmail.com' and e.event_date = '2027-01-15' and e.deleted_at is null;
-- Then open the event in the builder and Publish (studio projects don't pay). The link: thersvpstudio.com/invite/jci36


-- PART 3 — LATER, once the client has an account (don't run now): ask Claude for the hand-over SQL
--   (moves the event to their account and keeps the link, design and replies as they are).
