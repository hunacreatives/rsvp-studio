-- RSVP Studio: Bunot events customers make themselves count as done once they're live (Dec 12 2026).
-- Safe to re-run. Run on LIVE (ubonzkfflxqwcwlbemmy). No code change needed.
--
-- Every event starts as project_status 'in_progress' (the studio-project default), so the Bunot party
-- invites customers publish themselves sat in Studio → Overview's active projects and showed
-- "in progress" in Studio → Support. Now a DIY event (managed_by_studio = false) with a Bunot exchange
-- is 'completed' while its site is published, and back to 'in_progress' if it's taken offline.
-- (events_touch() fills in completed_at and progress 100 on the way to 'completed'.)

create or replace function bunot_event_status(p_event uuid)
returns void language sql security definer set search_path = public as $$
  update events e
     set project_status = case when ws.published_at is not null then 'completed' else 'in_progress' end,
         completed_at = case when ws.published_at is not null then e.completed_at end
    from wedding_sites ws
   where e.id = p_event and ws.event_id = e.id
     and not coalesce(e.managed_by_studio, false)
     and exists (select 1 from bunot_groups g where g.event_id = e.id)
     and e.project_status is distinct from (case when ws.published_at is not null then 'completed' else 'in_progress' end);
$$;
revoke all on function bunot_event_status(uuid) from public, anon, authenticated;

-- when the site goes live (or offline)
create or replace function wedding_sites_bunot_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform bunot_event_status(new.event_id);
  return null;
end;
$$;
drop trigger if exists on_wedding_sites_bunot_status on wedding_sites;
create trigger on_wedding_sites_bunot_status after insert or update of published_at on wedding_sites
  for each row execute function wedding_sites_bunot_status();

-- when an exchange is linked to an invite that's already live
create or replace function bunot_groups_event_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.event_id is not null then perform bunot_event_status(new.event_id); end if;
  return null;
end;
$$;
drop trigger if exists on_bunot_groups_event_status on bunot_groups;
create trigger on_bunot_groups_event_status after insert or update of event_id on bunot_groups
  for each row execute function bunot_groups_event_status();

-- One-off: Bloq Residences Christmas Party was flagged as a studio project on Dec 12 so it could
-- publish past the one-free-site limit. It's live now (later edits aren't limited), so it goes back
-- to being Francis's own DIY site: Live on the dashboard, no "In progress" / next step.
update events set managed_by_studio = false where id = '84fcfe5a-7382-4c9f-9a68-f095c68f25ab';

-- Everything already out there.
select bunot_event_status(event_id) from bunot_groups where event_id is not null;

-- Check: Bunot DIY events by status. Expect completed = the live ones, none 'in_progress' that are live.
select (ws.published_at is not null) as live, e.project_status, count(*)
  from bunot_groups g join events e on e.id = g.event_id join wedding_sites ws on ws.event_id = e.id
 where not e.managed_by_studio and e.deleted_at is null
 group by 1, 2 order by 1, 2;
