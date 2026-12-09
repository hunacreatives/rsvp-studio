-- Retire Capiz (Dec 10 2026): out of the gallery for good.
-- 'retired' = existing sites on Capiz keep rendering, never offered again.

-- 1. Preview: current row + any sites using Capiz
select id, label, tier, status, sort from templates where id = 'capiz';

select ws.slug, ws.draft_presentation->>'activeTemplateId' as draft_tpl,
       ws.published_presentation->>'activeTemplateId' as live_tpl
from wedding_sites ws
where ws.draft_presentation->>'activeTemplateId' = 'capiz'
   or ws.published_presentation->>'activeTemplateId' = 'capiz';

-- 2. Retire
update templates set status = 'retired', updated_at = now() where id = 'capiz';

-- 3. Check
select id, status from templates where id = 'capiz';
