-- Name and enforce the stages that were only implied.
--
-- Accounts
--   * is_admin() also requires an approved account (staff_role() already did),
--     and an admin can no longer be marked unapproved.
--   * The two overlapping update rules on profiles become one (same access).
--
-- Stories
--   * Status moves are checked: draft <-> review; draft or review -> published;
--     published -> draft or archived; archived -> draft; any unpublished story
--     -> archived (a spiked story). Only editors and admins get past review:
--     row security already stops reporters.
--   * The editor's note is cleared when a story is resubmitted or published.
--   * Publishing without a time stamps it now. Taking a story back to draft
--     drops its old publish time, so publishing again gives it a fresh one.
--   * Only a published story can be the homepage lead, and only one at a time:
--     choosing a new lead replaces the old one.
--   * Reporters can't set the editor-only fields: note, lead, priority and
--     publish time.
--   * updated_at changes only when something readers see changes, so status
--     moves and lead/priority changes don't show "Updated" on the site.
--   * status_changed_at records when a story last changed stage (for the
--     dashboard's review queue).
--   * stage(story) names every stage, including those the status column
--     can't: draft, sent_back, review, scheduled, live, archived.
--   * Fixes the "Updated" time that 0005 gave the first ten stories.

-- Accounts -------------------------------------------------------------------

do $$
begin
  if exists (select 1 from public.profiles where role = 'admin' and not approved) then
    raise exception 'An admin account is marked unapproved. Approve it or change its role, then run this again.';
  end if;
end $$;

alter table public.profiles
  add constraint profiles_admin_is_approved check (role <> 'admin' or approved);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and approved
  );
$$;

-- Same access as before (your own name; admins any name), as one rule.
-- Role and approval still change only through admin_set_member().
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Admins can update any profile" on public.profiles;
create policy "People edit their own profile; admins edit anyone's"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- Server jobs using the service key (for example a future press-release
-- import) write stories too, and the story rules below ask for the role.
grant execute on function public.staff_role() to service_role;

-- Stories: tidy existing rows before the new rules switch on -------------------

-- The old trigger stamped updated_at on every write. Remove it first so this
-- tidy-up doesn't count as an edit.
drop trigger if exists stories_touch on public.stories;
drop function if exists public.touch_story();

-- 0005 loaded the first stories with updated_at = load time, which the site
-- showed as "Updated". Stories never edited since they were added get their
-- publish time instead.
update public.stories
  set updated_at = coalesce(published_at, created_at)
  where updated_at - created_at < interval '1 minute';

-- One lead, and only a published one.
update public.stories set lead = false where lead and status <> 'published';
update public.stories set lead = false
  where lead
    and id <> (select id from public.stories where lead order by published_at desc nulls last limit 1);

alter table public.stories add column status_changed_at timestamptz;
update public.stories set status_changed_at = coalesce(published_at, created_at);
alter table public.stories
  alter column status_changed_at set default now(),
  alter column status_changed_at set not null;

-- Stories: the rules ------------------------------------------------------------

create or replace function public.story_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- The writer's newsroom role. Null for the SQL editor and the service key:
  -- they skip the reporter limits but still follow the allowed moves.
  who text := public.staff_role();
begin
  -- Fields only editors set.
  if who = 'reporter' then
    if tg_op = 'INSERT' then
      new.editor_note := null;
      new.lead := false;
      new.priority := null;
      new.published_at := null;
    else
      new.editor_note := old.editor_note;
      new.lead := old.lead;
      new.priority := old.priority;
      new.published_at := old.published_at;
    end if;
  end if;

  if tg_op = 'INSERT' then
    new.status_changed_at := now();
  elsif new.status is distinct from old.status then
    if not (
         (old.status = 'draft'     and new.status in ('review', 'published', 'archived'))
      or (old.status = 'review'    and new.status in ('draft', 'published', 'archived'))
      or (old.status = 'published' and new.status in ('draft', 'archived'))
      or (old.status = 'archived'  and new.status = 'draft')
    ) then
      raise exception 'A story can''t go from % to %.', old.status, new.status
        using errcode = '23514',
              hint = 'Allowed: draft <-> review, draft or review -> published, published -> draft or archived, archived -> draft, and any unpublished story -> archived.';
    end if;
    new.status_changed_at := now();
    -- Back to draft from the site: forget the old publish time.
    if new.status = 'draft' and old.status in ('published', 'archived') then
      new.published_at := null;
    end if;
    -- Resubmitted or published: the editor's note has been dealt with.
    if new.status in ('review', 'published') then
      new.editor_note := null;
    end if;
  else
    new.status_changed_at := old.status_changed_at;
  end if;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;

  -- The homepage lead is a published story, and there is one at a time.
  if new.status <> 'published' then
    new.lead := false;
  end if;
  if new.lead and (tg_op = 'INSERT' or not old.lead) then
    update public.stories set lead = false where lead and id <> new.id;
  end if;

  -- "Updated" on the site means readers would see a difference.
  if tg_op = 'UPDATE' then
    if (new.slug, new.kind, new.category, new.district, new.headline_en, new.headline_as,
        new.subheadline_en, new.subheadline_as, new.body, new.byline, new.sources, new.tags,
        new.youtube_id, new.youtube_channel, new.correction_en, new.correction_as)
       is distinct from
       (old.slug, old.kind, old.category, old.district, old.headline_en, old.headline_as,
        old.subheadline_en, old.subheadline_as, old.body, old.byline, old.sources, old.tags,
        old.youtube_id, old.youtube_channel, old.correction_en, old.correction_as) then
      new.updated_at := now();
    else
      new.updated_at := old.updated_at;
    end if;
  end if;

  return new;
end;
$$;
-- Only ever run by the trigger.
revoke execute on function public.story_lifecycle() from public, anon, authenticated;

create trigger stories_lifecycle
  before insert or update on public.stories
  for each row execute function public.story_lifecycle();

-- Backstop for two editors choosing different leads at the same moment.
create unique index stories_one_lead on public.stories ((true)) where lead;

-- Every stage by name, for the dashboard: select=*,stage
create or replace function public.stage(s public.stories)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when s.status = 'draft' and s.editor_note is not null then 'sent_back'
    when s.status = 'published' and s.published_at > now() then 'scheduled'
    when s.status = 'published' then 'live'
    else s.status
  end;
$$;
revoke execute on function public.stage(public.stories) from public, anon;
grant execute on function public.stage(public.stories) to authenticated, service_role;
