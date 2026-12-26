-- The 2027 quiz: two answers for each person on the map, so a tap on somebody says something about them.
-- Safe to run more than once. Nothing is deleted, and the live quiz keeps working while this runs.
-- said holds two codes, like "5.0,8.3" (question.answer). Never a name, an email, a handle or typed words.

alter table quiz2027_people add column if not exists said text
  check (said ~ '^[0-9]{1,2}\.[0-4](,[0-9]{1,2}\.[0-4])?$');

-- p_add false: only look at the map. Gives back how many people are on it, and up to 60 of them, no more than 4 from one country.
create or replace function quiz2027_map(p_add boolean, p_country text default null, p_me text default null, p_said text default null) returns json
language plpgsql security definer set search_path = public as $$
declare my_id bigint; crowd json;
begin
  if p_add then
    insert into quiz2027_people (country, me, pool, said) values (p_country, left(p_me, 40), 'none', p_said) returning id into my_id;
  end if;
  select coalesce(json_agg(json_build_object('n', me, 'c', country, 's', said)), '[]') into crowd from (
    select me, country, said from (
      select me, country, said, row_number() over (partition by country order by said is null, random()) as nth
      from (select me, country, said, id from quiz2027_people order by id desc limit 3000) recent
      where my_id is null or id <> my_id
    ) x where nth <= 4 order by nth, random() limit 60
  ) y;
  return json_build_object('number', (select count(*) from quiz2027_people), 'people', crowd);
end;
$$;

revoke all on function quiz2027_map(boolean, text, text, text) from public, anon, authenticated;
grant execute on function quiz2027_map(boolean, text, text, text) to service_role;

-- Check: expect true, true, false.
select
  exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'quiz2027_people' and column_name = 'said') as has_answers,
  json_typeof(quiz2027_map(false) -> 'people') = 'array' as map_works,
  has_function_privilege('anon', 'quiz2027_map(boolean, text, text, text)', 'execute') as can_visitors_run_it;
