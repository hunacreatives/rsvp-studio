-- The 2027 quiz: "tell me when it opens". ADDITIVE, safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE pushing the code.
--   quiz2027_notify: email addresses of people who asked to hear when the quiz opens on December 28. Each gets one
--                    email (8 AM Manila time, sent by the timed job) and is deleted right after it goes out.
-- The website cannot read or write this table. Only our server can.

create table if not exists quiz2027_notify (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(email) <= 300),
  mail_key text not null unique,
  ip_hash text,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists quiz2027_notify_ip on quiz2027_notify (ip_hash, created_at);
alter table quiz2027_notify enable row level security;
revoke all on quiz2027_notify from anon, authenticated;

-- "new", "known", or why not. 60 an hour for each network (many phones share one), 20,000 in all.
create or replace function quiz2027_notify_add(p_email text, p_key text, p_ip text) returns text
language plpgsql security definer set search_path = public as $$
declare added uuid;
begin
  if exists (select 1 from quiz2027_notify where mail_key = p_key) then return 'known'; end if;
  if p_ip is not null and (select count(*) from quiz2027_notify where ip_hash = p_ip and created_at > now() - interval '1 hour') >= 60 then return 'network'; end if;
  if (select count(*) from quiz2027_notify) >= 20000 then return 'full'; end if;
  insert into quiz2027_notify (email, mail_key, ip_hash) values (p_email, p_key, p_ip) on conflict (mail_key) do nothing returning id into added;
  return case when added is null then 'known' else 'new' end;
end;
$$;

-- Takes the next ones to email. One that was taken but not finished is offered again after 3 minutes.
create or replace function quiz2027_notify_due(p_limit int) returns json
language sql security definer set search_path = public as $$
  with due as (
    select id from quiz2027_notify where claimed_at is null or claimed_at < now() - interval '3 minutes'
    order by created_at limit p_limit for update skip locked
  ), taken as (update quiz2027_notify n set claimed_at = now() from due where n.id = due.id returning n.id, n.email)
  select coalesce(json_agg(json_build_object('id', id, 'email', email)), '[]') from taken
$$;

-- They have their email: the address goes.
create or replace function quiz2027_notify_sent(p_ids jsonb) returns void
language sql security definer set search_path = public as $$
  delete from quiz2027_notify where id in (select value::uuid from jsonb_array_elements_text(p_ids))
$$;

create or replace function quiz2027_notify_wipe() returns void
language sql security definer set search_path = public as $$ delete from quiz2027_notify where true $$;

revoke all on function quiz2027_notify_add(text, text, text), quiz2027_notify_due(int), quiz2027_notify_sent(jsonb), quiz2027_notify_wipe() from public, anon, authenticated;
grant execute on function quiz2027_notify_add(text, text, text), quiz2027_notify_due(int), quiz2027_notify_sent(jsonb), quiz2027_notify_wipe() to service_role;

-- Check: expect 1 table, 4 functions, and false twice.
select (select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'quiz2027_notify') as tables,
  (select count(*) from pg_proc where proname like 'quiz2027\_notify\_%') as functions,
  has_table_privilege('anon', 'quiz2027_notify', 'select') as visitors_can_read,
  has_function_privilege('anon', 'quiz2027_notify_add(text, text, text)', 'execute') as visitors_can_add;
