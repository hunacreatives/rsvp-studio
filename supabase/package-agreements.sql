-- Package agreements (Studio → Agreements, /package/<token>), Dec 21 2026.
--
-- A bespoke client's package, shown to them on the iPad and signed on screen.
-- Studio fills in who they are (names, date, venue, colours, photo, a note) and
-- what they're getting; the page is personalised from that, and the structure and
-- terms are the same for every client (src/pages/package/catalog.ts).
--
-- What they get and the terms are SNAPSHOTS (items, terms): later price or wording
-- changes never alter an agreement someone already saw or signed.
--
-- Access: staff only. The client page reads and signs through the server
-- (api/wedding-rsvp.ts ?op=agreement / ?op=agreement-sign, service role), by the
-- unguessable token in the link. Staff can edit or delete a draft; a signed or
-- void agreement can't be changed by anyone but the server, and a signed one
-- can't be unsigned (trigger below).
--
-- Run once on live (ref ubonzkfflxqwcwlbemmy) BEFORE pushing the code. Safe to re-run.

create table if not exists package_agreements (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default encode(gen_random_bytes(16), 'hex'),
  status text not null default 'draft' check (status in ('draft', 'signed', 'void')),

  -- Who it's for
  name_a text not null,
  name_b text,
  email text,
  phone text,
  event_type text not null default 'wedding',
  event_date date,
  venue text,
  city text,
  colours text[] not null default '{}',
  photo_url text,
  note text,
  note_from text,
  start_date date,

  -- What they're getting (snapshot) and money, in pesos
  items jsonb not null default '[]'::jsonb,
  extras jsonb not null default '[]'::jsonb,
  total_value integer not null default 0,
  paid_in_full boolean not null default true,
  amount_paid integer,
  show_amount_paid boolean not null default false,

  -- The terms they agree to (snapshot)
  terms jsonb not null default '[]'::jsonb,
  terms_version text not null default 'v1',
  studio_signer text,
  -- A gift from us, outside the package and its prices (e.g. a seal stamp of their monogram).
  gift text,

  -- Their Studio project, if there is one yet
  event_id uuid references events(id) on delete set null,

  -- Signing (written by the server only)
  signer_name text,
  signature text,
  signed_at timestamptz,
  signer_ip_hash text,
  signer_agent text,
  emailed_at timestamptz,

  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table package_agreements add column if not exists gift text;

create index if not exists package_agreements_created_idx on package_agreements (created_at desc);

alter table package_agreements enable row level security;

drop policy if exists "staff read agreements" on package_agreements;
create policy "staff read agreements" on package_agreements
  for select using (coalesce(is_staff(), false));

drop policy if exists "staff add agreements" on package_agreements;
create policy "staff add agreements" on package_agreements
  for insert with check (coalesce(is_staff(), false) and status = 'draft' and signed_at is null and signature is null);

-- Drafts only, and staff can't sign one themselves.
drop policy if exists "staff edit draft agreements" on package_agreements;
create policy "staff edit draft agreements" on package_agreements
  for update using (coalesce(is_staff(), false) and status = 'draft')
  with check (coalesce(is_staff(), false) and status in ('draft', 'void') and signed_at is null and signature is null);

drop policy if exists "staff delete draft agreements" on package_agreements;
create policy "staff delete draft agreements" on package_agreements
  for delete using (coalesce(is_staff(), false) and status = 'draft');

-- A signed agreement is final: nothing about it changes afterwards except the
-- server noting that the copies were emailed.
create or replace function package_agreements_guard()
returns trigger language plpgsql as $$
begin
  if old.status = 'signed' then
    if new.status is distinct from old.status
      or new.items is distinct from old.items
      or new.extras is distinct from old.extras
      or new.terms is distinct from old.terms
      or new.total_value is distinct from old.total_value
      or new.amount_paid is distinct from old.amount_paid
      or new.paid_in_full is distinct from old.paid_in_full
      or new.name_a is distinct from old.name_a
      or new.name_b is distinct from old.name_b
      or new.gift is distinct from old.gift
      or new.signer_name is distinct from old.signer_name
      or new.signature is distinct from old.signature
      or new.signed_at is distinct from old.signed_at then
      raise exception 'A signed agreement can''t be changed.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists package_agreements_guard on package_agreements;
create trigger package_agreements_guard before update on package_agreements
  for each row execute function package_agreements_guard();

-- Check: the table, its 4 policies and the trigger are in place.
select
  (select count(*) from information_schema.tables where table_name = 'package_agreements') as table_ok,
  (select count(*) from pg_policies where tablename = 'package_agreements') as policies,
  (select count(*) from pg_trigger where tgname = 'package_agreements_guard') as trigger_ok;
