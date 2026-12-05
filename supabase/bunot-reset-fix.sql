-- RSVP Studio — Bunot fix (Dec 5 2026 QA): "Reset and give a new pick" could hand back the same
-- leaked name when nobody unopened was free to trade with. Now it moves the person to another place
-- in the circle instead. Replaces bunot_reset, adds bunot_reslot. Safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy).

-- Moves someone to a different place in the circle, so they get a name other than p_avoid (the one
-- that leaked). Out of their spot (whoever drew them takes over their pick), then into a link A -> B
-- with B <> p_avoid: A -> them -> B. A is someone who hasn't looked yet when possible.
-- Returns whether A had already looked (their pick changed; they're told on their page).
create or replace function bunot_reslot(p_person uuid, p_avoid uuid) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare
  me bunot_people;
  link record;
begin
  select * into me from bunot_people where id = p_person;
  perform bunot_splice_out(p_person);
  for link in
    select s.person_id as a, s.receiver_id as b, s.claimed_at
      from bunot_secrets s
      join bunot_people ap on ap.id = s.person_id
      join bunot_people bp on bp.id = s.receiver_id
     where ap.group_id = me.group_id and s.person_id <> p_person and s.receiver_id <> p_person
       and s.receiver_id is distinct from p_avoid
       and (me.pair_key is null or (coalesce(ap.pair_key, '') <> me.pair_key and coalesce(bp.pair_key, '') <> me.pair_key))
     order by (s.claimed_at is not null), random()
  loop
    update bunot_secrets set receiver_id = link.b where person_id = p_person;
    update bunot_secrets set receiver_id = p_person, pick_changed_at = case when claimed_at is not null then now() else pick_changed_at end where person_id = link.a;
    return link.claimed_at is not null;
  end loop;
  raise exception 'BUNOT_NEEDS_REDRAW';
end;
$$;
revoke execute on function bunot_reslot(uuid, uuid) from public, anon, authenticated;

-- Someone forgot their PIN, or (p_swap) someone else opened their name first: they set a new PIN,
-- and with p_swap they get a different name, so what the other person saw is no longer true.
-- First choice: trade picks with someone who hasn't looked yet (nobody who has looked notices).
-- Otherwise they move to another place in the circle, which changes one other person's pick
-- (that person is told on their page). Returns { swapped, other_changed }.
create or replace function bunot_reset(p_person uuid, p_swap boolean default false) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  me bunot_people;
  mine bunot_secrets;
  mine_pair text;
  other record;
  swapped boolean := false;
  other_changed boolean := false;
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
  update bunot_secrets set pin_hash = null, claimed_at = null, flagged_at = null, fails = 0, locked_until = null, pick_changed_at = null where person_id = p_person;
  return jsonb_build_object('swapped', swapped, 'other_changed', other_changed);
end;
$$;
grant execute on function bunot_reset(uuid, boolean) to authenticated;

-- Check: should print 2
select count(*) from pg_proc where proname in ('bunot_reslot', 'bunot_reset');
