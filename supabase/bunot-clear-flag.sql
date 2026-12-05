-- RSVP Studio — Bunot: let the organizer dismiss a "someone else opened my name" flag that was a
-- false alarm (no reset, no new pick). ADDITIVE, safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy).
create or replace function bunot_clear_flag(p_person uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform bunot_assert_owner((select group_id from bunot_people where id = p_person));
  update bunot_secrets set flagged_at = null where person_id = p_person;
end;
$$;
grant execute on function bunot_clear_flag(uuid) to authenticated;

-- Check: should print 1
select count(*) from pg_proc where proname = 'bunot_clear_flag';
