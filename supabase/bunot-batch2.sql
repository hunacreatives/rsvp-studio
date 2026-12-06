-- RSVP Studio — Bunot audit batch 2 (Dec 6 2026). Safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy)
-- BEFORE pushing the matching app code. Needs bunot-audit-fixes.sql (already run).
--
-- 1. PIN guessing: 15 wrong PINs in all (not just 5 in a row) locks a paper until the organizer
--    resets its PIN; the row is read FOR UPDATE so parallel guesses can't skip the counter.
-- 2. bunot_reset counts everyone whose pick changed ("changed"), so the dashboard says "two other
--    people" when it was two; it also clears the wrong-PIN count.

alter table bunot_secrets add column if not exists total_fails integer not null default 0;

-- ── 1 ─────────────────────────────────────────────────────────────────────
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
  return bunot_group_json(g) || jsonb_build_object(
    'me', jsonb_build_object('id', s.person_id, 'name', pname, 'wishes', s.wishes, 'first_time', first_time, 'pick_changed_at', s.pick_changed_at),
    'pick', case when rname is null then null else jsonb_build_object('name', rname, 'wishes', coalesce(rwishes, '[]'::jsonb)) end);
end;
$$;
grant execute on function bunot_me(text, uuid, text, text, jsonb, boolean) to anon, authenticated;

-- ── 2 ─────────────────────────────────────────────────────────────────────
create or replace function bunot_reset(p_person uuid, p_swap boolean default false) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  me bunot_people;
  mine bunot_secrets;
  mine_pair text;
  other record;
  swapped boolean := false;
  other_changed boolean := false;
  changed integer := 0;
begin
  select * into me from bunot_people where id = p_person;
  perform bunot_assert_owner(me.group_id);
  select * into mine from bunot_secrets where person_id = p_person;
  mine_pair := coalesce((select pair_key from bunot_people where id = mine.receiver_id), '');
  if p_swap and mine.receiver_id is not null then
    for other in
      select s.person_id, s.receiver_id
        from bunot_secrets s
        join bunot_people op on op.id = s.person_id
        join bunot_people rp on rp.id = s.receiver_id
       where op.group_id = me.group_id and s.person_id <> p_person and s.claimed_at is null
         and s.receiver_id <> p_person and s.person_id <> mine.receiver_id
         and s.receiver_id <> mine.receiver_id
         and (me.pair_key is null or coalesce(rp.pair_key, '') <> me.pair_key)
         and (op.pair_key is null or mine_pair <> op.pair_key)
       order by random()
    loop
      update bunot_secrets set receiver_id = other.receiver_id where person_id = p_person;
      update bunot_secrets set receiver_id = mine.receiver_id where person_id = other.person_id;
      swapped := true;
      exit;
    end loop;
    if not swapped then
      other_changed := bunot_reslot(p_person, mine.receiver_id);
      swapped := true;
    end if;
  end if;
  -- everyone else whose pick changed in this reset (and had looked, so they're told): their giver
  -- taking over the old pick, and the one they were slotted in after
  select count(*) into changed from bunot_secrets s join bunot_people p on p.id = s.person_id
   where p.group_id = me.group_id and s.person_id <> p_person and s.pick_changed_at = now();
  update bunot_secrets set pin_hash = null, claimed_at = null, flagged_at = null, fails = 0, total_fails = 0, locked_until = null, pick_changed_at = null where person_id = p_person;
  return jsonb_build_object('swapped', swapped, 'other_changed', changed > 0, 'changed', changed);
end;
$$;
grant execute on function bunot_reset(uuid, boolean) to authenticated;

-- Check: total_fails exists (1), and both functions (2)
select (select count(*) from information_schema.columns where table_name = 'bunot_secrets' and column_name = 'total_fails') as total_fails_column,
       (select count(*) from pg_proc where proname in ('bunot_me', 'bunot_reset')) as functions;
