-- Photo uploads from the stories desk, and the lead-story backstop. Run after 0010.
-- Safe to run more than once.
--
-- 1. A public "story-media" bucket for story photos (images only, 10 MB).
--    Reporters, editors and admins upload into a folder named after their own
--    account; reporters remove only their own files, editors and admins any.
-- 2. story_keep_lead: when the homepage lead is unpublished or deleted, the
--    newest live story becomes the lead. It was added in the SQL editor on the
--    live project; this file records it so a fresh database gets it too.

-- 1. Story photos -------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-media', 'story-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
                 and policyname = 'Staff upload story photos to their folder') then
    create policy "Staff upload story photos to their folder"
      on storage.objects for insert to authenticated
      with check (
        bucket_id = 'story-media'
        and (select public.staff_role()) in ('admin', 'editor', 'reporter')
        and (storage.foldername(name))[1] = (select auth.uid())::text
      );
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
                 and policyname = 'Staff remove story photos') then
    create policy "Staff remove story photos"
      on storage.objects for delete to authenticated
      using (
        bucket_id = 'story-media'
        and (
          (select public.staff_role()) in ('admin', 'editor')
          or ((select public.staff_role()) = 'reporter' and (storage.foldername(name))[1] = (select auth.uid())::text)
        )
      );
  end if;
end $$;

-- 2. Keep a homepage lead -----------------------------------------------------

create or replace function public.story_keep_lead()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.lead
     and (tg_op = 'DELETE' or (old.status = 'published' and new.status <> 'published'))
     and not exists (select 1 from public.stories where lead) then
    update public.stories set lead = true
    where id = (
      select id from public.stories
      where status = 'published' and published_at <= now()
      order by published_at desc
      limit 1
    );
  end if;
  return null;
end;
$$;
revoke execute on function public.story_keep_lead() from public, anon, authenticated;

create or replace trigger stories_keep_lead
  after delete or update on public.stories
  for each row execute function public.story_keep_lead();
