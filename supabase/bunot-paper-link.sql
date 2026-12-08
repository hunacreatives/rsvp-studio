-- RSVP Studio — Bunot paper link for RSVP exchanges (Dec 9 2026). Safe to re-run. Run on LIVE
-- (ubonzkfflxqwcwlbemmy) BEFORE pushing the matching app code. Needs bunot-nudges.sql (already run).
--
-- Exchanges that people join by RSVPing to an invite had no group link: /bunot/<code> said "use your
-- personal link". Now it lists everyone who has already set a PIN; they tap their name and enter it.
-- It never sets a new PIN on an RSVP exchange, so nobody can claim someone else's paper from it:
-- people without a PIN yet still use the personal link from their email.
-- Exchanges with a typed-in list of names (join_mode 'list') work exactly as before.

create or replace function bunot_open(p_code text, p_token text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  g bunot_groups;
  pid uuid;
begin
  if p_token is not null and char_length(p_token) >= 20 then
    select s.person_id into pid from bunot_secrets s where s.token = p_token;
    if pid is null then return null; end if;
    select gr.* into g from bunot_groups gr join bunot_people p on p.group_id = gr.id where p.id = pid;
    perform bunot_maybe_draw(g.id);
    select * into g from bunot_groups where id = g.id;
    return bunot_group_json(g) || jsonb_build_object('personal', true, 'people', (
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'taken', s.claimed_at is not null))
        from bunot_people p join bunot_secrets s on s.person_id = p.id where p.id = pid));
  end if;
  select * into g from bunot_groups where code = lower(trim(coalesce(p_code, '')));
  if g.id is null then return null; end if;
  perform bunot_maybe_draw(g.id);
  select * into g from bunot_groups where id = g.id;
  if not g.open_link then
    return bunot_group_json(g) || jsonb_build_object('people', '[]'::jsonb, 'closed', true);
  end if;
  if g.join_mode = 'rsvp' then
    -- only people who already have a PIN (and haven't left); nobody to list yet = the old "use your personal link"
    return bunot_group_json(g) || jsonb_build_object('pin_only', true, 'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'taken', true) order by lower(p.name))
        from bunot_people p join bunot_secrets s on s.person_id = p.id
       where p.group_id = g.id and s.pin_hash is not null and p.left_at is null), '[]'::jsonb),
      'closed', not exists (select 1 from bunot_people p join bunot_secrets s on s.person_id = p.id
                             where p.group_id = g.id and s.pin_hash is not null and p.left_at is null));
  end if;
  return bunot_group_json(g) || jsonb_build_object('people', coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'taken', s.claimed_at is not null) order by lower(p.name))
      from bunot_people p join bunot_secrets s on s.person_id = p.id
     where p.group_id = g.id), '[]'::jsonb));
end;
$$;
grant execute on function bunot_open(text, text) to anon, authenticated;

-- bunot_me: as in bunot-seen.sql; the group link also reopens papers on RSVP exchanges (PIN already set).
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

-- "I never set a PIN" from the group link works on RSVP exchanges too (it only flags a claimed paper).
create or replace function bunot_flag(p_code text, p_person uuid, p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare pid uuid;
begin
  if p_token is not null and char_length(p_token) >= 20 then
    select person_id into pid from bunot_secrets where token = p_token;
  else
    select p.id into pid from bunot_people p join bunot_groups g on g.id = p.group_id
     where p.id = p_person and g.code = lower(trim(coalesce(p_code, ''))) and g.open_link;
  end if;
  if pid is null then return false; end if;
  update bunot_secrets set flagged_at = coalesce(flagged_at, now()) where person_id = pid and claimed_at is not null;
  return true;
end;
$$;
grant execute on function bunot_flag(text, uuid, text) to anon, authenticated;

-- check: RSVP exchanges and how many people can use the paper link now
select g.name, g.join_mode, count(*) filter (where s.pin_hash is not null) as can_use_paper_link, count(*) as people
  from bunot_groups g join bunot_people p on p.group_id = g.id join bunot_secrets s on s.person_id = p.id
 where g.join_mode = 'rsvp' group by g.id, g.name, g.join_mode order by g.name;
