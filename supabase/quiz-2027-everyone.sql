-- The 2027 map: put on it everybody who finished the quiz before the page did that by itself (December 28, 2026).
-- Run it ONCE, AFTER the new page is live. A second run adds nothing.
-- For them we only counted which character they got ("is:the-name"), so that is all that goes on: no country (XX), no answers.
-- Nobody is changed or deleted. When one of them comes back on their own phone, their real place takes over from one of these.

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
  where not exists (select 1 from quiz2027_people where country = 'XX')
  order by random() limit (select n from room)
  returning 1
)
select (select coalesce(sum(n), 0) from quiz2027_counts where event = 'finish') as finished,
  (select count(*) from quiz2027_people) as on_the_map_before,
  (select count(*) from added) as added_now,
  (select count(*) from quiz2027_people) + (select count(*) from added) as on_the_map_now;
