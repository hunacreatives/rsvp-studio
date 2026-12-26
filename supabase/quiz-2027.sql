-- The 2027 quiz (thersvpstudio.com/2027). Safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE pushing the code.
--   quiz2027_reports: one row for each report we email. No email address: only a scrambled copy, to stop repeats.
--   quiz2027_counts:  how many people reached each page, for each day. Numbers only.
--   quiz2027_people:  everyone who put themselves on the map: a country and a character. No name, no email, no
--                     address, nothing that says who it was. "pool" keeps single adults with single adults;
--                     'none' came from a friend's link, where we never ask, so they are shown but not matched.
-- The website cannot read or write these tables. Only our server can.

create table if not exists quiz2027_reports (
  id bigint generated always as identity primary key,
  email_hash text not null,
  ip_hash text,
  was text not null,
  me text not null,
  created_at timestamptz not null default now()
);
create index if not exists quiz2027_reports_email on quiz2027_reports (email_hash, created_at);
create index if not exists quiz2027_reports_ip on quiz2027_reports (ip_hash, created_at);
create index if not exists quiz2027_reports_at on quiz2027_reports (created_at);
create table if not exists quiz2027_counts (
  day date not null,
  event text not null,
  n bigint not null default 0,
  primary key (day, event)
);
create table if not exists quiz2027_people (
  id bigint generated always as identity primary key,
  country text not null check (country ~ '^[A-Z]{2}$'),
  me text not null,
  pool text not null check (pool in ('single', 'friend', 'none')),
  created_at timestamptz not null default now()
);
create index if not exists quiz2027_people_match on quiz2027_people (me, pool, id desc);
alter table quiz2027_people enable row level security;
alter table quiz2027_reports enable row level security;
alter table quiz2027_counts enable row level security;
revoke all on quiz2027_reports, quiz2027_counts, quiz2027_people from anon, authenticated;

-- One report: 2 a day for each address, 300 an hour for each network (a mobile company puts many phones behind one), 20,000 a day in all.
create or replace function quiz2027_claim(p_email text, p_ip text, p_was text, p_me text) returns json
language plpgsql security definer set search_path = public as $$
declare new_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext('quiz2027:' || p_email));
  if (select count(*) from quiz2027_reports where email_hash = p_email and created_at > now() - interval '24 hours') >= 2 then
    return json_build_object('stop', 'email');
  end if;
  if p_ip is not null and (select count(*) from quiz2027_reports where ip_hash = p_ip and created_at > now() - interval '1 hour') >= 300 then
    return json_build_object('stop', 'network');
  end if;
  if (select count(*) from quiz2027_reports where created_at > now() - interval '24 hours') >= 20000 then
    return json_build_object('stop', 'full');
  end if;
  insert into quiz2027_reports (email_hash, ip_hash, was, me) values (p_email, p_ip, left(p_was, 40), left(p_me, 40)) returning id into new_id;
  return json_build_object('id', new_id);
end;
$$;

create or replace function quiz2027_release(p_id bigint) returns void
language sql security definer set search_path = public as $$ delete from quiz2027_reports where id = p_id $$;

create or replace function quiz2027_count(p_event text) returns void
language sql security definer set search_path = public as $$
  insert into quiz2027_counts (day, event, n) values ((now() at time zone 'Asia/Manila')::date, left(p_event, 20), 1)
  on conflict (day, event) do update set n = quiz2027_counts.n + 1
$$;

-- Puts one person on the map. Gives back: their number, a real person with the character they match (or nothing
-- when there is none yet), and up to 40 others, no more than 2 from one country. p_pool null = under 18: they see
-- the map, but are never stored, never matched and never offered to anyone.
create or replace function quiz2027_join(p_country text, p_me text, p_good text, p_pool text) returns json
language plpgsql security definer set search_path = public as $$
declare my_id bigint; their_country text; crowd json;
begin
  if p_pool in ('single', 'friend') then
    select country into their_country from (
      select id, country from quiz2027_people where me = p_good and pool = p_pool order by id desc limit 200
    ) q order by (country = p_country), random() limit 1;
  end if;
  if p_pool in ('single', 'friend', 'none') then
    insert into quiz2027_people (country, me, pool) values (p_country, left(p_me, 40), p_pool) returning id into my_id;
  end if;
  select coalesce(json_agg(json_build_object('n', me, 'c', country)), '[]') into crowd from (
    select me, country from (
      select me, country, id, row_number() over (partition by country order by id desc) as nth
      from (select me, country, id from quiz2027_people order by id desc limit 3000) recent
      where my_id is null or id <> my_id
    ) x where nth <= 2 order by nth, random() limit 40
  ) y;
  return json_build_object('number', (select count(*) from quiz2027_people), 'match', their_country, 'people', crowd);
end;
$$;

revoke all on function quiz2027_join(text, text, text, text) from public, anon, authenticated;
grant execute on function quiz2027_join(text, text, text, text) to service_role;
revoke all on function quiz2027_claim(text, text, text, text), quiz2027_release(bigint), quiz2027_count(text) from public, anon, authenticated;
grant execute on function quiz2027_claim(text, text, text, text), quiz2027_release(bigint), quiz2027_count(text) to service_role;

-- Check: expect 3 tables, 4 functions, and both false.
select
  (select count(*) from information_schema.tables where table_schema = 'public' and table_name like 'quiz2027\_%') as tables,
  (select count(*) from pg_proc where proname like 'quiz2027\_%') as functions,
  has_function_privilege('anon', 'quiz2027_claim(text, text, text, text)', 'execute') as can_visitors_send,
  has_function_privilege('anon', 'quiz2027_join(text, text, text, text)', 'execute') as can_visitors_join;
