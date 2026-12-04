-- Name the states that were only implied. Run after 0014. Safe to run more than once.
-- No drop or revoke statements, so the Supabase connector can apply it.
--
-- Stories
--   * en_origin / as_origin: was each language written by a person, filled in by
--     machine translation, or machine-translated and then checked by a person?
--     A story with an unchecked machine translation can't be published.
--   * slug_auto: the web address is still the automatic one. It stays
--     provisional until the story is first published, so it can follow the
--     English headline. Publishing makes it final.
--   * previous_slugs: addresses a published story used to have. Old links
--     redirect to the new address.
--   * version: goes up on every save, so two people saving the same story
--     find out instead of overwriting each other.
--   * lead_next: a scheduled story that becomes the homepage lead the moment
--     it goes live.
--   * Fixes the two live stories whose address is a placeholder
--     (story-mx7irxt4, story-mx7iukwh); their old links keep working.
--
-- Newsroom applications
--   * application: none, needs_details, applied, approved, declined or removed,
--     with when it last changed, who decided, and when it was last declined.
--     newsroom_request stays, kept in step with it, so older code still works.
--   * Declining an application or removing access deletes the phone and
--     address the person gave.
--
-- Newsletter
--   * status: pending (not confirmed by email yet), subscribed or
--     unsubscribed, with a private token for the confirm and unsubscribe links.

-- Stories --------------------------------------------------------------------

alter table public.stories add column if not exists en_origin text not null default 'written';
alter table public.stories add column if not exists as_origin text not null default 'written';
alter table public.stories add column if not exists slug_auto boolean not null default false;
alter table public.stories add column if not exists previous_slugs text[] not null default '{}';
alter table public.stories add column if not exists version integer not null default 0;
alter table public.stories add column if not exists lead_next boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'stories_origin_values') then
    alter table public.stories add constraint stories_origin_values
      check (en_origin in ('written', 'machine', 'checked') and as_origin in ('written', 'machine', 'checked'));
  end if;
end $$;

create unique index if not exists stories_one_next_lead on public.stories ((true)) where lead_next;
create index if not exists stories_previous_slugs_idx on public.stories using gin (previous_slugs);

-- The public site reads these two (redirects, and the lead that waits for go-live).
grant select (previous_slugs, lead_next) on public.stories to anon;

-- The same rules as 0012, plus the new states.
create or replace function public.story_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  who text := public.staff_role();
  changed boolean := tg_op = 'UPDATE' and
    (new.slug, new.kind, new.category, new.district, new.headline_en, new.headline_as,
     new.subheadline_en, new.subheadline_as, new.body, new.byline, new.sources, new.tags,
     new.youtube_id, new.youtube_channel, new.correction_en, new.correction_as, new.photo)
    is distinct from
    (old.slug, old.kind, old.category, old.district, old.headline_en, old.headline_as,
     old.subheadline_en, old.subheadline_as, old.body, old.byline, old.sources, old.tags,
     old.youtube_id, old.youtube_channel, old.correction_en, old.correction_as, old.photo);
begin
  if who = 'reporter' then
    if tg_op = 'INSERT' then
      if new.lead or new.lead_next or new.priority is not null or new.editor_note is not null or new.published_at is not null then
        raise exception 'Only editors can set the lead, priority, editor''s note or publish time.'
          using errcode = '42501';
      end if;
    else
      if (new.lead, new.lead_next, new.priority, new.editor_note, new.published_at)
         is distinct from (old.lead, old.lead_next, old.priority, old.editor_note, old.published_at) then
        raise exception 'Only editors can set the lead, priority, editor''s note or publish time.'
          using errcode = '42501';
      end if;
      if old.status = 'review' and changed then
        raise exception 'This story is in review. Move it back to draft before editing it.'
          using errcode = '42501';
      end if;
    end if;
  end if;

  if tg_op = 'UPDATE' then
    new.version := old.version + 1;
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
    if new.status = 'draft' and old.status in ('published', 'archived') then
      new.published_at := null;
    end if;
    if new.status in ('review', 'published') then
      new.editor_note := null;
    end if;
  else
    new.status_changed_at := old.status_changed_at;
  end if;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;

  -- Machine translation has to be read by a person before readers see it.
  if new.status = 'published' and (new.en_origin = 'machine' or new.as_origin = 'machine') then
    raise exception 'This story has a machine translation nobody has checked. Read it, tick "I''ve checked the translation", then publish.'
      using errcode = '23514';
  end if;

  -- The address: provisional until the story is published, then final.
  -- A published story that changes address keeps its old one for redirects.
  if new.status = 'published' then
    new.slug_auto := false;
  end if;
  if tg_op = 'UPDATE' and new.slug is distinct from old.slug and old.status in ('published', 'archived') then
    new.previous_slugs := array_append(array_remove(old.previous_slugs, old.slug), old.slug);
  end if;
  new.previous_slugs := array_remove(new.previous_slugs, new.slug);

  -- A lead waiting for a scheduled story to go live.
  if new.lead_next then
    if new.status <> 'published' then
      if tg_op = 'INSERT' or not old.lead_next then
        raise exception 'Only a published or scheduled story can be the lead.' using errcode = '23514';
      end if;
      new.lead_next := false;  -- unpublished or archived before it went live
    elsif new.published_at <= now() and (tg_op = 'INSERT' or not old.lead_next) then
      -- Already live: it simply is the lead.
      new.lead_next := false;
      new.lead := true;
    elsif tg_op = 'INSERT' or not old.lead_next then
      update public.stories set lead_next = false where lead_next and id <> new.id;
    end if;
  end if;

  -- The homepage lead is a live story, one at a time.
  if new.lead then
    if new.status <> 'published' then
      if tg_op = 'INSERT' or not old.lead then
        raise exception 'Only a published story can be the lead.' using errcode = '23514';
      end if;
      new.lead := false;
    elsif new.published_at > now() then
      raise exception 'A scheduled story can''t be the lead until it goes live.' using errcode = '23514';
    elsif tg_op = 'INSERT' or not old.lead then
      update public.stories set lead = false where lead and id <> new.id;
      -- A newer choice also replaces a waiting lead that has already gone live.
      update public.stories set lead_next = false
        where lead_next and id <> new.id and published_at <= now();
    end if;
  end if;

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

-- Tidy existing rows without counting it as an edit (no "Updated" on the site).
alter table public.stories disable trigger stories_lifecycle;

-- Drafts still on a placeholder address get an automatic one again.
update public.stories
  set slug_auto = true
  where status in ('draft', 'review') and slug ~ '^story-[0-9a-z]+$';

-- Live stories on a placeholder address: an address from the English headline,
-- with the old one kept so shared links still work.
do $$
declare
  s record;
  base text;
  candidate text;
  n integer;
begin
  for s in
    select id, slug, headline_en from public.stories
    where status in ('published', 'archived') and slug ~ '^story-[0-9a-z]+$' and btrim(headline_en) <> ''
  loop
    base := left(trim(both '-' from regexp_replace(lower(s.headline_en), '[^a-z0-9]+', '-', 'g')), 80);
    base := trim(both '-' from base);
    if base = '' then continue; end if;
    candidate := base;
    n := 2;
    while exists (select 1 from public.stories where (slug = candidate or candidate = any(previous_slugs)) and id <> s.id) loop
      candidate := base || '-' || n;
      n := n + 1;
    end loop;
    update public.stories
      set slug = candidate,
          previous_slugs = array_append(array_remove(previous_slugs, s.slug), s.slug)
      where id = s.id;
  end loop;
end $$;

alter table public.stories enable trigger stories_lifecycle;

-- Newsroom applications ------------------------------------------------------

alter table public.profiles add column if not exists application text not null default 'none';
alter table public.profiles add column if not exists application_changed_at timestamptz;
alter table public.profiles add column if not exists application_by uuid references public.profiles (id) on delete set null;
alter table public.profiles add column if not exists last_declined_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_application_values') then
    alter table public.profiles add constraint profiles_application_values
      check (application in ('none', 'needs_details', 'applied', 'approved', 'declined', 'removed'));
  end if;
end $$;

-- Where everyone stands today.
update public.profiles p
  set application = case
    when p.approved then 'approved'
    when p.newsroom_request and exists (select 1 from public.newsroom_details d where d.user_id = p.id) then 'applied'
    when p.newsroom_request then 'needs_details'
    else 'none'
  end
  where p.application = 'none';

-- Keeps application, approved and newsroom_request in step, whoever writes the row.
create or replace function public.profile_application()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  has_details boolean := exists (select 1 from public.newsroom_details d where d.user_id = new.id);
begin
  -- Older code that only flips newsroom_request still means something.
  if tg_op = 'UPDATE' and new.application is not distinct from old.application
     and new.newsroom_request is distinct from old.newsroom_request then
    if new.newsroom_request and not new.approved then
      new.application := case when has_details then 'applied' else 'needs_details' end;
    elsif not new.newsroom_request and old.application in ('needs_details', 'applied') then
      new.application := case when new.approved then 'approved' else 'declined' end;
    end if;
  elsif tg_op = 'INSERT' and new.application = 'none' and new.newsroom_request then
    new.application := case when has_details then 'applied' else 'needs_details' end;
  end if;

  if new.approved then
    new.application := 'approved';
  elsif new.application = 'approved' then
    new.application := 'removed';
  end if;

  new.newsroom_request := new.application in ('needs_details', 'applied');

  if tg_op = 'INSERT' or new.application is distinct from old.application then
    new.application_changed_at := now();
    if new.application = 'declined' then
      new.last_declined_at := now();
    end if;
  end if;
  return new;
end;
$$;

create or replace trigger profiles_application
  before insert or update on public.profiles
  for each row execute function public.profile_application();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare first_user boolean;
begin
  first_user := not exists (select 1 from public.profiles where role = 'admin');
  insert into public.profiles (id, full_name, role, approved, application)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    case when first_user then 'admin' else 'reader' end,
    first_user,
    case
      when first_user then 'approved'
      when coalesce(new.raw_user_meta_data ->> 'newsroom', '') = 'true' then 'needs_details'
      else 'none'
    end
  );
  return new;
end;
$$;

create or replace function public.admin_set_member(target uuid, new_role text, new_approved boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  was public.profiles;
  next_app text;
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
  select * into was from public.profiles where id = target for update;
  if not found then
    raise exception 'That account no longer exists';
  end if;

  next_app := case
    when new_role = 'admin' or (new_approved and new_role <> 'reader') then 'approved'
    when was.approved then 'removed'
    when was.application in ('needs_details', 'applied') then 'declined'
    else was.application
  end;

  update public.profiles
    set role = new_role,
        approved = case when new_role = 'admin' then true when new_role = 'reader' then false else new_approved end,
        application = next_app,
        application_by = (select auth.uid())
    where id = target;

  -- Nobody keeps the phone and address of someone who isn't in the newsroom.
  if next_app in ('declined', 'removed') then
    delete from public.newsroom_details where user_id = target;
  end if;
end;
$$;

create or replace function public.request_newsroom()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare me uuid := (select auth.uid());
begin
  update public.profiles
    set application = case
      when exists (select 1 from public.newsroom_details d where d.user_id = me) then 'applied'
      else 'needs_details'
    end
    where id = me and not approved;
end;
$$;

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
  if length(digits) = 12 and left(digits, 2) = '91' then digits := right(digits, 10); end if;
  insert into public.newsroom_details as d
    (user_id, phone, address_line, city, district, pincode, requested_role, beat, updated_at)
  values (me, '+91' || digits, btrim(p_address_line), btrim(p_city), p_district, btrim(p_pincode),
          p_requested_role, nullif(btrim(coalesce(p_beat, '')), ''), now())
  on conflict (user_id) do update set
    phone = excluded.phone, address_line = excluded.address_line, city = excluded.city,
    district = excluded.district, pincode = excluded.pincode,
    requested_role = excluded.requested_role, beat = excluded.beat, updated_at = now();
  -- Someone already in the newsroom just updates their details; anyone else has now applied.
  update public.profiles set application = 'applied' where id = me and not approved;
end;
$$;

-- Details left behind by people declined or removed before this migration.
delete from public.newsroom_details d
  using public.profiles p
  where p.id = d.user_id and p.application in ('declined', 'removed', 'none') and not p.approved;

-- Newsletter -----------------------------------------------------------------

alter table public.newsletter_signups add column if not exists status text not null default 'pending';
alter table public.newsletter_signups add column if not exists token uuid not null default gen_random_uuid();
alter table public.newsletter_signups add column if not exists confirmed_at timestamptz;
alter table public.newsletter_signups add column if not exists unsubscribed_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'newsletter_status_values') then
    alter table public.newsletter_signups add constraint newsletter_status_values
      check (status in ('pending', 'subscribed', 'unsubscribed'));
  end if;
end $$;
create unique index if not exists newsletter_signups_token_idx on public.newsletter_signups (token);

-- Sign up, or sign up again after unsubscribing. Says where the address now stands.
create or replace function public.newsletter_signup(p_email text, p_lang text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  e text := lower(btrim(coalesce(p_email, '')));
  l text := case when p_lang = 'as' then 'as' else 'en' end;
  now_status text;
begin
  insert into public.newsletter_signups as n (email, lang)
  values (e, l)
  on conflict ((lower(email))) do update
    set lang = excluded.lang,
        status = case when n.status = 'unsubscribed' then 'pending' else n.status end,
        unsubscribed_at = case when n.status = 'unsubscribed' then null else n.unsubscribed_at end
  returning status into now_status;
  return now_status;
end;
$$;

-- The link in the confirmation email.
create or replace function public.newsletter_confirm(p_token uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with done as (
    update public.newsletter_signups
      set status = 'subscribed', confirmed_at = coalesce(confirmed_at, now()), unsubscribed_at = null
      where token = p_token
      returning 1
  )
  select exists (select 1 from done);
$$;

-- The unsubscribe link in every briefing.
create or replace function public.newsletter_unsubscribe(p_token uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with done as (
    update public.newsletter_signups
      set status = 'unsubscribed', unsubscribed_at = coalesce(unsubscribed_at, now())
      where token = p_token
      returning 1
  )
  select exists (select 1 from done);
$$;

grant execute on function public.newsletter_signup(text, text) to anon, authenticated;
grant execute on function public.newsletter_confirm(uuid) to anon, authenticated;
grant execute on function public.newsletter_unsubscribe(uuid) to anon, authenticated;
