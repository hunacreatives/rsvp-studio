-- RSVP Studio — the Instagram account the homepage's "Follow Along on Instagram" strip reads from,
-- connected in Studio → Website → Instagram (api/_lib/instagram.ts). ADDITIVE, safe to re-run.
-- Run on LIVE before pushing the code that reads it.
--
-- One row (id = 1). It holds the account's access token, so nobody reads or writes it from the
-- browser: no policies, only the service role (the API) can touch it.

create table if not exists instagram_connection (
  id int primary key default 1 check (id = 1),
  ig_user_id text not null,
  username text not null,
  access_token text not null,
  expires_at timestamptz not null,                 -- Instagram's long-lived token: 60 days, renewed by the API
  refreshed_at timestamptz not null default now(), -- last time the token was renewed
  connected_by uuid references auth.users (id) on delete set null,
  connected_at timestamptz not null default now(),
  last_error text,                                 -- the last thing Instagram refused, shown in Studio
  last_error_at timestamptz
);

alter table instagram_connection enable row level security;
revoke all on instagram_connection from anon, authenticated;

-- Check (should say 0 rows until someone presses Connect):
select username, expires_at, refreshed_at, connected_at, last_error from instagram_connection;
