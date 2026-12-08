-- How many times each story was read, for editors and admins. Run after 0015.
-- Safe to run more than once. No drop or revoke of anything that exists today,
-- so the Supabase connector can apply it.
--
--   * story_views: one row per story per day (India time), with the count.
--     Nobody reads or writes the table directly; it has row security and no policies.
--   * record_story_view(slug): the article page calls this once per reader per
--     story per day (the browser remembers). Only live stories are counted.
--   * story_view_stats(): totals, today and last 7 days for every story.
--     Editors and admins only; everyone else gets no rows.

create table if not exists public.story_views (
  story_id uuid not null references public.stories(id) on delete cascade,
  day date not null,
  views integer not null default 0,
  primary key (story_id, day)
);
alter table public.story_views enable row level security;

create or replace function public.record_story_view(p_slug text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  sid uuid;
begin
  select id into sid from public.stories
  where slug = p_slug and status = 'published' and published_at <= now();
  if sid is null then
    return;
  end if;
  insert into public.story_views (story_id, day, views)
  values (sid, (now() at time zone 'Asia/Kolkata')::date, 1)
  on conflict (story_id, day) do update set views = public.story_views.views + 1;
end;
$$;

create or replace function public.story_view_stats()
returns table (story_id uuid, total bigint, today bigint, week bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select v.story_id,
         sum(v.views)::bigint,
         coalesce(sum(v.views) filter (where v.day = (now() at time zone 'Asia/Kolkata')::date), 0)::bigint,
         coalesce(sum(v.views) filter (where v.day > (now() at time zone 'Asia/Kolkata')::date - 7), 0)::bigint
  from public.story_views v
  where public.staff_role() in ('admin', 'editor')
  group by v.story_id;
$$;

-- Anyone may record a view; only editors and admins get rows back from the stats
-- (checked inside the function), so no revoke is needed.
grant execute on function public.record_story_view(text) to anon, authenticated;
grant execute on function public.story_view_stats() to authenticated;
