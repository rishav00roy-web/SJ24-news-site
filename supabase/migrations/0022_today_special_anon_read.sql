-- Fix for 0021: anon can't run staff_role(), so the public read policy failed for logged-out readers.
-- Readers (anon) get a plain live_at check; signed-in users keep the staff check. No drop or revoke.
alter policy "live specials are public" on public.today_special to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'today_special' and policyname = 'readers see live specials') then
    create policy "readers see live specials" on public.today_special
      for select to anon using (live_at <= now());
  end if;
end $$;
