-- Newsroom details: contact details from people who ask to join the
-- newsroom. Run after 0013. No drop or revoke statements, so it can be
-- applied with the Supabase connector. Safe to run more than once.
--
-- Kept in their own table, not on profiles: approved members can read
-- profiles (that's how names show in the newsroom), so phone numbers there
-- would reach other members. Here only the person and admins can read them.
-- No government ID (Aadhaar or other) is collected.

create table if not exists public.newsroom_details (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null check (phone ~ '^\+91[6-9][0-9]{9}$'),
  address_line text not null check (char_length(btrim(address_line)) between 3 and 200),
  city text not null check (char_length(btrim(city)) between 2 and 80),
  district text not null check (district ~ '^[a-z-]{3,40}$'),
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  requested_role text not null check (requested_role in ('reporter', 'editor')),
  beat text check (beat is null or char_length(beat) <= 120),
  updated_at timestamptz not null default now()
);

-- Row security decides who sees what. With it on and no policy for them,
-- logged-out visitors and other members get nothing.
alter table public.newsroom_details enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'newsroom_details' and policyname = 'Own details or admin: read') then
    create policy "Own details or admin: read" on public.newsroom_details
      for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where tablename = 'newsroom_details' and policyname = 'Admins correct details') then
    create policy "Admins correct details" on public.newsroom_details
      for update to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;

-- People save their own details here; it also asks to join the newsroom.
create or replace function public.submit_newsroom_details(
  p_phone text, p_address_line text, p_city text, p_district text,
  p_pincode text, p_requested_role text, p_beat text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if me is null then
    raise exception 'Sign in first';
  end if;
  -- Accept 10 digits, or 91 + 10 digits; store as +91XXXXXXXXXX.
  if length(digits) = 12 and left(digits, 2) = '91' then digits := right(digits, 10); end if;
  insert into public.newsroom_details as d
    (user_id, phone, address_line, city, district, pincode, requested_role, beat, updated_at)
  values (me, '+91' || digits, btrim(p_address_line), btrim(p_city), p_district, btrim(p_pincode),
          p_requested_role, nullif(btrim(coalesce(p_beat, '')), ''), now())
  on conflict (user_id) do update set
    phone = excluded.phone, address_line = excluded.address_line, city = excluded.city,
    district = excluded.district, pincode = excluded.pincode,
    requested_role = excluded.requested_role, beat = excluded.beat, updated_at = now();
  -- Someone already in the newsroom just updates their details.
  update public.profiles set newsroom_request = true where id = me and not approved;
end;
$$;
grant execute on function public.submit_newsroom_details(text, text, text, text, text, text, text) to authenticated;
