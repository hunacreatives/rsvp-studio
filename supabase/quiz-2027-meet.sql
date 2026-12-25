-- The 2027 quiz: "Meet your match on January 1". ADDITIVE, safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE pushing the code.
--
--   quiz2027_meet_people:  who joined: email, Instagram or TikTok handle, age group, and for a date who they
--                          are and who they hope to meet. This is private. The website cannot read any of it:
--                          only our server can, and it shows a handle only when both people said yes.
--   quiz2027_meet_groups / _seats: who meets whom in each round, and each person's yes or no.
--   quiz2027_meet_mail:    the emails still to send. Each person gets each email once.
--   quiz2027_meet_blocked: scrambled handles that were reported or removed, so they cannot be added again.
-- Everything in these tables is deleted on January 31 2027 (quiz2027_meet_wipe, run by the timed job).

create table if not exists quiz2027_meet_people (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  net text not null check (net in ('instagram', 'tiktok')),
  handle text not null check (handle ~ '^[a-z0-9._]{2,30}$'),
  kind text not null check (kind in ('date', 'friend')),
  backup boolean not null default false,
  band smallint not null check (band between 0 and 3),
  iam text check (iam in ('w', 'm', 'n')),
  want text check (want in ('w', 'm', 'n', 'any')),
  hope smallint not null check (hope between 0 and 4),
  country text not null check (country ~ '^[A-Z]{2}$'),
  me text not null,
  t real[] not null check (cardinality(t) = 7),
  ip_hash text,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  reported_at timestamptz,
  unique (net, handle),
  check (kind = 'friend' or (iam is not null and want is not null))
);
create index if not exists quiz2027_meet_people_ip on quiz2027_meet_people (ip_hash, created_at);
create table if not exists quiz2027_meet_rounds (round smallint primary key, made_at timestamptz not null default now(), left_over int not null default 0);
create table if not exists quiz2027_meet_groups (id bigint generated always as identity primary key, round smallint not null, kind text not null check (kind in ('date', 'friend')));
create table if not exists quiz2027_meet_seats (
  group_id bigint not null references quiz2027_meet_groups on delete cascade,
  person_id uuid not null references quiz2027_meet_people on delete cascade,
  answer text check (answer in ('yes', 'no')),
  primary key (group_id, person_id)
);
create index if not exists quiz2027_meet_seats_person on quiz2027_meet_seats (person_id);
create table if not exists quiz2027_meet_mail (
  person_id uuid not null references quiz2027_meet_people on delete cascade,
  round smallint not null,
  what text not null check (what in ('match', 'none', 'both')),
  not_before timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at timestamptz,
  tries smallint not null default 0,
  primary key (person_id, round, what)
);
create index if not exists quiz2027_meet_mail_due on quiz2027_meet_mail (not_before) where sent_at is null;
create table if not exists quiz2027_meet_blocked (key text primary key, ip_hash text, created_at timestamptz not null default now());

alter table quiz2027_meet_people enable row level security;
alter table quiz2027_meet_rounds enable row level security;
alter table quiz2027_meet_groups enable row level security;
alter table quiz2027_meet_seats enable row level security;
alter table quiz2027_meet_mail enable row level security;
alter table quiz2027_meet_blocked enable row level security;
revoke all on quiz2027_meet_people, quiz2027_meet_rounds, quiz2027_meet_groups, quiz2027_meet_seats, quiz2027_meet_mail, quiz2027_meet_blocked from anon, authenticated;

-- One person joins. Nobody is in until they confirm from their email.
--   {"id": …}               a new place, waiting for the email to be confirmed
--   {"id": …, "known": true} this email already has a confirmed place: nothing is changed, they get their link again
--   {"stop": "handle" | "blocked" | "network" | "email"}
create or replace function quiz2027_meet_join(p jsonb, p_key text, p_ip text) returns json
language plpgsql security definer set search_path = public as $$
declare old quiz2027_meet_people; new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('quiz2027_meet_join'));
  if exists (select 1 from quiz2027_meet_blocked where key = p_key) then return json_build_object('stop', 'blocked'); end if;
  if p_ip is not null and (select count(*) from quiz2027_meet_people where ip_hash = p_ip and created_at > now() - interval '1 hour') >= 40 then
    return json_build_object('stop', 'network');
  end if;
  select * into old from quiz2027_meet_people where email = p->>'email';
  if old.confirmed_at is not null then
    if old.reported_at is not null then return json_build_object('stop', 'blocked'); end if;
    return json_build_object('id', old.id, 'known', true);
  end if;
  -- the same address a third time within an hour: it already has our email
  if old.id is not null and old.created_at > now() - interval '1 minute' then return json_build_object('stop', 'email'); end if;
  if exists (select 1 from quiz2027_meet_people where net = p->>'net' and handle = p->>'handle' and confirmed_at is not null) then
    return json_build_object('stop', 'handle');
  end if;
  -- an unconfirmed place holds nothing
  delete from quiz2027_meet_people where confirmed_at is null and (email = p->>'email' or (net = p->>'net' and handle = p->>'handle'));
  insert into quiz2027_meet_people (email, net, handle, kind, backup, band, iam, want, hope, country, me, t, ip_hash)
  values (p->>'email', p->>'net', p->>'handle', p->>'kind', coalesce((p->>'backup')::boolean, false), (p->>'band')::smallint, p->>'iam', p->>'want',
    (p->>'hope')::smallint, p->>'country', left(p->>'me', 40), (select array_agg(x::real order by i) from jsonb_array_elements_text(p->'t') with ordinality e(x, i)), p_ip)
  returning id into new_id;
  return json_build_object('id', new_id);
end;
$$;

-- Everything one person may see. Confirms their place the first time they open their link.
-- Another person's handle is only in here when both said yes and nobody reported them.
create or replace function quiz2027_meet_view(p_id uuid) returns json
language plpgsql security definer set search_path = public as $$
declare me quiz2027_meet_people; g quiz2027_meet_groups; mine text; first_time boolean := false;
begin
  update quiz2027_meet_people set confirmed_at = now() where id = p_id and confirmed_at is null;
  first_time := found;
  select * into me from quiz2027_meet_people where id = p_id;
  if me.id is null then return null; end if;
  select x.* into g from quiz2027_meet_groups x join quiz2027_meet_seats s on s.group_id = x.id where s.person_id = p_id order by x.round desc limit 1;
  select answer into mine from quiz2027_meet_seats where group_id = g.id and person_id = p_id;
  return json_build_object('me', me.me, 'kind', me.kind, 'reported', me.reported_at is not null, 'first', first_time,
    'confirmed', floor(extract(epoch from me.confirmed_at) * 1000),
    'group', case when g.id is null then null else json_build_object('id', g.id, 'round', g.round, 'kind', g.kind, 'answer', mine, 'people', coalesce((
      select json_agg(json_build_object('n', o.me, 'band', o.band, 'country', o.country, 'hope', o.hope,
        'net', case when mine = 'yes' and s.answer = 'yes' then o.net end,
        'handle', case when mine = 'yes' and s.answer = 'yes' then o.handle end) order by o.id)
      from quiz2027_meet_seats s join quiz2027_meet_people o on o.id = s.person_id
      where s.group_id = g.id and s.person_id <> p_id and o.reported_at is null), '[]'::json)) end);
end;
$$;

-- What the matchmaker needs for one round: everyone confirmed who has nobody yet, and who already met whom.
-- In the second round that is people without a match, people who said yes and got no yes back, and people whose match left.
create or replace function quiz2027_meet_pool() returns json
language sql stable security definer set search_path = public as $$
  with pool as (
    select p.* from quiz2027_meet_people p
    where p.confirmed_at is not null and p.reported_at is null
      and not exists (
        select 1 from quiz2027_meet_seats s
        left join lateral (select count(*) as here, count(*) filter (where o.answer = 'yes') as yes from quiz2027_meet_seats o join quiz2027_meet_people q on q.id = o.person_id
          where o.group_id = s.group_id and o.person_id <> p.id and q.reported_at is null) x on true
        where s.person_id = p.id and (s.answer = 'no' or (s.answer = 'yes' and x.yes > 0) or (s.answer is null and x.here > 0)))
  )
  select json_build_object(
    'people', coalesce((select json_agg(json_build_object('id', id, 'kind', kind, 'backup', backup, 'band', band, 'iam', iam, 'want', want, 'hope', hope, 'country', country, 't', t) order by id) from pool), '[]'::json),
    'met', coalesce((select json_agg(json_build_array(a.person_id, b.person_id)) from quiz2027_meet_seats a join quiz2027_meet_seats b on b.group_id = a.group_id and b.person_id > a.person_id), '[]'::json));
$$;

-- Saves one round in one go, once. p_meets: [{"kind": "date", "people": [id, id]}], p_left: [id]. Their emails wait until p_open.
create or replace function quiz2027_meet_save(p_round int, p_meets jsonb, p_left jsonb, p_open timestamptz) returns boolean
language plpgsql security definer set search_path = public as $$
declare m jsonb; gid bigint;
begin
  insert into quiz2027_meet_rounds (round, left_over) values (p_round, jsonb_array_length(p_left)) on conflict do nothing;
  if not found then return false; end if;
  for m in select * from jsonb_array_elements(p_meets) loop
    insert into quiz2027_meet_groups (round, kind) values (p_round, m->>'kind') returning id into gid;
    -- somebody who left in the meantime is simply not there
    insert into quiz2027_meet_seats (group_id, person_id) select gid, p.id from jsonb_array_elements_text(m->'people') x join quiz2027_meet_people p on p.id = x::uuid;
    insert into quiz2027_meet_mail (person_id, round, what, not_before) select s.person_id, p_round, 'match', p_open from quiz2027_meet_seats s where s.group_id = gid on conflict do nothing;
  end loop;
  insert into quiz2027_meet_mail (person_id, round, what, not_before) select p.id, p_round, 'none', p_open from jsonb_array_elements_text(p_left) x join quiz2027_meet_people p on p.id = x::uuid on conflict do nothing;
  return true;
end;
$$;

-- One yes or no. It cannot be changed afterwards. A second yes in the group queues the good news for everyone who said yes.
create or replace function quiz2027_meet_answer(p_id uuid, p_group bigint, p_yes boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare r smallint;
begin
  select round into r from quiz2027_meet_groups where id = p_group for update;
  update quiz2027_meet_seats set answer = case when p_yes then 'yes' else 'no' end where group_id = p_group and person_id = p_id and answer is null;
  if not found then return false; end if;
  if p_yes and (select count(*) from quiz2027_meet_seats s join quiz2027_meet_people p on p.id = s.person_id where s.group_id = p_group and s.answer = 'yes' and p.reported_at is null) >= 2 then
    insert into quiz2027_meet_mail (person_id, round, what)
      select s.person_id, r, 'both' from quiz2027_meet_seats s join quiz2027_meet_people p on p.id = s.person_id
      where s.group_id = p_group and s.answer = 'yes' and p.reported_at is null
    on conflict do nothing;
  end if;
  return true;
end;
$$;

-- Emails that are due, for one run of the timed job. Two runs never take the same one; a failed one is tried again after 3 minutes, 6 times at most.
create or replace function quiz2027_meet_due(p_limit int) returns table (person_id uuid, round smallint, what text, email text, me text, kind text, others json)
language plpgsql security definer set search_path = public as $$
begin
  return query
  with take as (
    select q.person_id, q.round, q.what from quiz2027_meet_mail q join quiz2027_meet_people p on p.id = q.person_id
    where q.sent_at is null and q.not_before <= now() and q.tries < 6 and (q.claimed_at is null or q.claimed_at < now() - interval '3 minutes') and p.reported_at is null
    order by q.not_before, q.person_id limit p_limit for update of q skip locked
  ), done as (
    update quiz2027_meet_mail m set claimed_at = now(), tries = m.tries + 1 from take
    where m.person_id = take.person_id and m.round = take.round and m.what = take.what returning m.person_id, m.round, m.what
  )
  select d.person_id, d.round, d.what, p.email, p.me, coalesce(g.kind, p.kind),
    coalesce((select json_agg(o.me order by o.id) from quiz2027_meet_seats s2 join quiz2027_meet_people o on o.id = s2.person_id where s2.group_id = g.id and o.id <> p.id and o.reported_at is null and (d.what <> 'both' or s2.answer = 'yes')), '[]'::json)
  from done d join quiz2027_meet_people p on p.id = d.person_id
  left join lateral (select x.id, x.kind from quiz2027_meet_groups x join quiz2027_meet_seats s on s.group_id = x.id where s.person_id = p.id and x.round = d.round limit 1) g on true;
end;
$$;

create or replace function quiz2027_meet_sent(p jsonb) returns void
language sql security definer set search_path = public as $$
  update quiz2027_meet_mail m set sent_at = now() from jsonb_to_recordset(p) as x(person_id uuid, round smallint, what text)
  where m.person_id = x.person_id and m.round = x.round and m.what = x.what
$$;

-- A report hides the other people in that group at once: no handle, no more matches, no more emails. Needs nobody to check it.
create or replace function quiz2027_meet_report(p_id uuid, p_group bigint, p_who int) returns json
language sql security definer set search_path = public as $$
  update quiz2027_meet_people set reported_at = now() where id = (
    select o.id from quiz2027_meet_seats s join quiz2027_meet_people o on o.id = s.person_id
    where s.group_id = p_group and s.person_id <> p_id and o.reported_at is null
      and exists (select 1 from quiz2027_meet_seats me where me.group_id = p_group and me.person_id = p_id)
    order by o.id offset greatest(p_who, 0) limit 1)
  returning json_build_object('net', net, 'handle', handle)
$$;

-- "This is my handle, remove it", from anyone, without an account. Gone at once and it cannot be added again. 10 a day for each network.
create or replace function quiz2027_meet_takedown(p_net text, p_handle text, p_key text, p_ip text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_ip is not null and (select count(*) from quiz2027_meet_blocked where ip_hash = p_ip and created_at > now() - interval '24 hours') >= 10 then return false; end if;
  insert into quiz2027_meet_blocked (key, ip_hash) values (p_key, p_ip) on conflict do nothing;
  delete from quiz2027_meet_people where net = p_net and handle = p_handle;
  return true;
end;
$$;

create or replace function quiz2027_meet_wipe() returns void
language sql security definer set search_path = public as $$
  delete from quiz2027_meet_people; delete from quiz2027_meet_groups; delete from quiz2027_meet_blocked; delete from quiz2027_meet_rounds;
$$;

-- Studio → Projects → 2027 quiz: numbers only. No names, emails or handles.
create or replace function studio_quiz2027_meet() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(is_staff(), false) then raise exception 'NOT_ALLOWED'; end if;
  return (with p as (select * from quiz2027_meet_people where confirmed_at is not null and reported_at is null),
    yes as (select s.group_id, count(*) filter (where s.answer = 'yes') as n, count(s.answer) as said, count(*) as seats from quiz2027_meet_seats s group by s.group_id)
  select jsonb_build_object(
    'joined', (select count(*) from p), 'waiting', (select count(*) from quiz2027_meet_people where confirmed_at is null),
    'date', (select count(*) from p where kind = 'date'), 'friend', (select count(*) from p where kind = 'friend'),
    'women', (select count(*) from p where iam = 'w' and kind = 'date'), 'men', (select count(*) from p where iam = 'm' and kind = 'date'), 'nonbinary', (select count(*) from p where iam = 'n' and kind = 'date'),
    'bands', (select jsonb_agg(coalesce(c.n, 0) order by b) from generate_series(0, 3) b left join (select band, count(*) as n from p group by band) c on c.band = b),
    'meets', (select count(*) from quiz2027_meet_groups), 'both_yes', (select count(*) from yes where n >= 2),
    'left_over', coalesce((select left_over from quiz2027_meet_rounds order by round desc limit 1), 0),
    'reported', (select count(*) from quiz2027_meet_people where reported_at is not null),
    'unsent', (select count(*) from quiz2027_meet_mail where sent_at is null and not_before <= now())));
end;
$$;

revoke all on function quiz2027_meet_join(jsonb, text, text), quiz2027_meet_view(uuid), quiz2027_meet_pool(), quiz2027_meet_save(int, jsonb, jsonb, timestamptz), quiz2027_meet_answer(uuid, bigint, boolean), quiz2027_meet_due(int), quiz2027_meet_sent(jsonb), quiz2027_meet_report(uuid, bigint, int), quiz2027_meet_takedown(text, text, text, text), quiz2027_meet_wipe(), studio_quiz2027_meet() from public, anon, authenticated;
grant execute on function quiz2027_meet_join(jsonb, text, text), quiz2027_meet_view(uuid), quiz2027_meet_pool(), quiz2027_meet_save(int, jsonb, jsonb, timestamptz), quiz2027_meet_answer(uuid, bigint, boolean), quiz2027_meet_due(int), quiz2027_meet_sent(jsonb), quiz2027_meet_report(uuid, bigint, int), quiz2027_meet_takedown(text, text, text, text), quiz2027_meet_wipe() to service_role;
grant execute on function studio_quiz2027_meet() to authenticated;

-- Check: expect 6 tables, 10 functions, and false three times.
select (select count(*) from information_schema.tables where table_schema = 'public' and table_name like 'quiz2027\_meet\_%') as tables,
  (select count(*) from pg_proc where proname like 'quiz2027\_meet\_%') as functions,
  has_table_privilege('anon', 'quiz2027_meet_people', 'select') as visitors_can_read,
  has_function_privilege('anon', 'quiz2027_meet_view(uuid)', 'execute') as visitors_can_view,
  has_function_privilege('anon', 'studio_quiz2027_meet()', 'execute') as visitors_can_count;
