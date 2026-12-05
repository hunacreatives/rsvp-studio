-- Bunot: linking an exchange to an invite the host already made (Dec 2026).
-- Run after supabase/bunot.sql (and bunot-clear-flag.sql, bunot-reset-fix.sql). Safe to re-run.
--
-- 1. bunot_set_event: an invite belongs to one exchange. Linking an invite another of your
--    exchanges already uses is refused (BUNOT_EVENT_TAKEN) instead of leaving two exchanges
--    fighting over the same RSVPs.
-- 2. bunot_rsvp: an RSVP adds the guest only when
--      - the exchange joins by RSVP (a pasted-names exchange can have a party invite too; its
--        RSVPs are for the party, the names stay as the organizer typed them), and
--      - the live invite is one of the Christmas designs (xmas-*), the only ones that show the
--        exchange and the "Count me in" box. Switch the design away and nobody joins unasked.
--    Saying no later still takes someone out, whatever the design.

create or replace function bunot_set_event(p_group uuid, p_event uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform bunot_assert_owner(p_group);
  if p_event is not null and not exists (select 1 from events where id = p_event and owner_id = auth.uid()) then
    raise exception 'BUNOT_NOT_YOURS';
  end if;
  if p_event is not null and exists (select 1 from bunot_groups where event_id = p_event and id <> p_group) then
    raise exception 'BUNOT_EVENT_TAKEN';
  end if;
  update bunot_groups set event_id = p_event, updated_at = now() where id = p_group;
end;
$$;
grant execute on function bunot_set_event(uuid, uuid) to authenticated;

create or replace function bunot_rsvp(p_event uuid, p_rsvp uuid, p_name text, p_join boolean) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  g bunot_groups;
  pid uuid;
begin
  select * into g from bunot_groups where event_id = p_event order by created_at desc limit 1;
  if g.id is null or p_rsvp is null or g.join_mode <> 'rsvp' then return null; end if;
  select id into pid from bunot_people where group_id = g.id and rsvp_id = p_rsvp;
  if p_join then
    if pid is null then
      -- only the Christmas designs ask "Count me in": on any other design, nobody joins unasked
      if not exists (select 1 from wedding_sites w where w.event_id = p_event
                       and coalesce(w.published_presentation->>'activeTemplateId', '') like 'xmas-%') then
        return null;
      end if;
      begin
        pid := bunot_insert_person(g.id, coalesce(nullif(trim(p_name), ''), 'Guest'), null, p_rsvp);
      exception when others then
        return null; -- full (300): the reply still stands
      end;
      if g.drawn_at is not null and bunot_is_monito(g) and not bunot_frozen(g) then
        begin
          perform bunot_splice_in(pid);
        exception when others then
          null; -- waits for the organizer
        end;
      end if;
    else
      update bunot_people set name = left(coalesce(nullif(trim(p_name), ''), name), 60), left_at = null where id = pid;
    end if;
    update bunot_groups set updated_at = now() where id = g.id;
    return jsonb_build_object('token', (select token from bunot_secrets where person_id = pid), 'kind', g.kind);
  end if;
  if pid is not null then
    if g.drawn_at is not null and bunot_is_monito(g) and (select receiver_id from bunot_secrets where person_id = pid) is not null then
      if bunot_frozen(g) or (select count(*) from bunot_people where group_id = g.id) <= 3 then
        update bunot_people set left_at = coalesce(left_at, now()) where id = pid;
      else
        begin
          perform bunot_splice_out(pid);
          delete from bunot_people where id = pid;
        exception when others then
          update bunot_people set left_at = coalesce(left_at, now()) where id = pid;
        end;
      end if;
    else
      delete from bunot_people where id = pid;
    end if;
    update bunot_groups set updated_at = now() where id = g.id;
  end if;
  return null;
end;
$$;
revoke execute on function bunot_rsvp(uuid, uuid, text, boolean) from public, anon, authenticated;
grant execute on function bunot_rsvp(uuid, uuid, text, boolean) to service_role;

-- Check:
--   select proname from pg_proc where proname in ('bunot_set_event', 'bunot_rsvp');  -- 2 rows
