-- The 2027 match: three more answers about each person (what they do, what they look for, what they can talk about for hours).
-- ADDITIVE, safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE pushing the code. The page that is live now keeps working.
-- The same lines are in quiz-2027-meet.sql, so running that file again changes nothing here.
begin;
alter table quiz2027_meet_people add column if not exists bio jsonb check (jsonb_typeof(bio) = 'object');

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
commit;

-- should say: true, true, true, true
select exists (select 1 from information_schema.columns where table_name = 'quiz2027_meet_people' and column_name = 'bio') as saved,
  pg_get_functiondef('quiz2027_meet_join(jsonb,text,text)'::regprocedure) like '%bio%' as joins,
  pg_get_functiondef('quiz2027_meet_see(uuid)'::regprocedure) like '%bio%' as shows,
  pg_get_functiondef('quiz2027_meet_pool()'::regprocedure) like '%bio%' as matches;
