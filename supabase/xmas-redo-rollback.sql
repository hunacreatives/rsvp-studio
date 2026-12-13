-- Dec 14 2026: take the five redone Christmas designs out of the gallery while they're reworked, and put the
-- three originals back. Hidden designs still render every invite already made with them. Safe to re-run.
-- Run on LIVE (ubonzkfflxqwcwlbemmy).

update templates set status = 'hidden', updated_at = now()
where id in ('xmas-office', 'xmas-nochebuena', 'xmas-stage', 'xmas-videoke', 'xmas-medianoche');

update templates set status = 'listed', label = 'Office desk', updated_at = now() where id = 'xmas-desk';
update templates set status = 'listed', label = 'The gift table', updated_at = now() where id = 'xmas-table';
update templates set status = 'listed', label = 'Raffle night', updated_at = now() where id = 'xmas-raffle';

-- Check: the three originals listed, the five new ones hidden
select id, label, status, sort from templates where id like 'xmas-%' order by status, sort;
