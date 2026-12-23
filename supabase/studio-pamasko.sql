-- Studio → Projects → Pamasko (Dec 23 2026). ADDITIVE, safe to re-run. Run on LIVE
-- (ubonzkfflxqwcwlbemmy) BEFORE the push. Read-only: one staff-only function, no table changes.
-- Counts only: never a letter, and never who left which gift (those are the tree owner's alone).
-- "People" are counted by device (the browser's own id), or by IP hash where there's no device.

create or replace function studio_pamasko_usage()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if not coalesce(is_staff(), false) then raise exception 'NOT_ALLOWED'; end if;
  return jsonb_build_object(
    'totals', (
      select jsonb_build_object(
        'trees', (select count(*) from pamasko_trees where not hidden),
        'makers', (select count(distinct coalesce(owner_id::text, device, ip_hash)) from pamasko_trees where not hidden),
        'gifts', (select count(*) from pamasko_gifts g join pamasko_trees t on t.id = g.tree_id where not t.hidden),
        'givers', (select count(distinct coalesce(g.device, g.ip_hash)) from pamasko_gifts g join pamasko_trees t on t.id = g.tree_id where not t.hidden),
        'trees_with_gifts', (select count(*) from pamasko_trees t where not t.hidden and exists (select 1 from pamasko_gifts g where g.tree_id = t.id)),
        'saved', (select count(*) from pamasko_trees where not hidden and owner_id is not null),
        'notify_on', (select count(*) from pamasko_trees where not hidden and (notify_email is not null or owner_id is not null)),
        'emailed', (select count(*) from pamasko_trees where not hidden and notify_sent_at is not null),
        'opened_trees', (select count(*) from pamasko_trees t where not t.hidden and exists (select 1 from pamasko_gifts g where g.tree_id = t.id and g.opened_at is not null)),
        'gifts_opened', (select count(*) from pamasko_gifts g join pamasko_trees t on t.id = g.tree_id where not t.hidden and g.opened_at is not null)
      )
    ),
    -- per day in Manila time, from the first tree
    'days', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'trees', d.trees, 'gifts', d.gifts) order by d.day)
      from (
        select day::date as day,
          (select count(*) from pamasko_trees t where not t.hidden and (t.created_at at time zone 'Asia/Manila')::date = day::date) as trees,
          (select count(*) from pamasko_gifts g where (g.created_at at time zone 'Asia/Manila')::date = day::date) as gifts
        from generate_series(
          coalesce((select min(created_at at time zone 'Asia/Manila')::date from pamasko_trees), (now() at time zone 'Asia/Manila')::date),
          (now() at time zone 'Asia/Manila')::date,
          interval '1 day'
        ) as day
      ) d
    ), '[]'::jsonb),
    'trees', coalesce((
      select jsonb_agg(x.row order by x.created_at desc)
      from (
        select t.created_at, jsonb_build_object(
          'id', t.id, 'code', t.code, 'name', t.name, 'tz', t.tz,
          'owner_id', t.owner_id, 'email', p.email, 'owner_name', p.full_name,
          'gifts', (select count(*) from pamasko_gifts g where g.tree_id = t.id),
          'opened', (select count(*) from pamasko_gifts g where g.tree_id = t.id and g.opened_at is not null),
          'notify', t.notify_email is not null or t.owner_id is not null,
          'emailed', t.notify_sent_at is not null,
          'opens_at', t.opens_at, 'created_at', t.created_at
        ) as row
        from pamasko_trees t left join profiles p on p.id = t.owner_id
        where not t.hidden
        order by t.created_at desc
        limit 500
      ) x
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function studio_pamasko_usage() from public, anon;
grant execute on function studio_pamasko_usage() to authenticated;

-- Check (run as yourself in the SQL editor, which isn't staff, so just confirm it exists):
select count(*) as fn from pg_proc where proname = 'studio_pamasko_usage';
