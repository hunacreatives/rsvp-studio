-- RSVP Studio — payments without PayMongo (Dec 2026). ADDITIVE, safe to re-run.
-- Run on LIVE before the code that uses it is pushed. Needs payments.sql.
--
-- PayMongo turned off live keys for Individual accounts, so checkout is now our own
-- page (/pay/:id) with two ways to pay:
--   • Card or PayPal — PayPal Orders API, captured server-side (api/_lib/paypal.ts).
--   • GCash, Maya or a bank app — scan our QR Ph code, then send the reference number.
--     The payment waits in `reviewing` until the studio confirms it (Studio → Overview).
--
--   1. status gains 'reviewing' (customer says they paid by QR; not confirmed yet).
--   2. provider: 'paymongo' (old rows) · 'paypal' · 'manual'. provider_ref: the PayPal
--      order id, or the reference number the customer typed.
--   3. return_urls: where /pay sends them after — { success, cancel, back }.
--   4. claimed_at: when the customer said they paid (for "waiting 3h" in Studio).

do $$
declare r record;
begin
  for r in
    select conname from pg_constraint
    where conrelid = 'payments'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table payments drop constraint %I', r.conname);
  end loop;
end $$;
alter table payments add constraint payments_status_check
  check (status in ('pending', 'reviewing', 'paid', 'failed', 'expired'));

alter table payments add column if not exists provider text;
alter table payments add column if not exists provider_ref text;
alter table payments add column if not exists return_urls jsonb;
alter table payments add column if not exists claimed_at timestamptz;

update payments set provider = 'paymongo' where provider is null and checkout_session_id is not null;

create index if not exists payments_reviewing_idx on payments (claimed_at) where status = 'reviewing';

-- Check
select status, provider, count(*) from payments group by 1, 2 order by 1, 2;
