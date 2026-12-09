-- RSVP Studio — Bunot: clear the copies organizers abandoned when they started over (Dec 9 2026).
-- ONE-OFF, run on LIVE (ubonzkfflxqwcwlbemmy) once, after bunot-restart-fixes.sql.
--
-- 4 organizers made the same exchange 2–4 times (see bunot-restart-fixes.sql for why). Each one
-- kept using its newest copy. This deletes the copies they left behind and points the party
-- invite at the copy in use (the invite had stayed on a dead copy for two of them). Invites/events
-- are never deleted. Each target is checked first: if anyone joined or opened a paper since the
-- Dec 9 snapshot, nothing runs.
--
--   Christmas party        keep y3p4z2z (6/6 opened)   delete rvfd5zf, a7efthe, sgns38a   invite christmas-party-2 → y3p4z2z
--   CHRISTMAS 2026         keep py6v73a (17/17 opened) delete vgyrpwc, 8nq9smy            invite christmas-2026    → py6v73a
--   NEW YEAR EXCHANGE GIFT keep 7ru32vj (8/8, invite)  delete mefgmsy (empty)
--   Night life n things    keep 9vjst6s (8 RSVPs)      delete 27pknsw (empty)

-- The SQL editor runs this whole script as one transaction: a failed check undoes everything.

create temp table dedupe_target (id uuid primary key, people int, opened int) on commit drop;
insert into dedupe_target values
  ('f5199a27-49ba-4ca7-9e59-ccd5afcdf1e5', 5, 0),  -- rvfd5zf  Christmas party (holds the invite)
  ('72cfa248-7b6e-4528-a288-d35de2bc441f', 5, 2),  -- a7efthe  Christmas party
  ('2cc90348-2eec-46a3-9d48-81a15b9bfaa3', 6, 0),  -- sgns38a  Christmas party
  ('880d7878-52bc-4059-97b8-8e3a537a3aea', 5, 0),  -- vgyrpwc  CHRISTMAS 2026 (holds the live invite)
  ('759d8285-2c86-4a6f-8ddb-d010389bc8c1', 9, 6),  -- 8nq9smy  CHRISTMAS 2026
  ('771484dc-c6e4-481d-b067-3783a2583c62', 0, 0),  -- mefgmsy  NEW YEAR EXCHANGE GIFT
  ('c18efd1c-a274-47d3-a4e6-7316f89735bd', 0, 0);  -- 27pknsw  Night life n things

do $$
declare changed int;
begin
  select count(*) into changed
    from dedupe_target t
    left join bunot_groups g on g.id = t.id
   where g.id is null
      or (select count(*) from bunot_people p where p.group_id = t.id) <> t.people
      or (select count(*) from bunot_people p join bunot_secrets s on s.person_id = p.id
           where p.group_id = t.id and s.claimed_at is not null) <> t.opened;
  if changed > 0 then
    raise exception 'DEDUPE_STOPPED: % exchange(s) changed since the Dec 9 snapshot. Nothing was deleted.', changed;
  end if;
  -- the copies in use must still be there, with no invite of their own
  if (select count(*) from bunot_groups where event_id is null and id in
       ('c2a4eafa-513f-4cd8-8ee0-500b611d7570', '96641c51-9f95-4885-b452-0330a17b05b3')) <> 2 then
    raise exception 'DEDUPE_STOPPED: a kept exchange is gone or already has an invite. Nothing was deleted.';
  end if;
end $$;

delete from bunot_groups where id in (select id from dedupe_target);

update bunot_groups set event_id = 'c407aa37-98d2-4737-8698-e92263e9af4e', updated_at = now()
 where id = 'c2a4eafa-513f-4cd8-8ee0-500b611d7570';  -- Christmas party: y3p4z2z gets its invite
update bunot_groups set event_id = '173badf9-5550-4cf9-8fad-4df737df1cdc', updated_at = now()
 where id = '96641c51-9f95-4885-b452-0330a17b05b3';  -- CHRISTMAS 2026: py6v73a gets its live invite

-- check: 0|2  (no targets left | both invites on the copies in use)
select (select count(*) from bunot_groups where id in (select id from dedupe_target)),
       (select count(*) from bunot_groups where (id, event_id) in
          (('c2a4eafa-513f-4cd8-8ee0-500b611d7570'::uuid, 'c407aa37-98d2-4737-8698-e92263e9af4e'::uuid),
           ('96641c51-9f95-4885-b452-0330a17b05b3'::uuid, '173badf9-5550-4cf9-8fad-4df737df1cdc'::uuid)));
