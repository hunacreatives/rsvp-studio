-- RSVP Studio — Bunot audit fixes (Dec 6 2026). Safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy)
-- BEFORE pushing the matching app code (api/wedding-rsvp.ts, JoinPage.tsx, Dashboard.tsx,
-- PartyScreen.tsx). The old app keeps working with this SQL in place.
--
-- 1. bunot_rsvp says whether this reply just put the guest in ("fresh"). The RSVP form only hands
--    back the personal link then; a repeat reply (anyone who knows a guest's email and first name)
--    gets it by email only.
-- 2. bunot_me(p_claim => false): reopening a paper with a PIN saved on the phone never claims a
--    name that has no PIN. After the organizer resets someone ("New PIN and name"), whoever had
--    opened their name can't silently claim the new pick with their saved PIN.
-- 3. bunot_for_invite no longer includes the group code (anyone with the public invite could open
--    a pasted-names exchange's list and claim unopened names).
-- 4. bunot_flag by group code needs the group link to be open (as bunot_me does).
-- 5. A draw or redraw leaves out people marked "can't make it" (left_at) instead of putting them
--    back in, and keeps "revealed" once the reveal has been shown.
-- 6. The full reveal (who drew who) opens on the party date, Philippine time: BUNOT_TOO_EARLY
--    before it, BUNOT_NO_PARTY_DATE without one.

-- ── 1 ─────────────────────────────────────────────────────────────────────
create or replace function bunot_rsvp(p_event uuid, p_rsvp uuid, p_name text, p_join boolean) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  g bunot_groups;
  pid uuid;
  fresh boolean := false;
begin
  select * into g from bunot_groups where event_id = p_event order by created_at desc limit 1;
  if g.id is null or p_rsvp is null or g.join_mode <> 'rsvp' then return null; end if;
  select id into pid from bunot_people where group_id = g.id and rsvp_id = p_rsvp;
  if p_join then
    if pid is null then
      -- only the Christmas designs ask "Count me in": on any other design, nobody joins unasked
      if not exists (select 1 from wedding_sites w where w.event_id = p_event
                       and coalesce(w.published_presentation->>'activeTemplateId', '') like 'xmas-%') then
        return null;
      end if;
      begin
        pid := bunot_insert_person(g.id, coalesce(nullif(trim(p_name), ''), 'Guest'), null, p_rsvp);
        fresh := true;
      exception when others then
        return null; -- full (300): the reply still stands
      end;
      if g.drawn_at is not null and bunot_is_monito(g) and not bunot_frozen(g) then
        begin
          perform bunot_splice_in(pid);
        exception when others then
          null; -- waits for the organizer
        end;
      end if;
    else
      update bunot_people set name = left(coalesce(nullif(trim(p_name), ''), name), 60), left_at = null where id = pid;
    end if;
    update bunot_groups set updated_at = now() where id = g.id;
    return jsonb_build_object('token', (select token from bunot_secrets where person_id = pid), 'kind', g.kind, 'fresh', fresh);
  end if;
  if pid is not null then
    if g.drawn_at is not null and bunot_is_monito(g) and (select receiver_id from bunot_secrets where person_id = pid) is not null then
      if bunot_frozen(g) or (select count(*) from bunot_people where group_id = g.id) <= 3 then
        update bunot_people set left_at = coalesce(left_at, now()) where id = pid;
      else
        begin
          perform bunot_splice_out(pid);
          delete from bunot_people where id = pid;
        exception when others then
          update bunot_people set left_at = coalesce(left_at, now()) where id = pid;
        end;
      end if;
    else
      delete from bunot_people where id = pid;
    end if;
    update bunot_groups set updated_at = now() where id = g.id;
  end if;
  return null;
end;
$$;
revoke execute on function bunot_rsvp(uuid, uuid, text, boolean) from public, anon, authenticated;
grant execute on function bunot_rsvp(uuid, uuid, text, boolean) to service_role;

-- ── 2 ─────────────────────────────────────────────────────────────────────
-- (a new argument: the old 5-argument version goes, or calls would be ambiguous)
drop function if exists bunot_me(text, uuid, text, text, jsonb);
create or replace function bunot_me(p_code text, p_person uuid, p_token text, p_pin text, p_wishes jsonb default null, p_claim boolean default true) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  s bunot_secrets;
  g bunot_groups;
  pname text;
  rname text;
  rwishes jsonb;
  first_time boolean := false;
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then return jsonb_build_object('error', 'pin_format'); end if;
  if p_token is not null and char_length(p_token) >= 20 then
    select * into s from bunot_secrets where token = p_token;
  else
    select sec.* into s
      from bunot_secrets sec join bunot_people p on p.id = sec.person_id join bunot_groups gr on gr.id = p.group_id
     where sec.person_id = p_person and gr.code = lower(trim(coalesce(p_code, ''))) and gr.open_link and gr.join_mode = 'list';
  end if;
  if s.person_id is null then return jsonb_build_object('error', 'not_found'); end if;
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
    update bunot_secrets
       set fails = case when fails + 1 >= 5 then 0 else fails + 1 end,
           locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' else null end
     where person_id = s.person_id;
    return jsonb_build_object('error', case when s.fails + 1 >= 5 then 'locked' else 'wrong_pin' end, 'left', greatest(0, 4 - s.fails), 'minutes', 15);
  else
    update bunot_secrets set fails = 0, locked_until = null where person_id = s.person_id;
  end if;

  if p_wishes is not null and jsonb_typeof(p_wishes) = 'array' then
    update bunot_secrets set wishes = (
      select coalesce(jsonb_agg(left(trim(w), 120)), '[]'::jsonb)
        from (select jsonb_array_elements_text(p_wishes) as w limit 5) x
       where char_length(trim(w)) > 0)
     where person_id = s.person_id;
  end if;

  select gr.* into g from bunot_groups gr join bunot_people p on p.group_id = gr.id where p.id = s.person_id;
  perform bunot_maybe_draw(g.id);
  select * into g from bunot_groups where id = g.id;
  select * into s from bunot_secrets where person_id = s.person_id;
  select p.name into pname from bunot_people p where p.id = s.person_id;
  select p.name, sec.wishes into rname, rwishes from bunot_people p join bunot_secrets sec on sec.person_id = p.id where p.id = s.receiver_id;
  return bunot_group_json(g) || jsonb_build_object(
    'me', jsonb_build_object('id', s.person_id, 'name', pname, 'wishes', s.wishes, 'first_time', first_time, 'pick_changed_at', s.pick_changed_at),
    'pick', case when rname is null then null else jsonb_build_object('name', rname, 'wishes', coalesce(rwishes, '[]'::jsonb)) end);
end;
$$;
grant execute on function bunot_me(text, uuid, text, text, jsonb, boolean) to anon, authenticated;

-- ── 3 ─────────────────────────────────────────────────────────────────────
create or replace function bunot_for_invite(p_slug text) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select bunot_group_json(g) - 'code'
    from bunot_groups g join wedding_sites w on w.event_id = g.event_id
   where w.slug = p_slug
   order by g.created_at desc limit 1;
$$;
grant execute on function bunot_for_invite(text) to anon, authenticated;

-- ── 4 ─────────────────────────────────────────────────────────────────────
create or replace function bunot_flag(p_code text, p_person uuid, p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare pid uuid;
begin
  if p_token is not null and char_length(p_token) >= 20 then
    select person_id into pid from bunot_secrets where token = p_token;
  else
    select p.id into pid from bunot_people p join bunot_groups g on g.id = p.group_id
     where p.id = p_person and g.code = lower(trim(coalesce(p_code, ''))) and g.open_link and g.join_mode = 'list';
  end if;
  if pid is null then return false; end if;
  update bunot_secrets set flagged_at = coalesce(flagged_at, now()) where person_id = pid and claimed_at is not null;
  return true;
end;
$$;
grant execute on function bunot_flag(text, uuid, text) to anon, authenticated;

-- ── 5 ─────────────────────────────────────────────────────────────────────
-- Draws (or redraws) everyone still coming as one circle. Anyone who had already looked is told
-- their pick changed. People marked "can't make it" stay out (no name, nobody draws them).
create or replace function bunot_draw_circle(p_group uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  ids uuid[];
  pairs text[];
  n integer;
  ok boolean;
begin
  select count(*) into n from bunot_people where group_id = p_group and left_at is null;
  if n < 3 then raise exception 'BUNOT_TOO_FEW'; end if;
  for attempt in 1..2000 loop
    select array_agg(id order by r), array_agg(coalesce(pair_key, '') order by r)
      into ids, pairs
      from (select id, pair_key, random() as r from bunot_people where group_id = p_group and left_at is null) s;
    ok := true;
    for i in 1..n loop
      if pairs[i] <> '' and pairs[i] = pairs[i % n + 1] then ok := false; exit; end if;
    end loop;
    if ok then
      for i in 1..n loop
        update bunot_secrets
           set receiver_id = ids[i % n + 1],
               pick_changed_at = case when claimed_at is not null and receiver_id is not null and receiver_id <> ids[i % n + 1] then now() else pick_changed_at end
         where person_id = ids[i];
      end loop;
      update bunot_secrets s set receiver_id = null
        from bunot_people p where p.id = s.person_id and p.group_id = p_group and p.left_at is not null;
      update bunot_groups set drawn_at = now(), updated_at = now() where id = p_group;
      return;
    end if;
  end loop;
  raise exception 'BUNOT_NO_DRAW';
end;
$$;
revoke execute on function bunot_draw_circle(uuid) from public, anon, authenticated;

-- ── 6 ─────────────────────────────────────────────────────────────────────
create or replace function bunot_reveal(p_group uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  g bunot_groups := bunot_assert_owner(p_group);
  chains jsonb := '[]'::jsonb;
  chain jsonb;
  start uuid;
  cur uuid;
  nxt uuid;
  seen uuid[] := '{}';
begin
  if g.drawn_at is null or not bunot_is_monito(g) then raise exception 'BUNOT_NOT_A_DRAW'; end if;
  -- who drew who stays hidden from everyone, the organizer too, until the party
  if g.party_date is null then raise exception 'BUNOT_NO_PARTY_DATE'; end if;
  if bunot_today() < g.party_date then raise exception 'BUNOT_TOO_EARLY'; end if;
  update bunot_groups set revealed_at = coalesce(revealed_at, now()) where id = p_group;
  loop
    start := null;
    select p.id into start from bunot_people p join bunot_secrets s on s.person_id = p.id
     where p.group_id = p_group and s.receiver_id is not null and not (p.id = any(seen)) order by random() limit 1;
    exit when start is null;
    chain := '[]'::jsonb;
    cur := start;
    loop
      seen := seen || cur;
      select receiver_id into nxt from bunot_secrets where person_id = cur;
      exit when nxt is null;
      chain := chain || jsonb_build_object('giver', (select name from bunot_people where id = cur), 'receiver', (select name from bunot_people where id = nxt),
                                           'wishes', (select wishes from bunot_secrets where person_id = nxt));
      cur := nxt;
      exit when cur = start or cur = any(seen);
    end loop;
    chains := chains || jsonb_build_array(chain);
  end loop;
  return chains;
end;
$$;
grant execute on function bunot_reveal(uuid) to authenticated;

-- Check: should print 6 rows, and bunot_me with 6 arguments
select proname, pronargs from pg_proc
 where proname in ('bunot_rsvp', 'bunot_me', 'bunot_for_invite', 'bunot_flag', 'bunot_draw_circle', 'bunot_reveal')
 order by proname;
