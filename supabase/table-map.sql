-- RSVP Studio — "Find your table" map + table pictures (ADDITIVE, Dec 7 2026).
-- Run once in the SQL editor of the LIVE project (ref ubonzkfflxqwcwlbemmy), before pushing the
-- code that uses it (src/pages/tools/seating/tableviews.ts, FindTablePage.tsx).
--
-- When a host sends seats from Mesa, Mesa can also save a name-free floor plan of the room
-- (tables, their labels and shapes, the stage and other things) and, from a computer, a
-- picture of each table rendered from the 3D model with blank place cards. Guests who look
-- up their table see where it is in the room. No guest names are ever in the map or the
-- pictures: the finder still only answers close name matches (find_table).
--
-- Pictures go to the existing public bucket event-site-images under <event_id>/tables/,
-- which only the event's owner and members can write (event-site-images-storage.sql).

alter table wedding_sites add column if not exists table_map jsonb;

-- The map for a published Premium site with the finder on (same gate and password rule as
-- find_table). Null when there's no map yet.
create or replace function get_table_map(p_slug text, p_password text default null)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select ws.table_map
  from wedding_sites ws join events e on e.id = ws.event_id
  where ws.slug = lower(p_slug) and ws.published_at is not null and e.deleted_at is null
    and ws.table_finder and event_is_premium(ws.event_id)
    and (ws.site_password is null or lower(trim(coalesce(p_password, ''))) = lower(trim(ws.site_password)))
  limit 1;
$$;
grant execute on function get_table_map(text, text) to anon, authenticated;

-- Check: both should be 1.
select
  (select count(*) from information_schema.columns where table_name = 'wedding_sites' and column_name = 'table_map') as map_col,
  (select count(*) from pg_proc where proname = 'get_table_map') as map_fn;
