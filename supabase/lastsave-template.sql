-- RSVP Studio — "Francis at 29", a BESPOKE site (Dec 2026). Run on LIVE (ubonzkfflxqwcwlbemmy).
--   Not a template: the design (templates/lastsave) is for this one event. Its catalog row is HIDDEN,
--   so it's never in the gallery and can't be started; it exists only so the site renders here, with
--   the account's Guests tab, an email for every reply, the team draw and the link preview.
--
-- PART 1 — before the code is pushed. ADDITIVE, safe to re-run.
insert into templates (id, label, kind, tier, status, event_types, sort) values
  ('lastsave', 'Francis at 29 (bespoke)', 'code', 'premium', 'hidden', '{birthday}', 999)
on conflict (id) do update set label = excluded.label, tier = 'premium', status = 'hidden', updated_at = now();

-- Check: one hidden row.
select id, label, tier, status from templates where id = 'lastsave';

-- Check the account before part 2. Expect ONE row with is_staff = false and notify_project_updates
-- not false. (Reply emails skip staff accounts, api/_lib/hosts.ts: if this one is staff, stop and
-- tell Claude, or your alerts would go to hello@ instead of you.)
select id, email, is_staff, notify_project_updates from profiles where lower(email) = 'francisfielroble@gmail.com';


-- PART 2 — after you've created the birthday event in that account (Birthday · Francis · Dec 10 2026).
--   · a studio project: Premium (every reply emailed to you), never pays to publish, stays online
--   · its site: the bespoke design, the link thersvpstudio.com/invite/francisat29, your content,
--     and the cover (also the link preview)
--   Preview first: expect exactly ONE row, your birthday event.
select e.id, e.name, e.event_date, e.managed_by_studio, ws.slug
from events e join profiles p on p.id = e.owner_id left join wedding_sites ws on ws.event_id = e.id
where lower(p.email) = 'francisfielroble@gmail.com' and e.event_date = '2026-12-10' and e.deleted_at is null;

-- Then this block. It changes nothing unless there's exactly one such event with a site, and the
-- link francisat29 isn't taken by another site.
do $$
declare
  v_event uuid;
  v_n int;
  v_cover jsonb := jsonb_build_object(
    'id', 'francisat29-cover',
    'masterUrl', 'https://thersvpstudio.com/event-templates/lastsave/cover2.jpg',
    'width', 2400, 'height', 1260,
    'alt', 'Last save before thirty. Francis at 29, Thu, Dec 10, Cebu Making Space.',
    'focalPoint', jsonb_build_object('x', 0.5, 'y', 0.5),
    'createdAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
begin
  select count(*), min(e.id::text)::uuid into v_n, v_event
  from events e join profiles p on p.id = e.owner_id join wedding_sites ws on ws.event_id = e.id
  where lower(p.email) = 'francisfielroble@gmail.com' and e.event_date = '2026-12-10' and e.deleted_at is null;
  if v_n <> 1 then
    raise exception 'Expected one Dec 10 2026 event with a site in that account, found %', v_n;
  end if;
  if exists (select 1 from wedding_sites where slug = 'francisat29' and event_id <> v_event) then
    raise exception 'The link francisat29 is already used by another site';
  end if;

  update events set managed_by_studio = true, name = 'Francis at 29', updated_at = now() where id = v_event;

  update wedding_sites
  set slug = 'francisat29',
      draft_content = coalesce(draft_content, '{}'::jsonb) || jsonb_build_object(
        'slug', 'francisat29',
        'occasion', 'birthday',
        'hosts', jsonb_build_array(jsonb_build_object('id', 'fr-h1', 'name', 'Francis')),
        'eventDate', '2026-12-10T17:00:00',
        'primaryLocation', jsonb_build_object('id', 'fr-loc', 'name', 'Cebu Making Space', 'addressLine', '3F Mango Square Mall · General Maxilom Ave, Cebu City', 'mapUrl', 'https://www.google.com/maps/search/?api=1&query=Cebu+Making+Space+Mango+Square+Mall+Cebu+City'),
        'schedule', jsonb_build_array(
          jsonb_build_object('id', 'fr-s1', 'startTime', '2026-12-10T17:00:00', 'label', 'Dinner',
            'description', 'Eat a lot. You’ll need the energy.'),
          jsonb_build_object('id', 'fr-s2', 'startTime', '2026-12-10T19:00:00', 'label', 'Games',
            'description', 'Controllers come out. Friendships get tested.')),
        'custom', coalesce(draft_content -> 'custom', '{}'::jsonb) || jsonb_build_object(
          'names', 'Francis', 'milestone', '29', 'placeLine', 'Cebu Making Space',
          'teamA', 'Red', 'teamB', 'Blue')),
      -- the same shape the builder stores: { activeTemplateId, byTemplate: { <id>: settings } }
      draft_presentation = coalesce(draft_presentation, '{}'::jsonb) || jsonb_build_object(
        'activeTemplateId', 'lastsave',
        'byTemplate', coalesce(draft_presentation -> 'byTemplate', '{}'::jsonb) || jsonb_build_object('lastsave',
          coalesce(draft_presentation #> '{byTemplate,lastsave}', jsonb_build_object(
            'paletteId', 'lastsave', 'fontPairingId', 'instrument-manrope',
            'sectionVisibility', '{"hero":true,"hostIntro":true,"schedule":true,"venue":true,"gallery":true,"accommodations":true,"travelInformation":true,"registry":true,"faqs":true,"rsvp":true}'::jsonb))
          || jsonb_build_object('heroImage', v_cover))),
      updated_at = now()
  where event_id = v_event;
end $$;

-- Check: Francis at 29 · managed_by_studio true · francisat29 · lastsave · premium true.
select e.name, e.managed_by_studio, ws.slug, ws.draft_presentation->>'activeTemplateId' as design, event_is_premium(e.id) as premium
from events e join profiles p on p.id = e.owner_id left join wedding_sites ws on ws.event_id = e.id
where lower(p.email) = 'francisfielroble@gmail.com' and e.event_date = '2026-12-10' and e.deleted_at is null;
-- Then open the event in the builder and Publish (studio projects don't pay).
