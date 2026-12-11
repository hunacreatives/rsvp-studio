-- Studio → Projects → Bunot: staff see who drew whom and the wishlists (Dec 11 2026). Safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE pushing the matching console code. Read-only functions, staff only.
-- Also: "Opened" in the Studio now means the same as on the organizer's list (seen_at, bunot-seen.sql),
-- not "set a PIN", which RSVP guests can do before the draw.

create or replace function studio_tool_usage()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if not coalesce(is_staff(), false) then raise exception 'NOT_ALLOWED'; end if;
  return jsonb_build_object(
    'bunot', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id, 'name', g.name, 'kind', g.kind, 'join_mode', g.join_mode,
        'owner_id', g.owner_id, 'email', p.email, 'owner_name', p.full_name,
        'people', (select count(*) from bunot_people x where x.group_id = g.id and x.left_at is null),
        'opened', (select count(*) from bunot_secrets s join bunot_people x on x.id = s.person_id
                    where x.group_id = g.id and x.left_at is null and s.claimed_at is not null and s.seen_at is not null),
        'drawn', g.drawn_at is not null, 'party_date', g.party_date, 'draw_on', g.draw_on,
        'invite_slug', (select w.slug from wedding_sites w where w.event_id = g.event_id and w.published_at is not null limit 1),
        'created_at', g.created_at, 'updated_at', g.updated_at
      ) order by g.created_at desc)
      from bunot_groups g left join profiles p on p.id = g.owner_id
    ), '[]'::jsonb),
    'mesa', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'title', c.title, 'kind', c.chart ->> 'kind',
        'owner_id', c.owner_id, 'email', p.email, 'owner_name', p.full_name,
        'guests', coalesce(jsonb_array_length(c.chart -> 'guests'), 0),
        'seated', (select count(*) from jsonb_array_elements(coalesce(c.chart -> 'guests', '[]'::jsonb)) e where e ->> 'tableId' is not null),
        'tables', coalesce(jsonb_array_length(c.chart -> 'tables'), 0),
        'shared', c.share_token is not null,
        'site_slug', c.chart -> 'site' ->> 'slug',
        'created_at', c.created_at, 'updated_at', c.updated_at
      ) order by c.created_at desc)
      from seating_charts c left join profiles p on p.id = c.owner_id
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function studio_tool_usage() from public, anon;
grant execute on function studio_tool_usage() to authenticated;

-- One exchange in full, for staff: now with each person's pick ('drew') and their wishlist ('wishes').
create or replace function studio_bunot_detail(p_group uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if not coalesce(is_staff(), false) then raise exception 'NOT_ALLOWED'; end if;
  return (
    select jsonb_build_object(
      'code', g.code, 'open_link', g.open_link, 'venue', g.venue, 'budget', g.budget, 'weekly_budget', g.weekly_budget,
      'note', g.note, 'themes', g.themes, 'revealed_at', g.revealed_at, 'drawn_at', g.drawn_at,
      'people', coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', x.name, 'pair', x.pair_key is not null, 'by_rsvp', x.rsvp_id is not null, 'left', x.left_at is not null,
          'email', r.email, 'joined_at', x.created_at,
          'opened_at', case when s.claimed_at is not null then s.seen_at end, 'flagged', s.flagged_at is not null,
          'wishlist', coalesce(jsonb_array_length(s.wishes), 0) > 0,
          'wishes', coalesce(s.wishes, '[]'::jsonb),
          'drew', rp.name
        ) order by x.sort, x.created_at)
        from bunot_people x
        left join bunot_secrets s on s.person_id = x.id
        left join bunot_people rp on rp.id = s.receiver_id
        left join rsvps r on r.id = x.rsvp_id
        where x.group_id = g.id
      ), '[]'::jsonb)
    )
    from bunot_groups g where g.id = p_group
  );
end;
$$;
revoke all on function studio_bunot_detail(uuid) from public, anon;
grant execute on function studio_bunot_detail(uuid) to authenticated;

-- Check (the SQL editor isn't signed in as staff, so this reads the tables directly): pairs drawn, wishlists written
select count(*) filter (where receiver_id is not null) as pairs, count(*) filter (where jsonb_array_length(coalesce(wishes, '[]'::jsonb)) > 0) as wishlists
  from bunot_secrets;
