-- Package agreements v3 (Dec 21 2026): both partners sign. When an agreement has two names,
-- the second partner's written name and signature are kept here; like the first, they never
-- change once signed. Run on live (ref ubonzkfflxqwcwlbemmy) BEFORE pushing. Safe to re-run.

alter table package_agreements add column if not exists signer2_name text;
alter table package_agreements add column if not exists signature2 text;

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
      or new.signer2_name is distinct from old.signer2_name
      or new.signature2 is distinct from old.signature2
      or new.signed_at is distinct from old.signed_at then
      raise exception 'A signed agreement can''t be changed.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Staff can't add a second signature to a draft either (only the server signs).
drop policy if exists "staff edit draft agreements" on package_agreements;
create policy "staff edit draft agreements" on package_agreements
  for update using (coalesce(is_staff(), false) and status = 'draft')
  with check (coalesce(is_staff(), false) and status in ('draft', 'void') and signed_at is null and signature is null and signature2 is null);

notify pgrst, 'reload schema';

-- Check: 2 new columns, 5 policies.
select
  (select count(*) from information_schema.columns where table_name = 'package_agreements' and column_name in ('signer2_name', 'signature2')) as new_columns,
  (select count(*) from pg_policies where tablename = 'package_agreements') as policies;
