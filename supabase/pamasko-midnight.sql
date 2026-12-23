-- Pamasko at midnight: "Your gifts are ready" by email (Dec 23 2026). ADDITIVE, safe to re-run.
-- Run on LIVE (project ubonzkfflxqwcwlbemmy) BEFORE pushing the code.
--
--   notify_email  the owner's email, typed on their tree page ("Email me at midnight"). Owners who
--                 saved the tree to an account get the email at that account's address instead.
--   notified_at   when the midnight email went out (api/pamasko-midnight.ts claims each tree once).
--   email_key     opens the tree as its owner from the email's link, on any phone: a second key,
--                 random, made for every tree, only ever sent in that email.

alter table pamasko_trees add column if not exists notify_email text;
alter table pamasko_trees add column if not exists notified_at timestamptz;
alter table pamasko_trees add column if not exists email_key text;
alter table pamasko_trees alter column email_key set default replace(gen_random_uuid()::text, '-', '');
update pamasko_trees set email_key = replace(gen_random_uuid()::text, '-', '') where email_key is null;
do $$ begin
  alter table pamasko_trees add constraint pamasko_notify_email_ok
    check (notify_email is null or (char_length(notify_email) <= 200 and notify_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'));
exception when duplicate_object then null; end $$;
create index if not exists pamasko_trees_due_idx on pamasko_trees (opens_at) where notified_at is null;

-- The owner: their key, the email link's key, or their account.
create or replace function pamasko_owned(p_code text, p_key text) returns pamasko_trees
language plpgsql stable security definer set search_path = public, extensions as $$
declare t pamasko_trees;
begin
  select * into t from pamasko_trees where code = lower(trim(p_code)) and not hidden;
  if t.id is null then raise exception 'PAMASKO_NOT_FOUND'; end if;
  if (coalesce(p_key, '') <> '' and (t.key_hash = pamasko_hash(p_key) or p_key = t.email_key))
     or (t.owner_id is not null and t.owner_id = auth.uid()) then
    return t;
  end if;
  raise exception 'PAMASKO_NOT_OWNER';
end;
$$;

-- Same as before, plus 'notify' (owner only): whether the midnight email will reach them.
create or replace function pamasko_tree(p_code text, p_key text default null) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  t pamasko_trees;
  is_owner boolean;
  n integer;
begin
  select * into t from pamasko_trees where code = lower(trim(coalesce(p_code, ''))) and not hidden;
  if t.id is null then return null; end if;
  is_owner := (coalesce(p_key, '') <> '' and (t.key_hash = pamasko_hash(p_key) or p_key = t.email_key))
    or (t.owner_id is not null and t.owner_id = auth.uid());
  select count(*) into n from pamasko_gifts where tree_id = t.id;
  return jsonb_build_object(
    'code', t.code,
    'name', t.name,
    'look', t.look,
    'opens_at', t.opens_at,
    'now', now(),
    'open', now() >= t.opens_at,
    'count', n,
    'gifts', coalesce((
      select jsonb_agg(jsonb_build_object('seq', g.seq, 'wrap', g.wrap, 'shape', g.shape, 'ribbon', g.ribbon) order by g.seq)
      from (select * from pamasko_gifts where tree_id = t.id order by seq limit 120) g
    ), '[]'::jsonb),
    'owner', is_owner,
    'saved', t.owner_id is not null,
    'notify', case when is_owner then t.notify_email is not null or t.owner_id is not null end,
    'opened', case when is_owner and now() >= t.opens_at
      then (select count(*) from pamasko_gifts where tree_id = t.id and opened_at is not null) end
  );
end;
$$;

-- "Save my tree" also works from the email link's key.
create or replace function pamasko_claim(p_code text, p_key text) returns boolean
language plpgsql volatile security definer set search_path = public, extensions as $$
declare t pamasko_trees;
begin
  if auth.uid() is null then raise exception 'PAMASKO_SIGN_IN'; end if;
  select * into t from pamasko_trees where code = lower(trim(coalesce(p_code, ''))) and not hidden;
  if t.id is null then raise exception 'PAMASKO_NOT_FOUND'; end if;
  if t.key_hash <> pamasko_hash(p_key) and coalesce(p_key, '') <> coalesce(t.email_key, '-') then raise exception 'PAMASKO_NOT_OWNER'; end if;
  update pamasko_trees set owner_id = auth.uid() where id = t.id;
  return true;
end;
$$;

-- "Email me at midnight": the owner sets (or, with an empty email, clears) the address.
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
  update pamasko_trees set notify_email = e, notified_at = case when now() < t.opens_at then null else notified_at end where id = t.id;
  return true;
end;
$$;

revoke execute on function pamasko_set_email(text, text, text) from public;
grant execute on function pamasko_set_email(text, text, text) to anon, authenticated;

-- Check: the columns exist, every tree has an email link key, and who would get the email.
select
  (select count(*) from pamasko_trees) as trees,
  (select count(*) from pamasko_trees where email_key is null) as missing_keys,
  (select count(*) from pamasko_trees where notify_email is not null or owner_id is not null) as will_be_emailed;
