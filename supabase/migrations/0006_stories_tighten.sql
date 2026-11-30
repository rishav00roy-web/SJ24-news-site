-- Two fixes after 0005, found by checking the live project.
--
-- 1. Supabase grants every new table to anon and authenticated by default,
--    which overrode 0005's column list: logged-out readers could select
--    editor_note and author_id on published stories. Start anon from nothing
--    and give back only the columns the public site needs.
-- 2. One permissive policy per action instead of two (the performance advisor
--    flags overlapping ones). Who can do what is unchanged.

revoke all on public.stories from anon;
grant select (id, slug, status, kind, category, district, headline_en, headline_as, subheadline_en, subheadline_as,
  body, byline, sources, tags, youtube_id, youtube_channel, tone, lead, priority, correction_en, correction_as,
  published_at, created_at, updated_at) on public.stories to anon;

revoke all on public.stories from authenticated;
grant select, insert, update, delete on public.stories to authenticated;

drop policy "Anyone reads published stories" on public.stories;
drop policy "Editors read everything; reporters read their own" on public.stories;
drop policy "Editors write any story" on public.stories;
drop policy "Reporters file drafts as themselves" on public.stories;
drop policy "Editors update any story" on public.stories;
drop policy "Reporters edit their own unpublished stories" on public.stories;

create policy "Readers see published stories" on public.stories for select to anon
  using (status = 'published' and published_at <= now());

create policy "Signed-in readers see published; staff see their work" on public.stories for select to authenticated
  using (
    (status = 'published' and published_at <= now())
    or (select public.staff_role()) in ('admin', 'editor')
    or author_id = (select auth.uid())
  );

create policy "Editors write anything; reporters file drafts as themselves" on public.stories for insert to authenticated
  with check (
    (select public.staff_role()) in ('admin', 'editor')
    or (
      (select public.staff_role()) = 'reporter'
      and author_id = (select auth.uid())
      and status in ('draft', 'review')
    )
  );

create policy "Editors edit anything; reporters edit their own drafts" on public.stories for update to authenticated
  using (
    (select public.staff_role()) in ('admin', 'editor')
    or ((select public.staff_role()) = 'reporter' and author_id = (select auth.uid()) and status in ('draft', 'review'))
  )
  with check (
    (select public.staff_role()) in ('admin', 'editor')
    or ((select public.staff_role()) = 'reporter' and author_id = (select auth.uid()) and status in ('draft', 'review'))
  );

-- "Admins delete stories" stays as it was.
