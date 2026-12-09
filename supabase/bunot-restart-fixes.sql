-- RSVP Studio — Bunot: fix an exchange instead of starting a new one (Dec 9 2026).
-- Run after the other bunot-*.sql files. ADDITIVE, safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy)
-- before pushing the app code.
--
-- Organizers were making the same exchange 2–4 times (Dec 9: 5 of 20 organizers, 13 of 31
-- exchanges) because a wrong list, a family typed as one name, or the wrong "how people join"
-- looked unfixable. Three things the dashboard couldn't do before:
--
-- 1. bunot_split(person, names[]): one row typed as "Inah & AJ & JB" becomes those people, kept
--    apart from each other. After the draw the new people are slotted in one at a time (one other
--    person's pick changes per new name, someone who hasn't looked yet when possible).
-- 2. bunot_set_join_mode(group, mode): pasted names <-> RSVPs on the invite, at any time. Everyone
--    already in stays in. bunot_rsvp only adds people while join_mode = 'rsvp'.
-- 3. bunot_set_event(group, event, move): with move, an invite your other exchange uses moves to
--    this one (the other keeps its names and loses the invite) instead of BUNOT_EVENT_TAKEN.

-- ── 1 ─────────────────────────────────────────────────────────────────────
create or replace function bunot_split(p_person uuid, p_names text[]) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  me bunot_people;
  g bunot_groups;
  names text[];
  key text;
  nid uuid;
  in_draw boolean;
  changed integer := 0;
begin
  select * into me from bunot_people where id = p_person;
  g := bunot_assert_owner(me.group_id);
  select array_agg(left(trim(n), 60) order by i) into names
    from unnest(p_names) with ordinality as u (n, i) where char_length(trim(n)) > 0;
  if coalesce(array_length(names, 1), 0) < 2 then raise exception 'BUNOT_SPLIT_NEEDS_TWO'; end if;
  -- the household's key: theirs already (kept apart from whoever they were paired with), or a new one
  key := coalesce(me.pair_key, 'h' || substr(encode(gen_random_bytes(6), 'hex'), 1, 10));
  in_draw := g.drawn_at is not null and bunot_is_monito(g)
             and (select receiver_id from bunot_secrets where person_id = p_person) is not null;
  update bunot_people set name = names[1], pair_key = key where id = p_person;
  for i in 2..array_length(names, 1) loop
    nid := bunot_insert_person(g.id, names[i], key);
    -- each new person goes between two people outside the household (bunot_splice_in), so nobody
    -- in it ever draws another member; the first person's own links were outside it already
    if in_draw and bunot_splice_in(nid) then changed := changed + 1; end if;
  end loop;
  update bunot_groups set updated_at = now() where id = g.id;
  return jsonb_build_object('added', array_length(names, 1) - 1, 'changed', changed);
end;
$$;
revoke execute on function bunot_split(uuid, text[]) from public, anon;
grant execute on function bunot_split(uuid, text[]) to authenticated;

-- ── 2 ─────────────────────────────────────────────────────────────────────
create or replace function bunot_set_join_mode(p_group uuid, p_mode text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform bunot_assert_owner(p_group);
  if p_mode not in ('list', 'rsvp') then raise exception 'BUNOT_BAD_MODE'; end if;
  update bunot_groups set join_mode = p_mode, updated_at = now() where id = p_group and join_mode <> p_mode;
end;
$$;
revoke execute on function bunot_set_join_mode(uuid, text) from public, anon;
grant execute on function bunot_set_join_mode(uuid, text) to authenticated;

-- ── 3 ─────────────────────────────────────────────────────────────────────
-- (a new argument: the old 2-argument version goes, or calls would be ambiguous)
drop function if exists bunot_set_event(uuid, uuid);
create or replace function bunot_set_event(p_group uuid, p_event uuid, p_move boolean default false) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform bunot_assert_owner(p_group);
  if p_event is not null and not exists (select 1 from events where id = p_event and owner_id = auth.uid()) then
    raise exception 'BUNOT_NOT_YOURS';
  end if;
  if p_event is not null and exists (select 1 from bunot_groups where event_id = p_event and id <> p_group) then
    if not p_move or exists (select 1 from bunot_groups where event_id = p_event and id <> p_group and owner_id <> auth.uid()) then
      raise exception 'BUNOT_EVENT_TAKEN';
    end if;
    update bunot_groups set event_id = null, updated_at = now() where event_id = p_event and id <> p_group;
  end if;
  update bunot_groups set event_id = p_event, updated_at = now() where id = p_group;
end;
$$;
revoke execute on function bunot_set_event(uuid, uuid, boolean) from public, anon;
grant execute on function bunot_set_event(uuid, uuid, boolean) to authenticated;

-- check: 1|1|1
select (select count(*) from pg_proc where proname = 'bunot_split'),
       (select count(*) from pg_proc where proname = 'bunot_set_join_mode'),
       (select count(*) from pg_proc where proname = 'bunot_set_event');
