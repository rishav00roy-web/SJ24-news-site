-- The story rules as they run on the live project (1 December 2026). Run after 0011.
-- Safe to run more than once.
--
-- They were tightened in the SQL editor after 0007; this file records them so a
-- fresh database gets the same rules. Differences from 0007:
--   * A reporter who sets an editor-only field (lead, priority, editor's note,
--     publish time) gets an error instead of the value being quietly dropped.
--   * A story in review is the editors': its reporter can only move it back to draft.
--   * Changing the photo counts as an edit readers see ("Updated").
--   * Only a live story can lead: setting lead on a draft or a scheduled story is refused.

create or replace function public.story_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- The writer's newsroom role. Null for the SQL editor and the service key:
  -- they skip the reporter limits but still follow the allowed moves.
  who text := public.staff_role();
  -- Would readers see a difference? (Every column the site shows.)
  changed boolean := tg_op = 'UPDATE' and
    (new.slug, new.kind, new.category, new.district, new.headline_en, new.headline_as,
     new.subheadline_en, new.subheadline_as, new.body, new.byline, new.sources, new.tags,
     new.youtube_id, new.youtube_channel, new.correction_en, new.correction_as, new.photo)
    is distinct from
    (old.slug, old.kind, old.category, old.district, old.headline_en, old.headline_as,
     old.subheadline_en, old.subheadline_as, old.body, old.byline, old.sources, old.tags,
     old.youtube_id, old.youtube_channel, old.correction_en, old.correction_as, old.photo);
begin
  -- Reporters: fields only editors set are refused, not quietly dropped.
  if who = 'reporter' then
    if tg_op = 'INSERT' then
      if new.lead or new.priority is not null or new.editor_note is not null or new.published_at is not null then
        raise exception 'Only editors can set the lead, priority, editor''s note or publish time.'
          using errcode = '42501';
      end if;
    else
      if (new.lead, new.priority, new.editor_note, new.published_at)
         is distinct from (old.lead, old.priority, old.editor_note, old.published_at) then
        raise exception 'Only editors can set the lead, priority, editor''s note or publish time.'
          using errcode = '42501';
      end if;
      -- A story in review is the editor's to edit; the reporter can only pull it back.
      if old.status = 'review' and changed then
        raise exception 'This story is in review. Move it back to draft before editing it.'
          using errcode = '42501';
      end if;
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

  -- The homepage lead is a live story (published, not scheduled), one at a time.
  if new.lead then
    if new.status <> 'published' then
      if tg_op = 'INSERT' or not old.lead then
        raise exception 'Only a published story can be the lead.' using errcode = '23514';
      end if;
      new.lead := false;  -- the lead was unpublished or archived
    elsif new.published_at > now() then
      raise exception 'A scheduled story can''t be the lead until it goes live.' using errcode = '23514';
    elsif tg_op = 'INSERT' or not old.lead then
      update public.stories set lead = false where lead and id <> new.id;
    end if;
  end if;

  -- "Updated" on the site means readers would see a difference.
  if tg_op = 'UPDATE' then
    if changed then
      new.updated_at := now();
    else
      new.updated_at := old.updated_at;
    end if;
  end if;

  return new;
end;
$$;
