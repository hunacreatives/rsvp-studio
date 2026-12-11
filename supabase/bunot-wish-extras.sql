-- RSVP Studio — Bunot wishlists: each wish can carry a link and a photo. ADDITIVE, safe to re-run.
-- Run on LIVE (project ubonzkfflxqwcwlbemmy) BEFORE pushing the code that uses it.
--
-- A wish is still stored as plain text when it's only text (so older readers keep working), and as
--   {"t": "Size M hoodie", "u": "https://shopee.ph/…", "p": "https://<media>/bunot/<group>/<person>/<uuid>.jpg"}
-- when it has a link or a photo. Rules (enforced here, not trusted from the phone):
--   t  ≤ 120 characters
--   u  http(s) only, ≤ 500 characters
--   p  only a photo this person uploaded (api/wedding-rsvp.ts ?op=wish-photo-url puts it under
--      bunot/<their group>/<their id>/), so a wishlist can't point at someone else's file.
-- A wish needs at least one of the three. Still 5 wishes at most.

-- Room for links and photo addresses (was 4000 bytes).
do $$
declare c text;
begin
  for c in select conname from pg_constraint
            where conrelid = 'bunot_secrets'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%wishes%'
  loop
    execute format('alter table bunot_secrets drop constraint %I', c);
  end loop;
end $$;
alter table bunot_secrets add constraint bunot_secrets_wishes_check
  check (jsonb_typeof(wishes) = 'array' and pg_column_size(wishes) <= 12000);

-- bunot_me: as in bunot-paper-link.sql; only the wishlist save changed.
create or replace function bunot_me(p_code text, p_person uuid, p_token text, p_pin text, p_wishes jsonb default null, p_claim boolean default true) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  s bunot_secrets;
  g bunot_groups;
  pname text;
  rname text;
  rwishes jsonb;
  gid uuid;
  first_time boolean := false;
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then return jsonb_build_object('error', 'pin_format'); end if;
  if p_token is not null and char_length(p_token) >= 20 then
    select * into s from bunot_secrets where token = p_token for update;
  else
    select sec.* into s
      from bunot_secrets sec join bunot_people p on p.id = sec.person_id join bunot_groups gr on gr.id = p.group_id
     where sec.person_id = p_person and gr.code = lower(trim(coalesce(p_code, ''))) and gr.open_link
       and (gr.join_mode = 'list' or sec.pin_hash is not null)  -- RSVP exchanges: the group link only reopens a paper, never claims one
       for update of sec;
  end if;
  if s.person_id is null then return jsonb_build_object('error', 'not_found'); end if;
  -- 15 wrong PINs in all: locked until the organizer resets it (guessing 4 digits takes thousands)
  if s.locked_until = 'infinity' then return jsonb_build_object('error', 'locked_out'); end if;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object('error', 'locked', 'minutes', ceil(extract(epoch from (s.locked_until - now())) / 60));
  end if;

  if s.pin_hash is null then
    -- a PIN saved on a phone reopens a paper; it never claims one that was reset
    if not p_claim then return jsonb_build_object('error', 'unclaimed'); end if;
    update bunot_secrets set pin_hash = crypt(p_pin, gen_salt('bf')), claimed_at = now(), fails = 0, locked_until = null
     where person_id = s.person_id;
    first_time := true;
  elsif s.pin_hash <> crypt(p_pin, s.pin_hash) then
    if s.total_fails + 1 >= 15 then
      update bunot_secrets set fails = 0, total_fails = total_fails + 1, locked_until = 'infinity' where person_id = s.person_id;
      return jsonb_build_object('error', 'locked_out');
    end if;
    update bunot_secrets
       set fails = case when fails + 1 >= 5 then 0 else fails + 1 end,
           total_fails = total_fails + 1,
           locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' else null end
     where person_id = s.person_id;
    return jsonb_build_object('error', case when s.fails + 1 >= 5 then 'locked' else 'wrong_pin' end, 'left', greatest(0, 4 - s.fails), 'minutes', 15);
  else
    update bunot_secrets set fails = 0, total_fails = 0, locked_until = null where person_id = s.person_id;
  end if;

  if p_wishes is not null and jsonb_typeof(p_wishes) = 'array' then
    select p.group_id into gid from bunot_people p where p.id = s.person_id;
    update bunot_secrets set wishes = (
      select coalesce(jsonb_agg(case when y.u is null and y.ph is null then to_jsonb(y.t)
                                     else jsonb_strip_nulls(jsonb_build_object('t', y.t, 'u', y.u, 'p', y.ph)) end order by y.n), '[]'::jsonb)
        from (
          select a.n,
                 nullif(left(trim(case jsonb_typeof(a.e) when 'string' then a.e #>> '{}'
                                                          when 'object' then coalesce(a.e->>'t', '') else '' end), 120), '') as t,
                 case when jsonb_typeof(a.e) = 'object' and char_length(trim(a.e->>'u')) <= 500
                           and trim(a.e->>'u') ~* '^https?://[^[:space:]/?#]+\.[^[:space:]]*$'
                      then trim(a.e->>'u') end as u,
                 case when jsonb_typeof(a.e) = 'object'
                           and a.e->>'p' ~ ('^https://[a-z0-9.-]+/bunot/' || gid::text || '/' || s.person_id::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$')
                      then a.e->>'p' end as ph
            from jsonb_array_elements(p_wishes) with ordinality a(e, n)
           where a.n <= 5
        ) y
       where y.t is not null or y.u is not null or y.ph is not null)
     where person_id = s.person_id;
  end if;

  select gr.* into g from bunot_groups gr join bunot_people p on p.group_id = gr.id where p.id = s.person_id;
  perform bunot_maybe_draw(g.id);
  select * into g from bunot_groups where id = g.id;
  select * into s from bunot_secrets where person_id = s.person_id;
  select p.name into pname from bunot_people p where p.id = s.person_id;
  select p.name, sec.wishes into rname, rwishes from bunot_people p join bunot_secrets sec on sec.person_id = p.id where p.id = s.receiver_id;
  -- the first time they're handed a name: that's "Opened" on the organizer's list
  if rname is not null and s.seen_at is null then
    update bunot_secrets set seen_at = now() where person_id = s.person_id;
  end if;
  return bunot_group_json(g) || jsonb_build_object(
    'me', jsonb_build_object('id', s.person_id, 'name', pname, 'wishes', s.wishes, 'first_time', first_time, 'pick_changed_at', s.pick_changed_at),
    'pick', case when rname is null then null else jsonb_build_object('name', rname, 'wishes', coalesce(rwishes, '[]'::jsonb)) end);
end;
$$;
grant execute on function bunot_me(text, uuid, text, text, jsonb, boolean) to anon, authenticated;
