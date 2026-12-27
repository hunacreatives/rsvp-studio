-- The 2027 match: a letter shows the age of the person who wrote it, not an age range.
-- Only this one function changes. Nothing stored is touched, and running it twice is fine.
-- We know only the year of birth: this is their age at the end of 2026, right for the letters of January 1 and 5.
begin;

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

commit;

-- should say: true, false
select pg_get_functiondef('quiz2027_meet_see(uuid)'::regprocedure) like '%2026 - o.born%' as shows_age,
  has_function_privilege('anon', 'quiz2027_meet_see(uuid)', 'execute') as can_visitors_run_it;
