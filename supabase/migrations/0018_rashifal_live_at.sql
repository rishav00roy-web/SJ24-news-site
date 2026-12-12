-- Scheduled Rashifal: each day's Rashifal goes live at a set time (India time).
-- Safe to run more than once. No drop or revoke.
alter table public.rashifal add column if not exists live_at timestamptz;
update public.rashifal set live_at = (day::timestamp at time zone 'Asia/Kolkata') where live_at is null;
alter table public.rashifal alter column live_at set default now();
alter table public.rashifal alter column live_at set not null;
create index if not exists rashifal_live_at on public.rashifal (live_at);
