-- The 2027 map: add the people who finished but are not on it (December 28, 2026, afternoon).
-- Run it ONCE, AFTER the new page is live. It never puts more people on the map than people who finished.
-- They finished on a phone that already had somebody on the map, or their internet dropped. We only counted which character they got
-- ("is:the-name"), so that is all that goes on: no country (XX), no answers. Nobody is changed or deleted.
-- Do not run it again later: people who said they are under 18 are taken off the map on purpose, and this would fill their places.

with names(slug, name) as (values
  ('calm-one', 'Calm One'),
  ('rested-one', 'Rested One'),
  ('healthy-one', 'Healthy One'),
  ('gardener', 'Gardener'),
  ('runner', 'Runner'),
  ('brave-one', 'Brave One'),
  ('one-who-speaks-up', 'One Who Speaks Up'),
  ('confident-one', 'Confident One'),
  ('famous-one', 'Famous One'),
  ('boss', 'Boss'),
  ('fun-one', 'Fun One'),
  ('happy-one', 'Happy One'),
  ('dancer', 'Dancer'),
  ('traveler', 'Traveler'),
  ('free-one', 'Free One'),
  ('one-in-love', 'One in Love'),
  ('kind-one', 'Kind One'),
  ('good-friend', 'Good Friend'),
  ('cook', 'Cook'),
  ('lucky-one', 'Lucky One'),
  ('rich-one', 'Rich One'),
  ('learner', 'Learner'),
  ('focused-one', 'Focused One'),
  ('early-one', 'Early One'),
  ('creative-one', 'Creative One'),
  ('offline-one', 'Offline One'),
  ('one-who-says-no', 'One Who Says No')
), got as (
  select n.name, coalesce((select sum(c.n) from quiz2027_counts c where c.event = left('is:' || n.slug, 20)), 0)
    - (select count(*) from quiz2027_people p where p.me = n.name) as missing
  from names n
), room as (
  -- never more people on the map than people who finished
  select greatest(0, coalesce((select sum(n) from quiz2027_counts where event = 'finish'), 0) - (select count(*) from quiz2027_people)) as n
), added as (
  insert into quiz2027_people (country, me, pool)
  select 'XX', g.name, 'none' from got g cross join lateral generate_series(1, greatest(0, g.missing)::int)
  order by random() limit (select n from room)
  returning 1
)
select (select coalesce(sum(n), 0) from quiz2027_counts where event = 'finish') as finished,
  (select count(*) from quiz2027_people) as on_the_map_before,
  (select count(*) from added) as added_now,
  (select count(*) from quiz2027_people) + (select count(*) from added) as on_the_map_now;
