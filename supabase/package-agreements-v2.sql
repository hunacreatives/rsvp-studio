-- Package agreements v2 (Dec 21 2026): price and payment, next steps, and the client's
-- details forms. Run on live (ref ubonzkfflxqwcwlbemmy) BEFORE pushing. Safe to re-run.
--
-- Price: agreed_price less discount_pct = their price; deposit_pct of it is the
-- downpayment (non-refundable), the balance is settled before the website goes live.
--
-- progress (studio writes, Studio → Agreements):
--   { gc_at, deposit_at, balance_at, stages: { std: { status, at }, monogram: …, website: …, print: …, seal: … } }
--   status: locked | open | submitted | designing | review | approved
-- details (the client writes, through the server, on /package/<token>/next):
--   { std: { field: value, … }, monogram: { … }, … }   photos are R2 URLs (packages/<id>/…)
-- uploads: how many photos they've uploaded (capped by the server).

alter table package_agreements add column if not exists package_name text;
alter table package_agreements add column if not exists agreed_price integer;
alter table package_agreements add column if not exists discount_pct integer not null default 0;
alter table package_agreements add column if not exists deposit_pct integer not null default 50;
alter table package_agreements add column if not exists progress jsonb not null default '{}'::jsonb;
alter table package_agreements add column if not exists details jsonb not null default '{}'::jsonb;
alter table package_agreements add column if not exists uploads integer not null default 0;

alter table package_agreements drop constraint if exists package_agreements_pct_check;
alter table package_agreements add constraint package_agreements_pct_check
  check (discount_pct between 0 and 100 and deposit_pct between 0 and 100 and (agreed_price is null or agreed_price >= 0));

-- After signing, staff can still keep progress (and correct details); the trigger
-- below keeps everything they signed exactly as it was.
drop policy if exists "staff update signed progress" on package_agreements;
create policy "staff update signed progress" on package_agreements
  for update using (coalesce(is_staff(), false) and status = 'signed')
  with check (coalesce(is_staff(), false) and status = 'signed');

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
      or new.package_name is distinct from old.package_name
      or new.agreed_price is distinct from old.agreed_price
      or new.discount_pct is distinct from old.discount_pct
      or new.deposit_pct is distinct from old.deposit_pct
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

notify pgrst, 'reload schema';

-- Check: 7 new columns, 5 policies.
select
  (select count(*) from information_schema.columns where table_name = 'package_agreements'
     and column_name in ('package_name','agreed_price','discount_pct','deposit_pct','progress','details','uploads')) as new_columns,
  (select count(*) from pg_policies where tablename = 'package_agreements') as policies;
