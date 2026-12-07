-- Francis at 29: venue moves from the Bloq Residences rooftop to Cebu Making Space (Dec 7 2026).
-- Run on LIVE (project ubonzkfflxqwcwlbemmy) AFTER cover2.jpg is pushed, then Publish from the builder.

-- 1. Preview: what's there now (expect one row, Bloq Residences).
select ws.slug, ws.draft_content->'primaryLocation' as venue, ws.draft_content#>>'{custom,placeLine}' as place_line,
       ws.draft_presentation#>>'{byTemplate,lastsave,heroImage,masterUrl}' as cover
from wedding_sites ws where ws.slug = 'francisat29';

-- 2. Patch only the venue fields; everything else edited in the builder stays.
do $$
declare v_n int;
begin
  select count(*) into v_n from wedding_sites where slug = 'francisat29';
  if v_n <> 1 then raise exception 'Expected one francisat29 site, found %', v_n; end if;

  update wedding_sites
  set draft_content = jsonb_set(
        jsonb_set(
          jsonb_set(draft_content, '{primaryLocation}',
            coalesce(draft_content->'primaryLocation', '{}'::jsonb) || jsonb_build_object(
              'name', 'Cebu Making Space',
              'addressLine', '3F Mango Square Mall · General Maxilom Ave, Cebu City',
              'mapUrl', 'https://www.google.com/maps/search/?api=1&query=Cebu+Making+Space+Mango+Square+Mall+Cebu+City')),
          '{custom,placeLine}', to_jsonb('Cebu Making Space'::text), true),
        '{schedule}', coalesce((
          select jsonb_agg(case when s->>'description' ilike '%sunset%'
                                then jsonb_set(s, '{description}', to_jsonb('Eat a lot. You’ll need the energy.'::text))
                                else s end order by ord)
          from jsonb_array_elements(draft_content->'schedule') with ordinality t(s, ord)), '[]'::jsonb)),
      draft_presentation = jsonb_set(draft_presentation, '{byTemplate,lastsave,heroImage}',
        coalesce(draft_presentation#>'{byTemplate,lastsave,heroImage}', '{}'::jsonb) || jsonb_build_object(
          'id', 'francisat29-cover-v2',
          'masterUrl', 'https://thersvpstudio.com/event-templates/lastsave/cover2.jpg',
          'alt', 'Last save before thirty. Francis at 29, Thu, Dec 10, Cebu Making Space.')),
      updated_at = now()
  where slug = 'francisat29';
end $$;

-- 3. Check: Cebu Making Space · Cebu Making Space · cover2.jpg · no "sunset" left.
select ws.draft_content#>>'{primaryLocation,name}' as venue, ws.draft_content#>>'{custom,placeLine}' as place_line,
       ws.draft_presentation#>>'{byTemplate,lastsave,heroImage,masterUrl}' as cover,
       ws.draft_content->'schedule' as schedule
from wedding_sites ws where ws.slug = 'francisat29';
-- Then open the event in the builder and Publish.
