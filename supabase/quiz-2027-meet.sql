-- The 2027 quiz: "Meet your match on January 1". ADDITIVE, safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE pushing the code.
--
--   quiz2027_meet_people:  who joined: email, Instagram or TikTok handle, age group, and for a date who they
--                          are and who they hope to meet. This is private. The website cannot read any of it:
--                          only our server can, and it shows a handle only when both people said yes.
--   quiz2027_meet_groups / _seats: who meets whom in each round, and each person's yes or no.
--   quiz2027_meet_mail:    the emails still to send. Each person gets each email once.
--   quiz2027_meet_checks:  how many letters and photos were checked, so nobody can run up the bill.
--   Storage "quiz-2027":   the photos, private. Our server hands one over only when both people said yes and both added one.
--   quiz2027_meet_blocked: scrambled handles and emails that were reported, removed, or left after a match, so
--                          they cannot be added again.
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
  check (kind = 'friend' or (iam is not null and want is not null))
);
-- The birth year (a match is never more than 10 years apart), the letter their match reads first, and the photo that is shown
-- only after both said yes. letter_ok: null = not checked yet, so nobody sees it. photo: the name of a file that passed the check.
alter table quiz2027_meet_people add column if not exists born smallint check (born between 1920 and 2007);
alter table quiz2027_meet_people add column if not exists letter text check (length(letter) <= 400);
alter table quiz2027_meet_people add column if not exists letter_ok boolean;
alter table quiz2027_meet_people add column if not exists photo text;
-- What they do, what they look for and what they can talk about for hours, as numbers. Null: joined before we asked.
alter table quiz2027_meet_people add column if not exists bio jsonb check (jsonb_typeof(bio) = 'object');
create table if not exists quiz2027_meet_checks (key text not null, created_at timestamptz not null default now());
create index if not exists quiz2027_meet_checks_key on quiz2027_meet_checks (key, created_at);
alter table quiz2027_meet_checks enable row level security;
revoke all on quiz2027_meet_checks from anon, authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('quiz-2027', 'quiz-2027', false, 3145728, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
-- The same handle may be typed by two people: we never tell anyone that a handle is already in. Only one of them is matched.
alter table quiz2027_meet_people drop constraint if exists quiz2027_meet_people_net_handle_key;
create index if not exists quiz2027_meet_people_handle on quiz2027_meet_people (net, handle);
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
  what text not null check (what in ('match', 'none', 'both', 'third', 'wait', 'nudge')),
  not_before timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at timestamptz,
  tries smallint not null default 0,
  primary key (person_id, round, what)
);
alter table quiz2027_meet_mail drop constraint if exists quiz2027_meet_mail_what_check;
alter table quiz2027_meet_mail add constraint quiz2027_meet_mail_what_check check (what in ('match', 'none', 'both', 'third', 'wait', 'nudge'));
create index if not exists quiz2027_meet_mail_due on quiz2027_meet_mail (not_before) where sent_at is null;
create table if not exists quiz2027_meet_blocked (key text primary key, ip_hash text, created_at timestamptz not null default now());

alter table quiz2027_meet_people enable row level security;
alter table quiz2027_meet_rounds enable row level security;
alter table quiz2027_meet_groups enable row level security;
alter table quiz2027_meet_seats enable row level security;
alter table quiz2027_meet_mail enable row level security;
alter table quiz2027_meet_blocked enable row level security;
revoke all on quiz2027_meet_people, quiz2027_meet_rounds, quiz2027_meet_groups, quiz2027_meet_seats, quiz2027_meet_mail, quiz2027_meet_blocked from anon, authenticated;

-- Older versions of these take or give back something else.
drop function if exists quiz2027_meet_answer(uuid, bigint, boolean);
drop function if exists quiz2027_meet_due(int);
drop function if exists quiz2027_meet_report(uuid, bigint, int);
drop function if exists quiz2027_meet_takedown(text, text, text, text);

-- One person joins. Nobody is in until they confirm from their email. p->>'mail_key' is their scrambled email address.
--   {"id": …}               a new place, waiting for the email to be confirmed
--   {"id": …, "known": true} this email already has a confirmed place: nothing is changed, they get their link again
--   {"stop": "blocked" | "network" | "email"}   (nothing here says that a handle is already in)
create or replace function quiz2027_meet_join(p jsonb, p_key text, p_ip text) returns json
language plpgsql security definer set search_path = public as $$
declare old quiz2027_meet_people; new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('quiz2027_meet_join'));
  if exists (select 1 from quiz2027_meet_blocked where key in (p_key, p->>'mail_key')) then return json_build_object('stop', 'blocked'); end if;
  if p_ip is not null and (select count(*) from quiz2027_meet_people where ip_hash = p_ip and created_at > now() - interval '1 hour') >= 300 then
    return json_build_object('stop', 'network');
  end if;
  select * into old from quiz2027_meet_people where email = p->>'email';
  if old.confirmed_at is not null then
    return json_build_object('id', old.id, 'known', true);
  end if;
  -- the same address again within a minute: it already has our email
  if old.id is not null and old.created_at > now() - interval '1 minute' then return json_build_object('stop', 'email'); end if;
  -- an unconfirmed place holds nothing
  delete from quiz2027_meet_people where confirmed_at is null and email = p->>'email';
  insert into quiz2027_meet_people (email, net, handle, kind, backup, band, born, iam, want, hope, country, me, t, letter, letter_ok, bio, ip_hash)
  values (p->>'email', p->>'net', p->>'handle', p->>'kind', coalesce((p->>'backup')::boolean, false), (p->>'band')::smallint, (p->>'born')::smallint, p->>'iam', p->>'want',
    (p->>'hope')::smallint, p->>'country', left(p->>'me', 40), (select array_agg(x::real order by i) from jsonb_array_elements_text(p->'t') with ordinality e(x, i)), p->>'letter', (p->>'letter_ok')::boolean, nullif(p->'bio', 'null'::jsonb), p_ip)
  returning id into new_id;
  return json_build_object('id', new_id);
end;
$$;

-- Everything one person may see. Reading changes nothing. Their own handle and letter are theirs to read and change.
-- Another person's letter is in here once it is checked. Their handle, and whether there is a photo, only when both said yes and
-- nobody reported them. t (both): the server turns it into "why you two" and never sends the numbers on.
create or replace function quiz2027_meet_see(p_id uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare me quiz2027_meet_people; g quiz2027_meet_groups; mine text;
begin
  select * into me from quiz2027_meet_people where id = p_id;
  if me.id is null then return null; end if;
  select x.* into g from quiz2027_meet_groups x join quiz2027_meet_seats s on s.group_id = x.id where s.person_id = p_id order by x.round desc limit 1;
  select answer into mine from quiz2027_meet_seats where group_id = g.id and person_id = p_id;
  return json_build_object('me', me.me, 'kind', me.kind, 'reported', me.reported_at is not null, 'first', false,
    'confirmed', floor(extract(epoch from me.confirmed_at) * 1000),
    'hope', me.hope, 't', me.t, 'bio', me.bio, 'own', json_build_object('net', me.net, 'handle', me.handle, 'letter', me.letter, 'letterOk', me.letter_ok, 'photo', me.photo is not null),
    'group', case when g.id is null then null else json_build_object('id', g.id, 'round', g.round, 'kind', g.kind, 'answer', mine, 'people', coalesce((
      select json_agg(json_build_object('ref', left(md5(o.id::text || g.id), 12), 'n', o.me, 'band', o.band, 'age', 2026 - o.born, 'country', o.country, 'hope', o.hope, 't', o.t, 'bio', o.bio, 'letter', case when o.letter_ok then o.letter end,
        'photo', mine = 'yes' and s.answer = 'yes' and o.photo is not null,
        'net', case when mine = 'yes' and s.answer = 'yes' then o.net end,
        'handle', case when mine = 'yes' and s.answer = 'yes' then o.handle end) order by o.id)
      from quiz2027_meet_seats s join quiz2027_meet_people o on o.id = s.person_id
      where s.group_id = g.id and s.person_id <> p_id and o.reported_at is null), '[]'::json)) end);
end;
$$;

-- The same, and it confirms their place: only after they tapped "Yes, this is me".
create or replace function quiz2027_meet_view(p_id uuid) returns json
language plpgsql security definer set search_path = public as $$
declare first_time boolean;
begin
  update quiz2027_meet_people set confirmed_at = now() where id = p_id and confirmed_at is null;
  first_time := found;
  return (quiz2027_meet_see(p_id)::jsonb || jsonb_build_object('first', first_time))::json;
end;
$$;

-- What the matchmaker needs for one round: everyone confirmed who has nobody yet, and who already met whom.
-- In the second round that is people without a match, people who said yes and got no yes back, and people whose match left.
-- Somebody who wanted a date, got a friend instead and said no is still looked for: only for a date this time.
-- When two places have the same handle, one of them is matched and the other ('twice') is told "not this time".
create or replace function quiz2027_meet_pool() returns json
language sql stable security definer set search_path = public as $$
  with everyone as (
    select p.*, exists (select 1 from quiz2027_meet_seats s where s.person_id = p.id) as had,
      row_number() over (partition by p.net, p.handle order by exists (select 1 from quiz2027_meet_seats s where s.person_id = p.id) desc, p.confirmed_at desc, p.id) as nth
    from quiz2027_meet_people p where p.confirmed_at is not null and p.reported_at is null
  ), pool as (
    select p.id, p.kind, p.backup and not exists (select 1 from quiz2027_meet_seats s where s.person_id = p.id and s.answer = 'no') as backup, p.band, p.born, p.iam, p.want, p.hope, p.country, p.t, p.bio from everyone p
    where p.nth = 1
      and not exists (
        select 1 from quiz2027_meet_seats s
        left join lateral (select count(*) as here, count(*) filter (where o.answer = 'yes') as yes from quiz2027_meet_seats o join quiz2027_meet_people q on q.id = o.person_id
          where o.group_id = s.group_id and o.person_id <> p.id and q.reported_at is null) x on true
        join quiz2027_meet_groups g on g.id = s.group_id
        where s.person_id = p.id and ((s.answer = 'no' and not (p.kind = 'date' and g.kind = 'friend')) or (s.answer = 'yes' and x.yes > 0) or (s.answer is null and x.here > 0)))
  )
  select json_build_object(
    'people', coalesce((select json_agg(json_build_object('id', id, 'kind', kind, 'backup', backup, 'band', band, 'born', born, 'iam', iam, 'want', want, 'hope', hope, 'country', country, 't', t, 'bio', bio) order by id) from pool), '[]'::json),
    'twice', coalesce((select json_agg(id) from everyone where nth > 1 and not had), '[]'::json),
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
  -- the last sign-ups are closed: whoever never confirmed is deleted
  if p_round >= 2 then delete from quiz2027_meet_people where confirmed_at is null; end if;
  insert into quiz2027_meet_mail (person_id, round, what, not_before) select p.id, p_round, 'none', p_open from jsonb_array_elements_text(p_left) x join quiz2027_meet_people p on p.id = x::uuid on conflict do nothing;
  return true;
end;
$$;

-- One yes or no, only while that round is open (p_round). It cannot be changed afterwards. A second yes in the group queues the
-- good news for everyone who said yes. In a group of three, the third yes also tells the two who already know each other.
create or replace function quiz2027_meet_answer(p_id uuid, p_group bigint, p_yes boolean, p_round int) returns boolean
language plpgsql security definer set search_path = public as $$
declare r smallint;
begin
  select round into r from quiz2027_meet_groups where id = p_group for update;
  if r is distinct from p_round then return false; end if;
  update quiz2027_meet_seats set answer = case when p_yes then 'yes' else 'no' end where group_id = p_group and person_id = p_id and answer is null;
  if not found then return false; end if;
  if p_yes and (select count(*) from quiz2027_meet_seats s join quiz2027_meet_people p on p.id = s.person_id where s.group_id = p_group and s.answer = 'yes' and p.reported_at is null) >= 2 then
    insert into quiz2027_meet_mail (person_id, round, what)
      select s.person_id, r, case when m.person_id is null then 'both' else 'third' end from quiz2027_meet_seats s join quiz2027_meet_people p on p.id = s.person_id
      left join quiz2027_meet_mail m on m.person_id = s.person_id and m.round = r and m.what = 'both'
      where s.group_id = p_group and s.answer = 'yes' and p.reported_at is null
    on conflict do nothing;
  end if;
  return true;
end;
$$;

-- Emails that are due, for one run of the timed job, or only one group's right after a yes (p_group). Two runs never take the
-- same one; a failed one is tried again every 3 minutes, for about 3 hours.
create or replace function quiz2027_meet_due(p_limit int, p_group bigint default null) returns table (person_id uuid, round smallint, what text, email text, me text, kind text, others json)
language plpgsql security definer set search_path = public as $$
begin
  -- a reminder that is not needed any more: they confirmed, or they answered
  if p_group is null then
    delete from quiz2027_meet_mail q using quiz2027_meet_people p where p.id = q.person_id and q.sent_at is null and q.what = 'wait' and p.confirmed_at is not null;
    delete from quiz2027_meet_mail q using quiz2027_meet_seats s, quiz2027_meet_groups g where q.sent_at is null and q.what = 'nudge' and s.person_id = q.person_id and g.id = s.group_id and g.round = q.round and s.answer is not null;
  end if;
  return query
  with take as (
    select q.person_id, q.round, q.what from quiz2027_meet_mail q join quiz2027_meet_people p on p.id = q.person_id
    where q.sent_at is null and q.not_before <= now() and q.tries < 60 and (q.claimed_at is null or q.claimed_at < now() - interval '3 minutes') and p.reported_at is null
      and (p_group is null or (q.what in ('both', 'third') and exists (select 1 from quiz2027_meet_seats s where s.group_id = p_group and s.person_id = q.person_id)))
    order by q.not_before, q.person_id limit p_limit for update of q skip locked
  ), done as (
    update quiz2027_meet_mail m set claimed_at = now(), tries = m.tries + 1 from take
    where m.person_id = take.person_id and m.round = take.round and m.what = take.what returning m.person_id, m.round, m.what
  )
  select d.person_id, d.round, d.what, p.email, p.me, coalesce(g.kind, p.kind),
    coalesce((select json_agg(o.me order by o.id) from quiz2027_meet_seats s2 join quiz2027_meet_people o on o.id = s2.person_id where s2.group_id = g.id and o.id <> p.id and o.reported_at is null and (d.what not in ('both', 'third') or s2.answer = 'yes')), '[]'::json)
  from done d join quiz2027_meet_people p on p.id = d.person_id
  left join lateral (select x.id, x.kind from quiz2027_meet_groups x join quiz2027_meet_seats s on s.group_id = x.id where s.person_id = p.id and x.round = d.round limit 1) g on true;
end;
$$;

-- Two reminders, each person at most one of each in a round. wait: "you have not confirmed yet". nudge: "your letter is waiting for an answer".
create or replace function quiz2027_meet_remind(p_round int, p_what text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_what = 'wait' then
    insert into quiz2027_meet_mail (person_id, round, what) select id, p_round, 'wait' from quiz2027_meet_people where confirmed_at is null and created_at < now() - interval '6 hours' on conflict do nothing;
  else
    insert into quiz2027_meet_mail (person_id, round, what)
      select s.person_id, p_round, 'nudge' from quiz2027_meet_seats s join quiz2027_meet_groups g on g.id = s.group_id
      where g.round = p_round and s.answer is null
        and exists (select 1 from quiz2027_meet_seats o join quiz2027_meet_people q on q.id = o.person_id where o.group_id = s.group_id and o.person_id <> s.person_id and q.reported_at is null)
      on conflict do nothing;
  end if;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- May this be checked now? p_key: a network, a person, or everybody. Counts it when the answer is yes.
create or replace function quiz2027_meet_may(p_key text, p_max int, p_hours int) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('quiz2027_meet_may:' || p_key));
  if (select count(*) from quiz2027_meet_checks where key = p_key and created_at > now() - make_interval(hours => p_hours)) >= p_max then return false; end if;
  insert into quiz2027_meet_checks (key) values (p_key);
  return true;
end;
$$;

-- Changes one's own handle, letter or photo; what is not in p stays. Our server allows it only while they have no match to answer.
-- {"stop": "blocked"}, or {"old": the photo that is not used any more}. A letter that was not checked comes in with letter_ok null.
create or replace function quiz2027_meet_edit(p_id uuid, p jsonb, p_key text) returns json
language plpgsql security definer set search_path = public as $$
declare was quiz2027_meet_people;
begin
  select * into was from quiz2027_meet_people where id = p_id for update;
  if was.id is null then return json_build_object('stop', 'gone'); end if;
  if p ? 'handle' and exists (select 1 from quiz2027_meet_blocked where key = p_key) then return json_build_object('stop', 'blocked'); end if;
  update quiz2027_meet_people set
    net = case when p ? 'handle' then p->>'net' else net end, handle = case when p ? 'handle' then p->>'handle' else handle end,
    letter = case when p ? 'letter' then p->>'letter' else letter end, letter_ok = case when p ? 'letter' then (p->>'letter_ok')::boolean else letter_ok end,
    photo = case when p ? 'photo' then p->>'photo' else photo end
  where id = p_id;
  return json_build_object('old', case when p ? 'photo' and was.photo is distinct from p->>'photo' then was.photo end);
end;
$$;

-- Letters that could not be checked when they came in, and the answer when it is there. Nothing happens if the letter changed meanwhile.
create or replace function quiz2027_meet_unread(p_limit int) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'letter', letter)), '[]') from (select id, letter from quiz2027_meet_people where confirmed_at is not null and reported_at is null and letter is not null and letter_ok is null order by confirmed_at limit p_limit) q
$$;
create or replace function quiz2027_meet_read(p_id uuid, p_letter text, p_ok boolean) returns void
language sql security definer set search_path = public as $$ update quiz2027_meet_people set letter_ok = p_ok where id = p_id and letter = p_letter and letter_ok is null $$;

-- The file name of one photo: only when both said yes, both added a photo, and nobody was reported.
create or replace function quiz2027_meet_photo(p_id uuid, p_group bigint, p_ref text) returns text
language sql stable security definer set search_path = public as $$
  select o.photo from quiz2027_meet_seats m join quiz2027_meet_people me on me.id = m.person_id
    join quiz2027_meet_seats s on s.group_id = m.group_id and s.person_id <> m.person_id join quiz2027_meet_people o on o.id = s.person_id
  where m.person_id = p_id and m.group_id = p_group and m.answer = 'yes' and s.answer = 'yes' and me.photo is not null and me.reported_at is null and o.reported_at is null
    and left(md5(o.id::text || p_group), 12) = p_ref
$$;

create or replace function quiz2027_meet_sent(p jsonb) returns void
language sql security definer set search_path = public as $$
  update quiz2027_meet_mail m set sent_at = now() from jsonb_to_recordset(p) as x(person_id uuid, round smallint, what text)
  where m.person_id = x.person_id and m.round = x.round and m.what = x.what
$$;

-- A report takes one person out at once: no handle, no more matches, no more emails. Only after both said yes, and only the person
-- they name (p_ref, from quiz2027_meet_see). Needs nobody to check it. Gives back what our server blocks.
create or replace function quiz2027_meet_report(p_id uuid, p_group bigint, p_ref text) returns json
language plpgsql security definer set search_path = public as $$
declare t quiz2027_meet_people;
begin
  select o.* into t from quiz2027_meet_seats s join quiz2027_meet_people o on o.id = s.person_id
  where s.group_id = p_group and s.person_id <> p_id and s.answer = 'yes' and o.reported_at is null and left(md5(o.id::text || p_group), 12) = p_ref
    and exists (select 1 from quiz2027_meet_seats mine where mine.group_id = p_group and mine.person_id = p_id and mine.answer = 'yes');
  if t.id is null then
    -- before both said yes there is only a letter to report: nobody sees it again, and it counts as a no. The writer stays in and can write a new one
    select o.* into t from quiz2027_meet_seats s join quiz2027_meet_people o on o.id = s.person_id
    where s.group_id = p_group and s.person_id <> p_id and o.reported_at is null and o.letter is not null and left(md5(o.id::text || p_group), 12) = p_ref
      and exists (select 1 from quiz2027_meet_seats mine where mine.group_id = p_group and mine.person_id = p_id and mine.answer is null);
    if t.id is null then return null; end if;
    update quiz2027_meet_people set letter_ok = false where id = t.id;
    update quiz2027_meet_seats set answer = 'no' where group_id = p_group and person_id = p_id;
    return json_build_object('letter', true);
  end if;
  update quiz2027_meet_people set reported_at = now() where net = t.net and handle = t.handle and reported_at is null;
  return json_build_object('net', t.net, 'handle', t.handle, 'email', t.email);
end;
$$;

-- One person leaves, and everything about them goes. met: they already had a match, so our server keeps their scrambled email
-- and nobody meets them again under another handle.
create or replace function quiz2027_meet_leave(p_id uuid) returns json
language plpgsql security definer set search_path = public as $$
declare mail text; pic text; had boolean;
begin
  had := exists (select 1 from quiz2027_meet_seats where person_id = p_id);
  delete from quiz2027_meet_people where id = p_id returning email, photo into mail, pic;
  return json_build_object('email', mail, 'met', had, 'photo', pic);
end;
$$;

-- "This is my handle, remove it", from anyone, without an account. Gone at once and it cannot be added again. 10 a day for each
-- network (null: too many today). Gives back the emails of the places that are gone, so our server can tell them.
create or replace function quiz2027_meet_takedown(p_net text, p_handle text, p_key text, p_ip text) returns json
language plpgsql security definer set search_path = public as $$
declare mails json; pics json;
begin
  if p_ip is not null and (select count(*) from quiz2027_meet_blocked where ip_hash = p_ip and created_at > now() - interval '24 hours') >= 10 then return null; end if;
  insert into quiz2027_meet_blocked (key, ip_hash) values (p_key, p_ip) on conflict do nothing;
  with gone as (delete from quiz2027_meet_people where net = p_net and handle = p_handle returning email, confirmed_at, photo)
  select coalesce(json_agg(email) filter (where confirmed_at is not null), '[]'::json), coalesce(json_agg(photo) filter (where photo is not null), '[]'::json) into mails, pics from gone;
  return json_build_object('emails', mails, 'photos', pics);
end;
$$;

-- January 31. Supabase refuses a delete or update without a where, so each one has it. The scrambled addresses of the email
-- reports go too; their number stays.
create or replace function quiz2027_meet_wipe() returns void
language sql security definer set search_path = public as $$
  delete from quiz2027_meet_people where true; delete from quiz2027_meet_groups where true; delete from quiz2027_meet_blocked where true; delete from quiz2027_meet_rounds where true; delete from quiz2027_meet_checks where true;
  update quiz2027_reports set email_hash = '', ip_hash = null where email_hash <> '';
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
    'letters', (select count(*) from p where letter_ok), 'photos', (select count(*) from p where photo is not null),
    'meets', (select count(*) from quiz2027_meet_groups), 'both_yes', (select count(*) from yes where n >= 2),
    'left_over', coalesce((select left_over from quiz2027_meet_rounds order by round desc limit 1), 0),
    'reported', (select count(*) from quiz2027_meet_people where reported_at is not null),
    'unsent', (select count(*) from quiz2027_meet_mail where sent_at is null and not_before <= now() and tries < 60),
    'failed', (select count(*) from quiz2027_meet_mail where sent_at is null and tries >= 60)));
end;
$$;

revoke all on function quiz2027_meet_join(jsonb, text, text), quiz2027_meet_see(uuid), quiz2027_meet_view(uuid), quiz2027_meet_pool(), quiz2027_meet_save(int, jsonb, jsonb, timestamptz), quiz2027_meet_answer(uuid, bigint, boolean, int), quiz2027_meet_due(int, bigint), quiz2027_meet_sent(jsonb), quiz2027_meet_report(uuid, bigint, text), quiz2027_meet_leave(uuid), quiz2027_meet_takedown(text, text, text, text), quiz2027_meet_remind(int, text), quiz2027_meet_may(text, int, int), quiz2027_meet_edit(uuid, jsonb, text), quiz2027_meet_unread(int), quiz2027_meet_read(uuid, text, boolean), quiz2027_meet_photo(uuid, bigint, text), quiz2027_meet_wipe(), studio_quiz2027_meet() from public, anon, authenticated;
grant execute on function quiz2027_meet_join(jsonb, text, text), quiz2027_meet_see(uuid), quiz2027_meet_view(uuid), quiz2027_meet_pool(), quiz2027_meet_save(int, jsonb, jsonb, timestamptz), quiz2027_meet_answer(uuid, bigint, boolean, int), quiz2027_meet_due(int, bigint), quiz2027_meet_sent(jsonb), quiz2027_meet_report(uuid, bigint, text), quiz2027_meet_leave(uuid), quiz2027_meet_takedown(text, text, text, text), quiz2027_meet_remind(int, text), quiz2027_meet_may(text, int, int), quiz2027_meet_edit(uuid, jsonb, text), quiz2027_meet_unread(int), quiz2027_meet_read(uuid, text, boolean), quiz2027_meet_photo(uuid, bigint, text), quiz2027_meet_wipe() to service_role;
grant execute on function studio_quiz2027_meet() to authenticated;

-- Check: expect 7 tables, 18 functions, true, and false three times.
select (select count(*) from information_schema.tables where table_schema = 'public' and table_name like 'quiz2027\_meet\_%') as tables,
  (select count(*) from pg_proc where proname like 'quiz2027\_meet\_%') as functions,
  exists (select 1 from storage.buckets where id = 'quiz-2027' and not public) as photos_are_private,
  has_table_privilege('anon', 'quiz2027_meet_people', 'select') as visitors_can_read,
  has_function_privilege('anon', 'quiz2027_meet_view(uuid)', 'execute') as visitors_can_view,
  has_function_privilege('anon', 'studio_quiz2027_meet()', 'execute') as visitors_can_count;
