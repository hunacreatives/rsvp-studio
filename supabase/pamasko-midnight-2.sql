-- Pamasko midnight email, hardened (Dec 23 2026). ADDITIVE, safe to re-run.
-- Run on LIVE (project ubonzkfflxqwcwlbemmy) BEFORE pushing the code. Needs pamasko-midnight.sql (already run).
--
--   notify_sent_at   the email went out (or there was nothing to send: no gifts, no address).
--   notify_tries     how many times a run took the tree; it stops after 6.
--   notified_at      now means "taken by a run at". A run that dies mid-send leaves it set; 3 minutes
--                    later the next run takes the tree again (Resend's idempotency key stops a double email).
--   pamasko_due_claim  takes the next due trees and returns each one's address and gift counts,
--                    in the database: no 1,000-row limit on gifts, and two runs never take the same tree.
--   pamasko_set_email  one address gets the midnight email for at most 3 trees.
--   pamasko_claim      a tree already saved to someone else's account stays theirs.

alter table pamasko_trees add column if not exists notify_sent_at timestamptz;
alter table pamasko_trees add column if not exists notify_tries integer not null default 0;
drop index if exists pamasko_trees_due_idx;
create index if not exists pamasko_trees_due2_idx on pamasko_trees (opens_at) where notify_sent_at is null;
create index if not exists pamasko_trees_notify_email_idx on pamasko_trees (notify_email) where notify_email is not null;

create or replace function pamasko_due_claim(p_limit integer default 120)
returns table (id uuid, code text, name text, email text, email_key text, gifts integer, friends integer)
language sql volatile security definer set search_path = public as $$
  with due as (
    select t.id from pamasko_trees t
    where t.notify_sent_at is null
      and not t.hidden
      and t.opens_at <= now()
      and (t.notify_email is not null or t.owner_id is not null)
      and (t.notified_at is null or t.notified_at < now() - interval '3 minutes')
      and t.notify_tries < 6
    order by t.opens_at
    limit greatest(1, least(coalesce(p_limit, 120), 500))
    for update skip locked
  ), taken as (
    update pamasko_trees t set notified_at = now(), notify_tries = t.notify_tries + 1
    from due where t.id = due.id
    returning t.id, t.code, t.name, t.notify_email, t.owner_id, t.email_key
  )
  select k.id, k.code, k.name, coalesce(k.notify_email, p.email), k.email_key,
    (select count(*)::integer from pamasko_gifts g where g.tree_id = k.id),
    (select count(distinct lower(trim(g.from_name)))::integer from pamasko_gifts g where g.tree_id = k.id)
  from taken k left join profiles p on p.id = k.owner_id;
$$;

revoke execute on function pamasko_due_claim(integer) from public, anon, authenticated;
grant execute on function pamasko_due_claim(integer) to service_role;

-- "Email me at midnight": as before, plus at most 3 trees per address.
create or replace function pamasko_set_email(p_code text, p_key text, p_email text) returns boolean
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  t pamasko_trees := pamasko_owned(p_code, p_key);
  e text := lower(trim(coalesce(p_email, '')));
begin
  if e = '' then
    update pamasko_trees set notify_email = null where id = t.id;
    return false;
  end if;
  if char_length(e) > 200 or e !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'PAMASKO_EMAIL'; end if;
  if (select count(*) from pamasko_trees where notify_email = e and id <> t.id) >= 3 then raise exception 'PAMASKO_EMAIL_LIMIT'; end if;
  update pamasko_trees set notify_email = e,
    notified_at = case when now() < t.opens_at then null else notified_at end,
    notify_sent_at = case when now() < t.opens_at then null else notify_sent_at end,
    notify_tries = case when now() < t.opens_at then 0 else notify_tries end
  where id = t.id;
  return true;
end;
$$;

revoke execute on function pamasko_set_email(text, text, text) from public;
grant execute on function pamasko_set_email(text, text, text) to anon, authenticated;

-- "Save my tree": as before, but never takes a tree saved to another account.
create or replace function pamasko_claim(p_code text, p_key text) returns boolean
language plpgsql volatile security definer set search_path = public, extensions as $$
declare t pamasko_trees;
begin
  if auth.uid() is null then raise exception 'PAMASKO_SIGN_IN'; end if;
  select * into t from pamasko_trees where code = lower(trim(coalesce(p_code, ''))) and not hidden;
  if t.id is null then raise exception 'PAMASKO_NOT_FOUND'; end if;
  if t.key_hash <> pamasko_hash(p_key) and coalesce(p_key, '') <> coalesce(t.email_key, '-') then raise exception 'PAMASKO_NOT_OWNER'; end if;
  if t.owner_id is not null and t.owner_id <> auth.uid() then raise exception 'PAMASKO_TAKEN'; end if;
  update pamasko_trees set owner_id = auth.uid() where id = t.id;
  return true;
end;
$$;

-- Check: the new columns, and nothing is due yet (due_now should be 0 until 16:00 UTC Dec 24).
select
  (select count(*) from pamasko_trees) as trees,
  (select count(*) from pamasko_trees where notify_email is not null or owner_id is not null) as will_be_emailed,
  (select count(*) from pamasko_trees where notify_sent_at is null and opens_at <= now()
     and (notify_email is not null or owner_id is not null)) as due_now,
  (select count(*) from pg_proc where proname = 'pamasko_due_claim') as claim_fn;
