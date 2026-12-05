-- RSVP Studio — Bunot: free Christmas exchanges (monito monita, exchange gift, white elephant). Dec 2026.
-- ADDITIVE, safe to re-run. Run on LIVE (project ubonzkfflxqwcwlbemmy) before pushing Bunot.
--
--   bunot_groups    one per exchange; its organizer (a free account) owns it.
--                   kind:  weekly  monito monita with weekly themes
--                          once    one-time name draw (one gift at the party)
--                          numbers bring a gift, draw a number (nothing drawn ahead)
--                          steal   white elephant (nothing drawn ahead; steals at the party)
--                   join_mode: list (organizer types the names; one group link for the chat)
--                              rsvp (guests join by RSVPing on the party's invite, event_id)
--   bunot_people    the names in it. The organizer can READ these (names only); every change
--                   goes through the functions below.
--   bunot_secrets   who drew who, each person's private link, PIN and wishlist. NO policies:
--                   nobody reads it directly, organizer included. Only the functions touch it.
--
-- The draw is one big circle (everyone gives to the next person): nobody draws their own name,
-- nobody is left out, and at the party the reveal walks the circle without a break. People with
-- the same pair_key (a couple written as "Ana & Ben") never draw each other.
-- The organizer never sees who drew who until they start the party reveal (revealed_at).

create extension if not exists pgcrypto;

create table if not exists bunot_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  code text not null unique check (char_length(code) between 6 and 12),
  kind text not null default 'weekly' check (kind in ('weekly', 'once', 'numbers', 'steal')),
  join_mode text not null default 'list' check (join_mode in ('list', 'rsvp')),
  event_id uuid references events (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  party_date date,
  venue text check (venue is null or char_length(venue) <= 120),
  budget integer check (budget is null or budget between 0 and 1000000),
  weekly_budget integer check (weekly_budget is null or weekly_budget between 0 and 1000000),
  note text check (note is null or char_length(note) <= 400),
  -- [{ "date": "2026-12-14", "theme": "Something sweet" }, …]
  themes jsonb not null default '[]'::jsonb check (jsonb_typeof(themes) = 'array' and pg_column_size(themes) <= 8000),
  steals_max integer not null default 3 check (steals_max between 1 and 9),
  -- monito kinds: drawn automatically on this day (Manila) if the organizer hasn't drawn yet
  draw_on date,
  -- false = the group link shows nothing (personal links still work)
  open_link boolean not null default true,
  drawn_at timestamptz,
  revealed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bunot_groups_owner_idx on bunot_groups (owner_id, updated_at desc);
create index if not exists bunot_groups_event_idx on bunot_groups (event_id);

create table if not exists bunot_people (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references bunot_groups (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  pair_key text check (pair_key is null or char_length(pair_key) <= 40),
  -- joined by RSVP: that reply (a changed reply updates the same person)
  rsvp_id uuid,
  -- an RSVP changed to "can't make it" after the freeze: the organizer decides
  left_at timestamptz,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  unique (group_id, rsvp_id)
);
create index if not exists bunot_people_group_idx on bunot_people (group_id, sort);

create table if not exists bunot_secrets (
  person_id uuid primary key references bunot_people (id) on delete cascade,
  receiver_id uuid references bunot_people (id) on delete set null,
  token text not null unique check (char_length(token) >= 20),
  pin_hash text,
  claimed_at timestamptz,
  -- "That wasn't me": they found their name already opened by someone else
  flagged_at timestamptz,
  -- their pick changed after they had looked (a late joiner or a dropout)
  pick_changed_at timestamptz,
  wishes jsonb not null default '[]'::jsonb check (jsonb_typeof(wishes) = 'array' and pg_column_size(wishes) <= 4000),
  fails integer not null default 0,
  locked_until timestamptz
);

alter table bunot_groups enable row level security;
alter table bunot_people enable row level security;
alter table bunot_secrets enable row level security;

drop policy if exists "bunot_groups_owner_read" on bunot_groups;
create policy "bunot_groups_owner_read" on bunot_groups for select using (owner_id = auth.uid());
drop policy if exists "bunot_groups_owner_update" on bunot_groups;
create policy "bunot_groups_owner_update" on bunot_groups for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "bunot_groups_owner_delete" on bunot_groups;
create policy "bunot_groups_owner_delete" on bunot_groups for delete using (owner_id = auth.uid());

drop policy if exists "bunot_people_owner_read" on bunot_people;
create policy "bunot_people_owner_read" on bunot_people for select
  using (exists (select 1 from bunot_groups g where g.id = group_id and g.owner_id = auth.uid()));
-- bunot_secrets: deliberately no policies.

-- The organizer may change only these columns directly.
revoke insert, update on bunot_groups from anon, authenticated;
grant update (name, party_date, venue, budget, weekly_budget, note, themes, steals_max, draw_on, open_link, updated_at) on bunot_groups to authenticated;
revoke insert, update, delete on bunot_people from anon, authenticated;
revoke all on bunot_secrets from anon, authenticated;

-- ── Helpers (not callable from the app) ──────────────────────────────────

create or replace function bunot_today() returns date
language sql stable as $$ select (now() at time zone 'Asia/Manila')::date $$;

-- Short group codes: no 0/o/1/l/i, so they read clearly in a group chat.
create or replace function bunot_new_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  out text;
begin
  loop
    out := '';
    for i in 1..7 loop
      out := out || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from bunot_groups where code = out);
  end loop;
  return out;
end;
$$;

create or replace function bunot_is_monito(g bunot_groups) returns boolean
language sql immutable as $$ select g.kind in ('weekly', 'once') $$;

-- Late joins and dropouts stop changing the draw by themselves 3 days before the party.
create or replace function bunot_frozen(g bunot_groups) returns boolean
language sql stable as $$ select g.party_date is not null and bunot_today() >= g.party_date - 3 $$;

create or replace function bunot_insert_person(p_group uuid, p_name text, p_pair text, p_rsvp uuid default null) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare nid uuid;
begin
  if (select count(*) from bunot_people where group_id = p_group) >= 300 then raise exception 'BUNOT_TOO_MANY'; end if;
  insert into bunot_people (group_id, name, pair_key, rsvp_id, sort)
    values (p_group, left(trim(p_name), 60), nullif(left(coalesce(p_pair, ''), 40), ''), p_rsvp,
            coalesce((select max(sort) from bunot_people where group_id = p_group), 0) + 1)
    returning id into nid;
  insert into bunot_secrets (person_id, token) values (nid, encode(gen_random_bytes(16), 'hex'));
  return nid;
end;
$$;

-- Draws (or redraws) the whole group as one circle. Everyone gets a fresh name; anyone who had
-- already looked is told their pick changed.
create or replace function bunot_draw_circle(p_group uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  ids uuid[];
  pairs text[];
  n integer;
  ok boolean;
begin
  select count(*) into n from bunot_people where group_id = p_group;
  if n < 3 then raise exception 'BUNOT_TOO_FEW'; end if;
  for attempt in 1..2000 loop
    select array_agg(id order by r), array_agg(coalesce(pair_key, '') order by r)
      into ids, pairs
      from (select id, pair_key, random() as r from bunot_people where group_id = p_group) s;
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
      update bunot_people set left_at = null where group_id = p_group;
      update bunot_groups set drawn_at = now(), revealed_at = null, updated_at = now() where id = p_group;
      return;
    end if;
  end loop;
  raise exception 'BUNOT_NO_DRAW';
end;
$$;

-- Slots someone into an existing draw: whoever gave to some person now gives to the newcomer,
-- and the newcomer takes over that person. The giver is someone who hasn't looked yet when
-- possible, so as few people as possible see their name change. Returns whether that giver
-- had already looked.
create or replace function bunot_splice_in(p_person uuid) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare
  me bunot_people;
  giver record;
begin
  select * into me from bunot_people where id = p_person;
  for giver in
    select s.person_id, s.receiver_id, s.claimed_at
      from bunot_secrets s
      join bunot_people gp on gp.id = s.person_id
      join bunot_people rp on rp.id = s.receiver_id
     where gp.group_id = me.group_id and gp.id <> me.id
       and (me.pair_key is null or (coalesce(gp.pair_key, '') <> me.pair_key and coalesce(rp.pair_key, '') <> me.pair_key))
     order by (s.claimed_at is not null), random()
  loop
    update bunot_secrets set receiver_id = giver.receiver_id where person_id = me.id;
    update bunot_secrets set receiver_id = me.id, pick_changed_at = case when claimed_at is not null then now() else pick_changed_at end
     where person_id = giver.person_id;
    return giver.claimed_at is not null;
  end loop;
  raise exception 'BUNOT_NO_DRAW';
end;
$$;

-- p_giver has no pick and p_orphan has no giver. Take another link A -> B that both fit and
-- make it p_giver -> B and A -> p_orphan. Only those two givers' picks change.
create or replace function bunot_relink(p_giver uuid, p_orphan uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  gp text := coalesce((select pair_key from bunot_people where id = p_giver), '');
  op text := coalesce((select pair_key from bunot_people where id = p_orphan), '');
  link record;
begin
  for link in
    select s.person_id as a, s.receiver_id as b
      from bunot_secrets s
      join bunot_people ap on ap.id = s.person_id
      join bunot_people bp on bp.id = s.receiver_id
     where ap.group_id = (select group_id from bunot_people where id = p_giver)
       and s.person_id not in (p_giver, p_orphan) and s.receiver_id not in (p_giver, p_orphan)
       and (gp = '' or coalesce(bp.pair_key, '') <> gp)
       and (op = '' or coalesce(ap.pair_key, '') <> op)
     order by (s.claimed_at is not null), random()
  loop
    update bunot_secrets set receiver_id = link.b, pick_changed_at = case when claimed_at is not null then now() else pick_changed_at end where person_id = p_giver;
    update bunot_secrets set receiver_id = p_orphan, pick_changed_at = case when claimed_at is not null then now() else pick_changed_at end where person_id = link.a;
    return;
  end loop;
  raise exception 'BUNOT_NEEDS_REDRAW';
end;
$$;

-- Takes someone out of the draw: whoever drew them takes over their pick. If that would leave
-- the giver with themselves or their partner, the two loose ends are re-linked elsewhere.
create or replace function bunot_splice_out(p_person uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  next_id uuid;
  giver_id uuid;
  gpair text;
  npair text;
begin
  select receiver_id into next_id from bunot_secrets where person_id = p_person;
  select person_id into giver_id from bunot_secrets where receiver_id = p_person;
  update bunot_secrets set receiver_id = null where person_id = p_person;
  if giver_id is null or next_id is null then return; end if;
  gpair := coalesce((select pair_key from bunot_people where id = giver_id), '');
  npair := coalesce((select pair_key from bunot_people where id = next_id), '');
  if giver_id = next_id or (gpair <> '' and gpair = npair) then
    update bunot_secrets set receiver_id = null where person_id = giver_id;
    perform bunot_relink(giver_id, next_id);
  else
    update bunot_secrets set receiver_id = next_id, pick_changed_at = case when claimed_at is not null then now() else pick_changed_at end
     where person_id = giver_id;
  end if;
end;
$$;

-- Monito kinds with a draw date: drawn the first time anyone opens the exchange on or after it.
create or replace function bunot_maybe_draw(p_group uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare g bunot_groups;
begin
  select * into g from bunot_groups where id = p_group for update;
  if g.drawn_at is null and bunot_is_monito(g) and g.draw_on is not null and bunot_today() >= g.draw_on
     and (select count(*) from bunot_people where group_id = p_group) >= 3 then
    begin
      perform bunot_draw_circle(p_group);
    exception when others then
      null; -- can't be drawn as it stands; the organizer still sees "Draw" waiting
    end;
  end if;
end;
$$;

create or replace function bunot_assert_owner(p_group uuid) returns bunot_groups
language plpgsql stable security definer set search_path = public, extensions as $$
declare g bunot_groups;
begin
  select * into g from bunot_groups where id = p_group and owner_id = auth.uid();
  if g.id is null then raise exception 'BUNOT_NOT_YOURS'; end if;
  return g;
end;
$$;

create or replace function bunot_group_json(g bunot_groups) returns jsonb
language sql stable as $$
  select jsonb_build_object('name', g.name, 'kind', g.kind, 'join_mode', g.join_mode, 'party_date', g.party_date, 'venue', g.venue,
    'budget', g.budget, 'weekly_budget', g.weekly_budget, 'note', g.note, 'themes', g.themes, 'steals_max', g.steals_max,
    'draw_on', g.draw_on, 'drawn', g.drawn_at is not null, 'code', g.code);
$$;

do $$
declare f text;
begin
  foreach f in array array['bunot_new_code()', 'bunot_insert_person(uuid,text,text,uuid)', 'bunot_draw_circle(uuid)', 'bunot_splice_in(uuid)',
    'bunot_splice_out(uuid)', 'bunot_relink(uuid,uuid)', 'bunot_maybe_draw(uuid)', 'bunot_assert_owner(uuid)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;

-- ── The organizer ─────────────────────────────────────────────────────────

-- p: { name, kind, join_mode, party_date, venue, budget, weekly_budget, note, themes, steals_max,
--      draw_on, draw_now, people: [{ name, pair }] }
-- Up to 20 exchanges per account. Exchanges 60 days past their party are cleared here.
create or replace function bunot_create(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  me uuid := auth.uid();
  g bunot_groups;
  person jsonb;
begin
  if me is null then raise exception 'BUNOT_SIGN_IN'; end if;
  delete from bunot_groups where party_date < bunot_today() - 60;
  if (select count(*) from bunot_groups where owner_id = me) >= 20 then raise exception 'BUNOT_LIMIT'; end if;
  if jsonb_array_length(coalesce(p->'people', '[]'::jsonb)) > 300 then raise exception 'BUNOT_TOO_MANY'; end if;
  insert into bunot_groups (owner_id, code, kind, join_mode, name, party_date, venue, budget, weekly_budget, note, themes, steals_max, draw_on)
    values (me, bunot_new_code(),
            coalesce(p->>'kind', 'weekly'), coalesce(p->>'join_mode', 'list'),
            coalesce(nullif(left(trim(p->>'name'), 80), ''), 'Christmas exchange'),
            nullif(p->>'party_date', '')::date,
            nullif(left(trim(coalesce(p->>'venue', '')), 120), ''),
            nullif(p->>'budget', '')::int, nullif(p->>'weekly_budget', '')::int,
            nullif(left(trim(coalesce(p->>'note', '')), 400), ''),
            case when jsonb_typeof(p->'themes') = 'array' then p->'themes' else '[]'::jsonb end,
            coalesce(nullif(p->>'steals_max', '')::int, 3),
            nullif(p->>'draw_on', '')::date)
    returning * into g;
  for person in select * from jsonb_array_elements(coalesce(p->'people', '[]'::jsonb)) loop
    if char_length(trim(coalesce(person->>'name', ''))) > 0 then
      perform bunot_insert_person(g.id, person->>'name', person->>'pair');
    end if;
  end loop;
  if coalesce((p->>'draw_now')::boolean, false) and bunot_is_monito(g) then
    perform bunot_draw_circle(g.id);
  end if;
  return jsonb_build_object('id', g.id, 'code', g.code);
end;
$$;
grant execute on function bunot_create(jsonb) to authenticated;

-- Draw now, or a fresh draw for everyone.
create or replace function bunot_draw(p_group uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare g bunot_groups := bunot_assert_owner(p_group);
begin
  if not bunot_is_monito(g) then raise exception 'BUNOT_NOT_A_DRAW'; end if;
  perform bunot_draw_circle(p_group);
end;
$$;
grant execute on function bunot_draw(uuid) to authenticated;

create or replace function bunot_add(p_group uuid, p_name text, p_pair text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  g bunot_groups := bunot_assert_owner(p_group);
  nid uuid;
  looked boolean := false;
begin
  nid := bunot_insert_person(p_group, p_name, p_pair);
  if g.drawn_at is not null and bunot_is_monito(g) then looked := bunot_splice_in(nid); end if;
  update bunot_groups set updated_at = now() where id = p_group;
  return jsonb_build_object('id', nid, 'giver_had_looked', looked);
end;
$$;
grant execute on function bunot_add(uuid, text, text) to authenticated;

-- Someone who isn't in the draw yet (joined by RSVP after the freeze) goes in.
create or replace function bunot_put_in(p_person uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  g bunot_groups := bunot_assert_owner((select group_id from bunot_people where id = p_person));
begin
  if g.drawn_at is null or not bunot_is_monito(g) or (select receiver_id from bunot_secrets where person_id = p_person) is not null then
    return jsonb_build_object('giver_had_looked', false);
  end if;
  return jsonb_build_object('giver_had_looked', bunot_splice_in(p_person));
end;
$$;
grant execute on function bunot_put_in(uuid) to authenticated;

create or replace function bunot_remove(p_person uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  g bunot_groups := bunot_assert_owner((select group_id from bunot_people where id = p_person));
begin
  if g.drawn_at is not null and bunot_is_monito(g) and (select receiver_id from bunot_secrets where person_id = p_person) is not null then
    if (select count(*) from bunot_people where group_id = g.id) <= 3 then raise exception 'BUNOT_TOO_FEW'; end if;
    perform bunot_splice_out(p_person);
  end if;
  delete from bunot_people where id = p_person;
  update bunot_groups set updated_at = now() where id = g.id;
end;
$$;
grant execute on function bunot_remove(uuid) to authenticated;

create or replace function bunot_rename(p_person uuid, p_name text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform bunot_assert_owner((select group_id from bunot_people where id = p_person));
  update bunot_people set name = left(trim(p_name), 60) where id = p_person and char_length(trim(p_name)) > 0;
end;
$$;
grant execute on function bunot_rename(uuid, text) to authenticated;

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

-- A "someone else opened my name" flag that was a false alarm: dismissed, nothing else changes.
create or replace function bunot_clear_flag(p_person uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform bunot_assert_owner((select group_id from bunot_people where id = p_person));
  update bunot_secrets set flagged_at = null where person_id = p_person;
end;
$$;
grant execute on function bunot_clear_flag(uuid) to authenticated;


-- The organizer's list: who has looked, who has a wishlist, who flagged their name, who isn't in
-- the draw yet. A personal link only until its person opens it (after that, only they can).
-- Never who drew who.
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
             'flagged', s.flagged_at is not null,
             'wished', jsonb_array_length(s.wishes) > 0,
             'in_draw', s.receiver_id is not null,
             'token', case when s.claimed_at is null then s.token end) order by p.sort, p.created_at)
      from bunot_people p join bunot_secrets s on s.person_id = p.id
     where p.group_id = p_group), '[]'::jsonb));
end;
$$;
grant execute on function bunot_status(uuid) to authenticated;

-- The party: the reveal walks the circle. Starting it is on the record (revealed_at). Each loop
-- is a chain: the first giver describes their monito, who comes up and goes next.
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

-- Connects the exchange to the party's invite (an event the organizer owns).
create or replace function bunot_set_event(p_group uuid, p_event uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform bunot_assert_owner(p_group);
  if p_event is not null and not exists (select 1 from events where id = p_event and owner_id = auth.uid()) then
    raise exception 'BUNOT_NOT_YOURS';
  end if;
  update bunot_groups set event_id = p_event, updated_at = now() where id = p_group;
end;
$$;
grant execute on function bunot_set_event(uuid, uuid) to authenticated;

-- ── The invite and the people in the exchange (no account) ───────────────

-- What the party's invite shows about its exchange (by the invite's slug): the kind, budget,
-- themes and dates. No names.
create or replace function bunot_for_invite(p_slug text) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select bunot_group_json(g)
    from bunot_groups g join wedding_sites w on w.event_id = g.event_id
   where w.slug = p_slug
   order by g.created_at desc limit 1;
$$;
grant execute on function bunot_for_invite(text) to anon, authenticated;

-- The group link (and its names); with a personal link (p_token), just that person.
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
  if not g.open_link or g.join_mode = 'rsvp' then
    return bunot_group_json(g) || jsonb_build_object('people', '[]'::jsonb, 'closed', true);
  end if;
  return bunot_group_json(g) || jsonb_build_object('people', coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'taken', s.claimed_at is not null) order by lower(p.name))
      from bunot_people p join bunot_secrets s on s.person_id = p.id
     where p.group_id = g.id), '[]'::jsonb));
end;
$$;
grant execute on function bunot_open(text, text) to anon, authenticated;

-- One person's page. The first time, the PIN they type becomes theirs; after that it has to
-- match (5 wrong tries locks it for 15 minutes). Returns their pick (once drawn) and its
-- wishlist, and their own wishlist. p_wishes (optional) saves their wishlist first.
-- Errors are returned, not raised, so the wrong-try counter isn't rolled back.
create or replace function bunot_me(p_code text, p_person uuid, p_token text, p_pin text, p_wishes jsonb default null) returns jsonb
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
grant execute on function bunot_me(text, uuid, text, text, jsonb) to anon, authenticated;

-- "That wasn't me": someone found their name already opened. The organizer sees the flag and
-- resets them with a new pick.
create or replace function bunot_flag(p_code text, p_person uuid, p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare pid uuid;
begin
  if p_token is not null and char_length(p_token) >= 20 then
    select person_id into pid from bunot_secrets where token = p_token;
  else
    select p.id into pid from bunot_people p join bunot_groups g on g.id = p.group_id
     where p.id = p_person and g.code = lower(trim(coalesce(p_code, '')));
  end if;
  if pid is null then return false; end if;
  update bunot_secrets set flagged_at = coalesce(flagged_at, now()) where person_id = pid and claimed_at is not null;
  return true;
end;
$$;
grant execute on function bunot_flag(text, uuid, text) to anon, authenticated;

-- ── From the RSVP form (api/wedding-rsvp.ts, service role only) ──────────

-- A guest replied on an invite with an exchange. Coming (and joining): they're in, named as on
-- their reply (a changed reply updates the same person). Not coming, or opting out: they're out.
-- Before the freeze a drawn exchange adjusts by itself; after it, the organizer decides (a late
-- joiner waits "not in the draw yet", a dropout is marked "left").
-- Returns { token, kind } for someone who's in, else null.
create or replace function bunot_rsvp(p_event uuid, p_rsvp uuid, p_name text, p_join boolean) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  g bunot_groups;
  pid uuid;
begin
  select * into g from bunot_groups where event_id = p_event order by created_at desc limit 1;
  if g.id is null or p_rsvp is null then return null; end if;
  select id into pid from bunot_people where group_id = g.id and rsvp_id = p_rsvp;
  if p_join then
    if pid is null then
      begin
        pid := bunot_insert_person(g.id, coalesce(nullif(trim(p_name), ''), 'Guest'), null, p_rsvp);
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
    return jsonb_build_object('token', (select token from bunot_secrets where person_id = pid), 'kind', g.kind);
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

-- Check: should print 3 | 3 | 0 | 1 | 1
select
  (select count(*) from information_schema.tables where table_name in ('bunot_groups', 'bunot_people', 'bunot_secrets')) as tables,
  (select count(*) from pg_class where relname in ('bunot_groups', 'bunot_people', 'bunot_secrets') and relrowsecurity) as rls_on,
  (select count(*) from pg_policies where tablename = 'bunot_secrets') as secrets_policies,
  (select count(*) from pg_proc where proname = 'bunot_create') as create_fn,
  (select count(*) from pg_proc where proname = 'bunot_rsvp') as rsvp_fn;
