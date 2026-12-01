-- Let a signed-in reader ask to join the newsroom. Run after 0012. Safe to run more than once.
--
-- Readers (anyone who signed up on a story, including with Google) can only
-- change their own name, so this function flips newsroom_request for the
-- caller. The admin then sees them on the Members page and picks a role.
-- An approved account is already in the newsroom, so nothing changes for it.

create or replace function public.request_newsroom()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
    set newsroom_request = true
    where id = (select auth.uid()) and not approved;
end;
$$;
revoke execute on function public.request_newsroom() from public, anon;
grant execute on function public.request_newsroom() to authenticated;
