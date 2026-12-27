# SJ24 News (SATYAMEV JAYATE 24)

The SJ24 digital news portal: a public news site in English and Assamese, and
a signed-in newsroom for SJ24's reporters and editors. Published by Gousamuh
Gramaya Foundation. Built with Next.js 15 (App Router) and Supabase.

| Where | What |
| --- | --- |
| `/` | Public homepage |
| `/news/[slug]`, `/category/[slug]`, `/district/[slug]`, `/districts`, `/search`, `/p/[slug]` | Public article, section, district, search and information pages |
| `/newsroom/stories` | Stories desk: reporters write and send stories for review, editors publish (sign-in required) |
| `/newsroom`, `/members`, `/profile` | Newsroom feed, members and profile (sign-in required) |
| `/login` | Newsroom sign-in |

Assamese pages are the same addresses with `?lang=as`. The site opens in English and light mode; a reader's
choice of Assamese (cookie `sj24-lang`) or dark mode (browser storage) is remembered on later visits.

**Stories.** Public pages read published stories from the Supabase `stories` table.
If the table can't be reached (for example before migration `0005` is run), the site
shows the bundled copy in `lib/sj24/stories.json` instead. Every story carries its
sources, shown under the article. Photos from Wikimedia Commons are shown at the size each
screen needs, straight from Wikimedia (`lib/sj24/photos.ts`); every photo shows its credit.

## Who made this

[Rishav](https://byrishav.online). The AI only held the torch. The contact card is at
[`/humans.txt`](public/humans.txt); the site's pages carry the credit in their source only
(`lib/sj24/maker.ts`), never where readers see it.

## Code map

- `app/` – routes. `app/sj24.css` styles the public site, `app/globals.css` the newsroom.
- `app/newsletter-actions.ts` – the morning newsletter sign-up (server action).
- `components/sj24/site.tsx` – the public site's shell: masthead, floating navbar, footer, story cards.
- `components/sj24/views.tsx` – one view per public page.
- `components/sj24/client/` – the interactive parts, one file each: header (clock, theme, floating navbar, More menu), motion (rotating words, elastic divider), line figures, homepage lead video, map band, footer crowd video (the band and crowd share their play and pause rules in `use-screen-video.ts`), newsletter form, print button.
- `lib/sj24/` – sections and districts (`catalog.ts`), the story loader (`content.ts`), the bundled stories (`stories.json`), languages and interface text (`i18n.ts`), date formatting.
- `lib/hairline/` – three line figures (dish, relay, loupe) copied from [Hairline](https://github.com/lucasmarkes/hairline), MIT (see `lib/hairline/LICENSE`).
- `app/newsroom/stories/`, `components/StoryEditor.tsx`, `app/story-actions.ts`, `lib/stories.ts` – the stories desk.
- `components/*.tsx`, `app/actions.ts` – the newsroom feed.
- `public/footer/`, `public/band/` – the footer crowd video and the map band video (both generated with Gemini), with their stills.

The floating navbar, rotating words and elastic divider are adapted from the
Annnimate starter pack and rewritten without GSAP.

## Sign up to keep reading

Anyone can read the homepage's main story and two more stories. After that a story shows its
first two paragraphs and asks for a free reader account (`components/sj24/client/read-gate.tsx`);
signed-in readers read everything. The count is kept in the reader's browser. The full text stays
in the page and is marked for search engines as sign-up content. Readers can also continue with Google
(`GOOGLE_SIGN_IN` in that file). The button is Google's own (Google Identity Services,
`components/sj24/client/google-button.tsx`), so Google's window opens on sj24.in and names SJ24 rather
than the Supabase address; the result goes to Supabase with `signInWithIdToken`. If Google's script can't
load, the old redirect button shows instead. It needs the Google provider switched on in Supabase, and
`https://sj24.in` as an authorised JavaScript origin on the Google client (Google Cloud project "SJ24 News").
The client ID is in that file; `NEXT_PUBLIC_GOOGLE_CLIENT_ID` overrides it.

## Stories desk

Reporters, editors and admins land on **Stories** (`/newsroom/stories`) after signing in. It changes the
news, never the site's layout: headline, summary and text in English and Assamese, section, district,
photo (upload or link, with its credit), YouTube video, sources and byline.

- **Reporters** see only their own stories. They save drafts and **send them for review**, can take a
  story back while it waits, and see the editor's note when one is sent back. Once published, only an
  editor can change it.
- **Editors and admins** see every story by stage (needs review, drafts, scheduled, live, archived).
  They can edit anything, **publish now or schedule**, **send back** with a note, unpublish, archive,
  restore, set the **homepage lead** and the top-stories order, and add corrections. Admins can delete.
- The database enforces all of this (0005–0007); the desk only offers the buttons each person may use.
  Photo uploads need migration `0011`.

**How a reporter joins:** either sign up at `/login` → "Join the SJ24 newsroom" (linked from the site
footer), or sign up as a reader on the site (Google works) and pick **Join the newsroom** in the account
menu, then press **Ask to join**. The admin approves them on **Members** and picks a role, usually
Reporter. After that the account menu on the site shows **Stories desk** (and **Members** for admins).
The menu button needs migration `0013`.

## Newsroom permissions

- The **first account** that signs up becomes the admin. Everyone after that must be **approved by an admin** (Members page) before they can see anything.
- Only admins can create, edit, pin or delete posts and upload media (enforced by database policies, not just the interface).
- Members can react (one reaction per post) and comment. People can delete their own comments; admins can delete any.
- Everyone can change their name and password on the Profile page. The feed updates live.
- Admins choose each person's role on the Members page: **reporter** (files stories for review), **editor** (edits, publishes, sends back and archives any story), **admin** (an editor who also manages members) or **member** (read only). An admin account is always an approved one.

## Database

Apply every file in `supabase/migrations/` in order (Supabase > SQL Editor):

- `0001`–`0003` – the newsroom (profiles, posts, comments, reactions, approval, pins).
- `0004_newsletter_signups.sql` – newsletter sign-ups. Anyone can add an email; nobody can read the list from the site (see it in Supabase > Table Editor). Until this is applied the sign-up form says sign-up isn't available.
- `0005_stories.sql` – the stories table, the admin / editor / reporter roles and their permissions, and SJ24's first ten stories. Readers only ever see published stories whose publish time has passed.
- `0006_stories_tighten.sql` – keeps editors' notes and author IDs private from logged-out readers (Supabase grants new tables to everyone by default) and merges overlapping rules. Run after 0005.
- `0007_lifecycle_rules.sql` – the rules every story follows, kept by the database so no screen can break them. Run once, after 0006.
  - A story moves draft → review → published. Editors can also publish a draft straight away, send a story back to its reporter with a note (the note clears when it's resubmitted), unpublish it, or archive it; an archived story only comes back as a draft.
  - Reporters can't publish, schedule, lead or write editors' notes.
  - One lead story at a time, and only a published story can lead.
  - Unpublishing clears the publish time, so a story put back up shows its new time.
  - "Updated" on an article only moves when something readers see changes, not for lead, priority or status changes.
  - `stage` names each story's place for the dashboard: draft, sent back, in review, scheduled, live or archived.
- `0014_newsroom_details.sql` – contact details from people asking to join the newsroom (mobile, address, district, PIN, role wanted, beat), in their own table that only the person and admins can read. No government ID is collected. Run after 0013.
- `0008_centenary_corrections.sql` – corrections to two of the first stories: takes down a video story whose clip turned out to be a 21-second promo rather than the ceremony, and fixes the centenary story's sources. Run after 0007.
- `0009_story_photos.sql` – one photo per story (link, description in both languages, caption, credit). The database refuses a photo without a credit; changing a photo doesn't mark a story "Updated". Adds credited Wikimedia Commons photos to the first stories. Run after 0008.
- `0010_reader_accounts.sql` – reader accounts for the sign-up wall (below). New sign-ups are readers; only people who sign up on the newsroom sign-in page ask to join the newsroom, and a reader can never be approved. Run after 0009.
- `0011_story_media.sql` – the `story-media` bucket for photos uploaded from the stories desk (staff upload to their own folder), and the rule that picks the newest live story as homepage lead when the lead is taken down. Run after 0010.
- `0012_story_rules_live.sql` – the story rules as they run on the live project: a reporter's editor-only fields are refused rather than dropped, a story in review can only be taken back by its reporter, a photo change counts as an edit, and only a live story can lead. Run after 0011.
- `0013_newsroom_request.sql` – `request_newsroom()`: a signed-in reader (for example one who signed up with Google on a story) asks to join the newsroom; an admin then approves them on Members with a role. Run after 0012.

Sending the newsletter needs an email service (for example Resend or Brevo); it isn't built yet.

## Email

Supabase's built-in email only delivers to the project owner's address, so "Confirm email" is turned off
and password-reset emails only work after you add your own SMTP provider
(Supabase > Authentication > Emails > SMTP settings). The reset page only opens from
the email link, for 15 minutes; an expired or used link sends people back to sign-in with a note.

## Running locally

1. `cp .env.example .env.local` and fill in your Supabase URL and publishable key.
2. Apply the SQL in `supabase/migrations/` to your Supabase project.
3. `npm install` then `npm run dev`, and open http://localhost:3000.
4. `npm run lint` checks the code (ESLint with Next's rules); `npx tsc --noEmit` checks types.

## Deploying

Import the repo in Vercel and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
In Supabase, set Authentication > URL Configuration > Site URL to your Vercel URL.
Use a Vercel Pro plan (or another host) once the site carries advertising: the free Hobby plan is for non-commercial use only.
