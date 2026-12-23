-- RSVP Studio — Pamasko: a Christmas tree page friends leave sealed gifts under (Dec 2026).
-- ADDITIVE, safe to re-run. Run on LIVE (project ubonzkfflxqwcwlbemmy) before pushing Pamasko.
--
--   pamasko_trees  one per tree. No account needed: making one returns a secret owner key (shown
--                  once, kept in the owner's browser). Signing in later ("Save my tree") ties the
--                  tree to the account (owner_id), so it can't be lost.
--   pamasko_gifts  the gifts. Before the tree opens, nobody (the owner included) can read a
--                  message or a name: the public only gets each box's look (wrap, shape, ribbon).
--
-- NO policies on either table: everything goes through the functions below (security definer),
-- which enforce the opening time with the database's own clock, never the browser's.
--
-- Every tree opens at midnight on Christmas (00:00 Dec 25 2026) in the owner's own time zone (Manila
-- unless their phone says otherwise: Filipinos abroad open at their own midnight). Gifts close at
-- that moment. (Was midnight on New Year's until Dec 23: supabase/pamasko-christmas.sql.)
--
-- Rate limits: per device (a random id the browser keeps) and, more loosely, per network
-- (Philippine mobile networks put many people behind one address).

create extension if not exists pgcrypto;

create table if not exists pamasko_trees (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-hjkmnp-z2-9]{6,8}$'),
  name text not null check (char_length(name) between 1 and 40),
  look jsonb not null default '{"tree": "pine", "parol": "gold"}'::jsonb,
  tz text not null default 'Asia/Manila',
  opens_at timestamptz not null,
  key_hash text not null,
  owner_id uuid references auth.users (id) on delete set null,
  device text,
  ip_hash text,
  -- taken down by the Studio (the page then says the tree isn't available)
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  constraint pamasko_look_ok check (
    look->>'tree' in ('pine', 'frost', 'champagne', 'midnight')
    and look->>'parol' in ('gold', 'ruby', 'capiz')
    and pg_column_size(look) <= 400
  )
);
create index if not exists pamasko_trees_owner_idx on pamasko_trees (owner_id, created_at desc);
create index if not exists pamasko_trees_ip_idx on pamasko_trees (ip_hash, created_at desc);
create index if not exists pamasko_trees_device_idx on pamasko_trees (device, created_at desc);

create table if not exists pamasko_gifts (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references pamasko_trees (id) on delete cascade,
  seq integer not null,
  from_name text not null check (char_length(from_name) between 1 and 40),
  message text not null check (char_length(message) between 1 and 600),
  wrap text not null check (wrap in ('ruby', 'gold', 'kraft', 'tartan', 'pearl', 'starry', 'capiz', 'sampaguita')),
  shape text not null check (shape in ('cube', 'tall', 'flat', 'round')),
  ribbon text not null check (ribbon in ('gold', 'red', 'white', 'green')),
  -- the giver's own undo link (sha256 of a token only their browser has)
  giver_hash text not null,
  device text,
  ip_hash text,
  opened_at timestamptz,
  -- the owner put it away after reading it
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (tree_id, seq)
);
create index if not exists pamasko_gifts_tree_idx on pamasko_gifts (tree_id, seq);
create index if not exists pamasko_gifts_ip_idx on pamasko_gifts (ip_hash, created_at desc);
create index if not exists pamasko_gifts_device_idx on pamasko_gifts (device, created_at desc);

alter table pamasko_trees enable row level security;
alter table pamasko_gifts enable row level security;
revoke all on pamasko_trees from anon, authenticated;
revoke all on pamasko_gifts from anon, authenticated;

-- ── Helpers (not callable from the app) ──────────────────────────────────

-- When this season's trees open, in a time zone.
create or replace function pamasko_opens(p_tz text) returns timestamptz
language sql stable as $$ select ('2026-12-25 00:00:00'::timestamp at time zone p_tz) $$;

-- The caller's network, hashed (PostgREST hands us the request's headers).
create or replace function pamasko_ip() returns text
language plpgsql stable set search_path = public, extensions as $$
declare h json; ip text;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
  exception when others then h := null;
  end;
  ip := coalesce(h->>'cf-connecting-ip', split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1), '');
  ip := trim(ip);
  if ip = '' then return null; end if;
  return encode(digest('pamasko:' || ip, 'sha256'), 'hex');
end;
$$;

create or replace function pamasko_hash(p text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(digest('pamasko-key:' || upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex')
$$;

-- No 0/o/1/l/i in codes, so they read clearly in a story and a group chat.
create or replace function pamasko_new_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  out text;
begin
  loop
    out := '';
    for i in 1..6 loop
      out := out || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from pamasko_trees where code = out);
  end loop;
  return out;
end;
$$;

-- The tree, if the caller owns it (its key, or the account it was saved to).
create or replace function pamasko_owned(p_code text, p_key text) returns pamasko_trees
language plpgsql stable security definer set search_path = public, extensions as $$
declare t pamasko_trees;
begin
  select * into t from pamasko_trees where code = lower(trim(p_code)) and not hidden;
  if t.id is null then raise exception 'PAMASKO_NOT_FOUND'; end if;
  if (coalesce(p_key, '') <> '' and t.key_hash = pamasko_hash(p_key))
     or (t.owner_id is not null and t.owner_id = auth.uid()) then
    return t;
  end if;
  raise exception 'PAMASKO_NOT_OWNER';
end;
$$;

create or replace function pamasko_clean(p text, max_len int) returns text
language sql immutable as $$
  select left(regexp_replace(trim(coalesce(p, '')), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g'), max_len)
$$;

-- ── Making a tree ───────────────────────────────────────────────────────

-- Returns { code, key }. The key is shown to the owner once and never stored, only its hash.
create or replace function pamasko_create(p_name text, p_look jsonb, p_tz text, p_device text default null) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  nm text := regexp_replace(pamasko_clean(p_name, 40), '\s+', ' ', 'g');
  tz text := 'Asia/Manila';
  ip text := pamasko_ip();
  dev text := left(nullif(trim(coalesce(p_device, '')), ''), 64);
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  k text := '';
  c text;
begin
  if char_length(nm) < 1 then raise exception 'PAMASKO_NAME'; end if;
  if coalesce(p_tz, '') <> '' and exists (select 1 from pg_timezone_names where name = p_tz) then tz := p_tz; end if;
  if now() >= pamasko_opens(tz) then raise exception 'PAMASKO_CLOSED'; end if;
  if dev is not null and (select count(*) from pamasko_trees where device = dev and created_at > now() - interval '1 hour') >= 8 then
    raise exception 'PAMASKO_SLOW_DOWN';
  end if;
  if ip is not null and (select count(*) from pamasko_trees where ip_hash = ip and created_at > now() - interval '1 hour') >= 120 then
    raise exception 'PAMASKO_SLOW_DOWN';
  end if;
  for i in 1..8 loop
    k := k || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  c := pamasko_new_code();
  insert into pamasko_trees (code, name, look, tz, opens_at, key_hash, owner_id, device, ip_hash)
  values (
    c, nm,
    jsonb_build_object('tree', coalesce(p_look->>'tree', 'pine'), 'parol', coalesce(p_look->>'parol', 'gold')),
    tz, pamasko_opens(tz), pamasko_hash(k), auth.uid(), dev, ip
  );
  return jsonb_build_object('code', c, 'key', substr(k, 1, 4) || '-' || substr(k, 5, 4));
end;
$$;

-- ── Seeing a tree (everyone) ─────────────────────────────────────────────

-- { code, name, look, opens_at, now, open, count, gifts: [{ seq, wrap, shape, ribbon }], owner, saved,
--   opened (owner, after opening: how many they've opened) }. Null when there's no such tree.
create or replace function pamasko_tree(p_code text, p_key text default null) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  t pamasko_trees;
  is_owner boolean;
  n integer;
begin
  select * into t from pamasko_trees where code = lower(trim(coalesce(p_code, ''))) and not hidden;
  if t.id is null then return null; end if;
  is_owner := (coalesce(p_key, '') <> '' and t.key_hash = pamasko_hash(p_key)) or (t.owner_id is not null and t.owner_id = auth.uid());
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
    'opened', case when is_owner and now() >= t.opens_at
      then (select count(*) from pamasko_gifts where tree_id = t.id and opened_at is not null) end
  );
end;
$$;

-- ── Leaving a gift (anyone with the link, until it opens) ───────────────

-- Returns { id, token, seq, count }: the token is the giver's undo (24 hours, before opening).
create or replace function pamasko_give(p_code text, p_from text, p_message text, p_wrap text, p_shape text, p_ribbon text, p_device text default null) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  t pamasko_trees;
  fr text := regexp_replace(pamasko_clean(p_from, 40), '\s+', ' ', 'g');
  msg text := pamasko_clean(p_message, 600);
  ip text := pamasko_ip();
  dev text := left(nullif(trim(coalesce(p_device, '')), ''), 64);
  tok text := encode(gen_random_bytes(16), 'hex');
  s integer;
  gid uuid;
begin
  select * into t from pamasko_trees where code = lower(trim(coalesce(p_code, ''))) and not hidden for update;
  if t.id is null then raise exception 'PAMASKO_NOT_FOUND'; end if;
  if now() >= t.opens_at then raise exception 'PAMASKO_OPENED'; end if;
  if char_length(fr) < 1 then raise exception 'PAMASKO_FROM'; end if;
  if char_length(msg) < 1 then raise exception 'PAMASKO_MESSAGE'; end if;
  if (select count(*) from pamasko_gifts where tree_id = t.id) >= 500 then raise exception 'PAMASKO_FULL'; end if;
  if dev is not null and (select count(*) from pamasko_gifts where tree_id = t.id and device = dev and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'PAMASKO_SLOW_DOWN';
  end if;
  if dev is not null and (select count(*) from pamasko_gifts where device = dev and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'PAMASKO_SLOW_DOWN';
  end if;
  if ip is not null and (select count(*) from pamasko_gifts where tree_id = t.id and ip_hash = ip and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'PAMASKO_SLOW_DOWN';
  end if;
  if ip is not null and (select count(*) from pamasko_gifts where ip_hash = ip and created_at > now() - interval '1 hour') >= 600 then
    raise exception 'PAMASKO_SLOW_DOWN';
  end if;
  select coalesce(max(seq), 0) + 1 into s from pamasko_gifts where tree_id = t.id;
  insert into pamasko_gifts (tree_id, seq, from_name, message, wrap, shape, ribbon, giver_hash, device, ip_hash)
  values (t.id, s, fr, msg, p_wrap, p_shape, p_ribbon, pamasko_hash(tok), dev, ip)
  returning id into gid;
  return jsonb_build_object('id', gid, 'token', tok, 'seq', s, 'count', (select count(*) from pamasko_gifts where tree_id = t.id));
end;
$$;

-- The giver takes it back: within 24 hours, before the tree opens, with their own token.
create or replace function pamasko_ungive(p_id uuid, p_token text) returns boolean
language plpgsql volatile security definer set search_path = public, extensions as $$
declare n integer;
begin
  delete from pamasko_gifts g using pamasko_trees t
  where g.id = p_id and t.id = g.tree_id and g.giver_hash = pamasko_hash(p_token)
    and g.created_at > now() - interval '24 hours' and now() < t.opens_at;
  get diagnostics n = row_count;
  return n > 0;
end;
$$;

-- ── The owner ────────────────────────────────────────────────────────────

-- The letters, from midnight on New Year's: [{ id, seq, from, message, wrap, shape, ribbon, left_at, opened_at }].
create or replace function pamasko_letters(p_code text, p_key text default null) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare t pamasko_trees := pamasko_owned(p_code, p_key);
begin
  if now() < t.opens_at then raise exception 'PAMASKO_NOT_YET'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', g.id, 'seq', g.seq, 'from', g.from_name, 'message', g.message, 'wrap', g.wrap,
      'shape', g.shape, 'ribbon', g.ribbon, 'left_at', g.created_at, 'opened_at', g.opened_at) order by g.seq)
    from pamasko_gifts g where g.tree_id = t.id and not g.hidden
  ), '[]'::jsonb);
end;
$$;

create or replace function pamasko_mark_open(p_code text, p_key text, p_id uuid) returns void
language plpgsql volatile security definer set search_path = public, extensions as $$
declare t pamasko_trees := pamasko_owned(p_code, p_key);
begin
  if now() < t.opens_at then raise exception 'PAMASKO_NOT_YET'; end if;
  update pamasko_gifts set opened_at = coalesce(opened_at, now()) where id = p_id and tree_id = t.id;
end;
$$;

create or replace function pamasko_hide_gift(p_code text, p_key text, p_id uuid) returns void
language plpgsql volatile security definer set search_path = public, extensions as $$
declare t pamasko_trees := pamasko_owned(p_code, p_key);
begin
  update pamasko_gifts set hidden = true where id = p_id and tree_id = t.id;
end;
$$;

create or replace function pamasko_set_look(p_code text, p_key text, p_look jsonb) returns void
language plpgsql volatile security definer set search_path = public, extensions as $$
declare t pamasko_trees := pamasko_owned(p_code, p_key);
begin
  update pamasko_trees set look = jsonb_build_object('tree', coalesce(p_look->>'tree', 'pine'), 'parol', coalesce(p_look->>'parol', 'gold'))
  where id = t.id;
end;
$$;

-- "Save my tree": ties it to the signed-in account, so it opens on any phone and can't be lost.
create or replace function pamasko_claim(p_code text, p_key text) returns boolean
language plpgsql volatile security definer set search_path = public, extensions as $$
declare t pamasko_trees;
begin
  if auth.uid() is null then raise exception 'PAMASKO_SIGN_IN'; end if;
  select * into t from pamasko_trees where code = lower(trim(coalesce(p_code, ''))) and not hidden;
  if t.id is null then raise exception 'PAMASKO_NOT_FOUND'; end if;
  if t.key_hash <> pamasko_hash(p_key) then raise exception 'PAMASKO_NOT_OWNER'; end if;
  update pamasko_trees set owner_id = auth.uid() where id = t.id;
  return true;
end;
$$;

-- The signed-in person's trees: [{ code, name, look, count, opens_at }].
create or replace function pamasko_mine() returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', t.code, 'name', t.name, 'look', t.look, 'opens_at', t.opens_at,
    'count', (select count(*) from pamasko_gifts g where g.tree_id = t.id)) order by t.created_at desc), '[]'::jsonb)
  from pamasko_trees t where t.owner_id = auth.uid() and auth.uid() is not null and not t.hidden
$$;

-- ── Who may call what ────────────────────────────────────────────────────

do $$
declare f text;
begin
  foreach f in array array['pamasko_opens(text)', 'pamasko_ip()', 'pamasko_hash(text)', 'pamasko_new_code()',
    'pamasko_owned(text,text)', 'pamasko_clean(text,integer)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['pamasko_create(text,jsonb,text,text)', 'pamasko_tree(text,text)',
    'pamasko_give(text,text,text,text,text,text,text)', 'pamasko_ungive(uuid,text)', 'pamasko_letters(text,text)',
    'pamasko_mark_open(text,text,uuid)', 'pamasko_hide_gift(text,text,uuid)', 'pamasko_set_look(text,text,jsonb)',
    'pamasko_claim(text,text)', 'pamasko_mine()'] loop
    execute format('revoke execute on function %s from public', f);
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop;
end $$;
