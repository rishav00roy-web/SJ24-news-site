-- Today's Special: one short staff-written piece per day (India time) on what is special about the day.
-- Editors and admins write it on /newsroom/today; everyone reads it on /today and the home page.
-- body is the desk's one box: first line is the title, the rest is the text. body_en is its machine translation.
-- Safe to run more than once. No drop or revoke, so the Supabase connector can apply it.

create table if not exists public.today_special (
  day date primary key,
  body text not null check (length(body) between 1 and 20000),
  body_en text,
  live_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index if not exists today_special_live_at on public.today_special (live_at);
alter table public.today_special enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'today_special' and policyname = 'live specials are public') then
    create policy "live specials are public" on public.today_special
      for select to anon, authenticated
      using (live_at <= now() or (select public.staff_role()) in ('admin', 'editor'));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'today_special' and policyname = 'editors add specials') then
    create policy "editors add specials" on public.today_special
      for insert to authenticated
      with check ((select public.staff_role()) in ('admin', 'editor'));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'today_special' and policyname = 'editors change specials') then
    create policy "editors change specials" on public.today_special
      for update to authenticated
      using ((select public.staff_role()) in ('admin', 'editor'))
      with check ((select public.staff_role()) in ('admin', 'editor'));
  end if;
end $$;

grant select on public.today_special to anon, authenticated;
grant insert, update on public.today_special to authenticated;
