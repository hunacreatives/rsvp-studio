-- Free sites: guest confirmation emails for the first 50 guests (Dec 9 2026).
-- Run on LIVE (project ubonzkfflxqwcwlbemmy) BEFORE pushing the code that uses it.
--
-- Each reply remembers its confirmation: 'sent', or 'held' (a free site past its 50).
-- Held guests still have their RSVP saved; the host is told, and going Premium sends
-- every held confirmation (api/_lib/held-confirmations.ts). Premium is never held.
-- The count is per site, so one busy site never affects another.

alter table rsvps add column if not exists confirmation text
  check (confirmation is null or confirmation in ('sent', 'held'));

-- Replies already in: everyone a guest left an email for counts as sent.
update rsvps set confirmation = 'sent'
where confirmation is null and email is not null and added_by_host = false;

create index if not exists rsvps_event_confirmation_idx on rsvps (event_id, confirmation) where confirmation is not null;

-- Sent or held? Locks per event, so two replies at once can't both take the 50th.
create or replace function claim_guest_confirmation(p_event uuid, p_rsvp uuid, p_premium boolean, p_free_limit int)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare used int; ok boolean;
begin
  perform pg_advisory_xact_lock(hashtext('guest_confirmation:' || p_event::text));
  if p_premium then
    ok := true;
  else
    select count(*) into used from rsvps where event_id = p_event and confirmation = 'sent' and id <> p_rsvp;
    ok := used < p_free_limit;
  end if;
  update rsvps set confirmation = case when ok then 'sent' else 'held' end where id = p_rsvp and event_id = p_event;
  return ok;
end;
$$;
revoke all on function claim_guest_confirmation(uuid, uuid, boolean, int) from public, anon, authenticated;
grant execute on function claim_guest_confirmation(uuid, uuid, boolean, int) to service_role;

-- Check: should be true, true
select to_regprocedure('claim_guest_confirmation(uuid,uuid,boolean,int)') is not null as fn_ok,
       exists (select 1 from information_schema.columns where table_name = 'rsvps' and column_name = 'confirmation') as col_ok;
