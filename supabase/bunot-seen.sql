-- RSVP Studio — Bunot "Opened" fix (Dec 9 2026). Safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy)
-- BEFORE pushing the matching app code. Needs bunot-batch2.sql (already run).
--
-- The organizer's "Opened" pill read claimed_at, which is set when someone first sets their PIN.
-- People who join by RSVP can set a PIN (and a wishlist) before the names are drawn, so after the
-- draw they all showed "Opened" without having seen a name.
-- Now: seen_at is set the first time bunot_me hands a person their pick, and bunot_status sends
-- `seen` (claimed and seen) for the pill. `looked` (claimed) stays as it was: it still decides
-- "Reset their PIN" and whether the personal link is shown.

alter table bunot_secrets add column if not exists seen_at timestamptz;

-- Backfill: anyone who set their PIN after the draw saw their pick right then.
-- Anyone who set it before the draw shows "Not yet" until they open the page again.
update bunot_secrets s
   set seen_at = s.claimed_at
  from bunot_people p join bunot_groups g on g.id = p.group_id
 where p.id = s.person_id
   and s.seen_at is null
   and s.claimed_at is not null
   and s.receiver_id is not null
   and g.drawn_at is not null
   and s.claimed_at >= g.drawn_at;

-- bunot_me: the batch-2 version, plus seen_at the first time a pick is returned.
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
    select * into s from bunot_secrets where token = p_token for update;
  else
    select sec.* into s
      from bunot_secrets sec join bunot_people p on p.id = sec.person_id join bunot_groups gr on gr.id = p.group_id
     where sec.person_id = p_person and gr.code = lower(trim(coalesce(p_code, ''))) and gr.open_link and gr.join_mode = 'list'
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

-- bunot_status: adds `seen` (claimed, and has been handed their name). A PIN reset clears
-- claimed_at, so a reset person shows "Not yet" again until they open it.
create or replace function bunot_status(p_group uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare g bunot_groups := bunot_assert_owner(p_group);
begin
  perform bunot_maybe_draw(p_group);
  select * into g from bunot_groups where id = p_group;
  return bunot_group_json(g) || jsonb_build_object('id', g.id, 'event_id', g.event_id, 'open_link', g.open_link, 'revealed', g.revealed_at is not null, 'people', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', p.id, 'name', p.name, 'pair', p.pair_key, 'by_rsvp', p.rsvp_id is not null,
             'left', p.left_at is not null,
             'looked', s.claimed_at is not null,
             'seen', s.claimed_at is not null and s.seen_at is not null,
             'flagged', s.flagged_at is not null,
             'wished', jsonb_array_length(s.wishes) > 0,
             'in_draw', s.receiver_id is not null,
             'token', case when s.claimed_at is null then s.token end) order by p.sort, p.created_at)
      from bunot_people p join bunot_secrets s on s.person_id = p.id
     where p.group_id = p_group), '[]'::jsonb));
end;
$$;
grant execute on function bunot_status(uuid) to authenticated;

-- check: seen | claimed | people   (seen <= claimed)
select count(*) filter (where seen_at is not null) as seen, count(*) filter (where claimed_at is not null) as claimed, count(*) as people from bunot_secrets;
