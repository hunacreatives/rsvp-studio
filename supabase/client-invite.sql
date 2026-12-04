-- RSVP Studio — "Set up a client" (Dec 2026). ADDITIVE, safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy) BEFORE pushing the code that reads these columns.
--   Studio → New project takes the client's name and email. Nothing goes to the client then: the
--   studio builds their site, then presses "Send their invite" (api/notify.ts, kind client_invite),
--   which makes their account if they don't have one, makes them the project's owner, and emails
--   a one-time link that signs them in and asks only for a password.
alter table events add column if not exists client_name text;
alter table events add column if not exists client_email text;
alter table events add column if not exists client_invited_at timestamptz;

alter table events drop constraint if exists events_client_email_check;
alter table events add constraint events_client_email_check
  check (client_email is null or client_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

-- Check: three columns.
select column_name from information_schema.columns
where table_name = 'events' and column_name in ('client_name', 'client_email', 'client_invited_at')
order by column_name;
