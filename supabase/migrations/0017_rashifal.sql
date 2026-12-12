-- Daily Rashifal (horoscope), in Assamese. One row per day (India time).
-- Editors and admins write it on /newsroom/rashifal; everyone can read it on /rashifal.
-- Safe to run more than once. No drop or revoke, so the Supabase connector can apply it.

create table if not exists public.rashifal (
  day date primary key,
  -- Twelve texts, in sign order: Aries (মেষ) first, Pisces (মীন) last.
  signs jsonb not null check (jsonb_typeof(signs) = 'array' and jsonb_array_length(signs) = 12),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.rashifal enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'rashifal' and policyname = 'rashifal is public') then
    create policy "rashifal is public" on public.rashifal
      for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'rashifal' and policyname = 'editors add rashifal') then
    create policy "editors add rashifal" on public.rashifal
      for insert to authenticated
      with check ((select public.staff_role()) in ('admin', 'editor'));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'rashifal' and policyname = 'editors change rashifal') then
    create policy "editors change rashifal" on public.rashifal
      for update to authenticated
      using ((select public.staff_role()) in ('admin', 'editor'))
      with check ((select public.staff_role()) in ('admin', 'editor'));
  end if;
end $$;

grant select on public.rashifal to anon, authenticated;
grant insert, update on public.rashifal to authenticated;
