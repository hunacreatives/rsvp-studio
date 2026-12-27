-- The 2027 map: everybody is shown, whatever their country, and somebody in the Philippines can say which province.
-- Run BEFORE pushing the code. Safe to run more than once. Nothing is deleted, and the live quiz keeps working.
-- part: a province code like "CEB". Only what they chose, never worked out from their connection.
-- key:  goes only to the phone that joined, so only that phone can add its province. Never in the list of people.

alter table quiz2027_people add column if not exists part text check (part ~ '^[A-Z]{3}$');
alter table quiz2027_people add column if not exists key uuid not null default gen_random_uuid();
create unique index if not exists quiz2027_people_key on quiz2027_people (key);

-- Everybody, in the order they joined. Above 3,000 people: the newest 3,000, so an old phone can still draw it.
create or replace function quiz2027_map(p_add boolean, p_country text default null, p_me text default null, p_said text default null) returns json
language plpgsql security definer set search_path = public as $$
declare my_id bigint; my_key uuid; crowd json;
begin
  if p_add then
    insert into quiz2027_people (country, me, pool, said) values (p_country, left(p_me, 40), 'none', p_said) returning id, key into my_id, my_key;
  end if;
  select coalesce(json_agg(json_build_object('n', me, 'c', country, 's', said, 'r', part) order by id), '[]') into crowd
    from (select id, me, country, said, part from quiz2027_people where my_id is null or id <> my_id order by id desc limit 3000) x;
  return json_build_object('number', (select count(*) from quiz2027_people), 'people', crowd, 'key', my_key);
end;
$$;

create or replace function quiz2027_part(p_key uuid, p_part text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update quiz2027_people set part = p_part where key = p_key and country = 'PH';
  return found;
end;
$$;

revoke all on function quiz2027_map(boolean, text, text, text) from public, anon, authenticated;
grant execute on function quiz2027_map(boolean, text, text, text) to service_role;
revoke all on function quiz2027_part(uuid, text) from public, anon, authenticated;
grant execute on function quiz2027_part(uuid, text) to service_role;

-- Check: the first two numbers are the same (up to 3,000), then false, false.
select
  (select count(*) from quiz2027_people) as people,
  json_array_length(quiz2027_map(false) -> 'people') as shown_on_map,
  has_function_privilege('anon', 'quiz2027_map(boolean, text, text, text)', 'execute') as can_visitors_run_map,
  has_function_privilege('anon', 'quiz2027_part(uuid, text)', 'execute') as can_visitors_run_part;
