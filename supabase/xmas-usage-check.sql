-- Read-only (Dec 14 2026): which invites use the three live Christmas designs before they're redesigned.
-- Run on LIVE (ubonzkfflxqwcwlbemmy).
select
  coalesce(s.published_presentation->>'activeTemplateId', s.draft_presentation->>'activeTemplateId') as design,
  s.slug,
  s.published_at is not null as published,
  s.published_at,
  e.event_date,
  s.updated_at
from wedding_sites s
join events e on e.id = s.event_id
where coalesce(s.published_presentation->>'activeTemplateId', s.draft_presentation->>'activeTemplateId') like 'xmas-%'
order by published desc, s.updated_at desc;
