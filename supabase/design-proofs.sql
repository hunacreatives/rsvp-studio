-- RSVP Studio — Design proofs (Dec 23 2026). ADDITIVE, safe to re-run.
-- Needs client-dashboard-schema.sql (can_access_event, is_staff).
--
-- A design proof is a link to a draft the studio wants the client to look at, e.g. the save the
-- date review page with both directions ("Save the Date · Round 1"). The studio adds them in
-- Studio → the project → Design proofs. A new proof is Studio only (shared_at null): the client
-- can't read it until the studio presses "Show to client"; emailing them is a separate step.

create table if not exists project_proofs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  -- a page the client can open: https only (never a localhost preview)
  url text not null check (url ~ '^https://[^\s]+$' and char_length(url) <= 2000),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);
-- when the studio showed it to the client; null = Studio only
alter table project_proofs add column if not exists shared_at timestamptz;
create index if not exists project_proofs_event_idx on project_proofs (event_id, created_at desc);

alter table project_proofs enable row level security;
drop policy if exists "proofs_select" on project_proofs;
create policy "proofs_select" on project_proofs
  for select using (is_staff() or (shared_at is not null and can_access_event(event_id)));
drop policy if exists "proofs_staff_write" on project_proofs;
create policy "proofs_staff_write" on project_proofs
  for all using (is_staff()) with check (is_staff());
