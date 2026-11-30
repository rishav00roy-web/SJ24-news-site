-- Reader accounts. Run after 0009. Safe to run more than once.
--
-- People who sign up to keep reading get a "reader" account: they can read
-- every story but are never approved, so the newsroom stays shut to them, and
-- they don't land in the admins' approval queue. Only someone who signs up on
-- the newsroom's own sign-in page asks to join the newsroom.

alter table public.profiles add column if not exists newsroom_request boolean not null default false;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('admin', 'editor', 'reporter', 'member', 'reader'));

-- A reader is never approved: approval is what opens the newsroom.
alter table public.profiles drop constraint if exists profiles_reader_not_approved;
alter table public.profiles
  add constraint profiles_reader_not_approved check (role <> 'reader' or not approved);

-- Accounts already waiting before readers existed asked for the newsroom.
update public.profiles set newsroom_request = true where not approved and role <> 'reader' and not newsroom_request;

-- First account: approved admin. Everyone after: a reader, who has asked to
-- join the newsroom only if they signed up on its sign-in page.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare first_user boolean;
begin
  first_user := not exists (select 1 from public.profiles where role = 'admin');
  insert into public.profiles (id, full_name, role, approved, newsroom_request)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    case when first_user then 'admin' else 'reader' end,
    first_user,
    not first_user and coalesce(new.raw_user_meta_data ->> 'newsroom', '') = 'true'
  );
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Admins can also turn someone back into a reader. Any decision by an admin
-- answers the newsroom request.
create or replace function public.admin_set_member(target uuid, new_role text, new_approved boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can manage members';
  end if;
  if new_role not in ('admin', 'editor', 'reporter', 'member', 'reader') then
    raise exception 'Unknown role';
  end if;
  if target = (select auth.uid()) and (new_role <> 'admin' or not new_approved) then
    raise exception 'You can''t remove your own admin access';
  end if;
  update public.profiles
    set role = new_role,
        approved = case when new_role = 'admin' then true when new_role = 'reader' then false else new_approved end,
        newsroom_request = false
    where id = target;
end;
$$;
revoke execute on function public.admin_set_member(uuid, text, boolean) from public, anon;
grant execute on function public.admin_set_member(uuid, text, boolean) to authenticated;
