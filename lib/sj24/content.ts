import { cache } from "react";
import type { Photo, Source, Story } from "./catalog";
import type { Text } from "./i18n";
import bundled from "./stories.json";

/**
 * Published stories. They come from the Supabase `stories` table (see
 * supabase/migrations/0005_stories.sql). If the table can't be reached, for
 * example before that migration has been run, the site shows the copy of the
 * same stories in stories.json instead of breaking.
 */

type Row = {
  slug: string;
  kind: Story["kind"];
  category: string;
  district: string | null;
  headline_en: string;
  headline_as: string;
  subheadline_en: string;
  subheadline_as: string;
  body: { en: string; as: string }[];
  byline: string;
  sources: Source[] | null;
  tags: string[] | null;
  youtube_id: string | null;
  youtube_channel: string | null;
  tone: Story["tone"] | null;
  lead: boolean;
  lead_next?: boolean;
  previous_slugs?: string[] | null;
  priority: number | null;
  correction_en: string | null;
  correction_as: string | null;
  published_at: string;
  updated_at: string | null;
  created_at: string;
  photo: unknown;
};

const COLUMNS =
  "slug,kind,category,district,headline_en,headline_as,subheadline_en,subheadline_as,body,byline,sources,tags," +
  "youtube_id,youtube_channel,tone,lead,priority,correction_en,correction_as,published_at,updated_at,created_at,photo";
// Added by migration 0015. Until it has run, the site asks without them.
const COLUMNS_0015 = `${COLUMNS},lead_next,previous_slugs`;

/**
 * "Updated" only for a real edit after the story went out: later than its
 * publish time, and not just the moment the row was added (stories loaded
 * with an earlier publish time aren't edits).
 */
function wasEdited(r: Row) {
  if (!r.updated_at) return false;
  const updated = Date.parse(r.updated_at);
  return updated - Date.parse(r.published_at) > 5 * 60_000 && updated - Date.parse(r.created_at) > 60_000;
}

function textFrom(v: unknown): Text | undefined {
  if (!v || typeof v !== "object") return undefined;
  const { en, as } = v as { en?: unknown; as?: unknown };
  if (typeof en !== "string" || !en.trim()) return undefined;
  return { en, as: typeof as === "string" && as.trim() ? as : en };
}

/** Extra photos for the end of the story: https link and description required. */
function morePhotos(v: unknown): Photo["more"] {
  if (!Array.isArray(v)) return undefined;
  const list = v.flatMap((x) => {
    if (!x || typeof x !== "object") return [];
    const m = x as Record<string, unknown>;
    const alt = textFrom(m.alt);
    if (typeof m.src !== "string" || !m.src.startsWith("https://") || !alt) return [];
    return [{ src: m.src, alt, caption: textFrom(m.caption) }];
  });
  return list.length ? list : undefined;
}

/** A photo from the database, only if it has an https link, a description and a credit. */
function photoFrom(v: unknown): Photo | undefined {
  if (!v || typeof v !== "object") return undefined;
  const p = v as Record<string, unknown>;
  const alt = textFrom(p.alt);
  const credit = typeof p.credit === "string" ? p.credit.trim() : "";
  if (typeof p.src !== "string" || !p.src.startsWith("https://") || !alt || !credit) return undefined;
  return {
    src: p.src,
    alt,
    caption: textFrom(p.caption),
    credit,
    creditUrl: typeof p.creditUrl === "string" && p.creditUrl.startsWith("https://") ? p.creditUrl : undefined,
    focus: p.focus === "top" || p.focus === "bottom" ? p.focus : undefined,
    more: morePhotos(p.more),
  };
}

function fromRow(r: Row): Story {
  return {
    slug: r.slug,
    kind: r.kind,
    category: r.category,
    district: r.district ?? undefined,
    headline: { en: r.headline_en, as: r.headline_as || r.headline_en },
    subheadline: { en: r.subheadline_en, as: r.subheadline_as || r.subheadline_en },
    body: (r.body ?? []).map((p) => ({ en: p.en, as: p.as || p.en })),
    byline: r.byline,
    sources: r.sources ?? [],
    tags: r.tags?.length ? r.tags : [r.category, ...(r.district ? [r.district] : [])],
    youtube: r.youtube_id ? { id: r.youtube_id, channel: r.youtube_channel ?? "YouTube" } : undefined,
    tone: r.tone ?? "navy",
    lead: r.lead,
    leadNext: r.lead_next ?? false,
    previousSlugs: r.previous_slugs ?? [],
    priority: r.priority ?? undefined,
    correction: r.correction_en ? { en: r.correction_en, as: r.correction_as || r.correction_en } : undefined,
    publishedAt: r.published_at,
    updatedAt: wasEdited(r) ? r.updated_at! : undefined,
    photo: photoFrom(r.photo),
  };
}

function fromBundle(): Story[] {
  return (bundled as Omit<Story, "byline">[]).map((s) => ({ byline: "SJ24 Desk", ...s }) as Story);
}

/**
 * Stories are read in pages. Next.js won't store a response over about 1.5 MB
 * in its cache: it keeps serving the last one it could store, so one big
 * request would freeze the site on old stories once there are enough of them.
 */
const PAGE = 100;

async function fromDatabase(): Promise<Story[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const page = async (cols: string, offset: number): Promise<Row[] | null> => {
    const res = await fetch(
      `${url}/rest/v1/stories?select=${cols}&status=eq.published&order=published_at.desc,slug.asc&limit=${PAGE}&offset=${offset}`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        // Readers see new and changed stories within a minute.
        next: { revalidate: 60, tags: ["stories"] },
      },
    );
    return res.ok ? ((await res.json()) as Row[]) : null;
  };

  try {
    for (const cols of [COLUMNS_0015, COLUMNS]) {
      let rows = await page(cols, 0);
      if (!rows) continue;
      // Pages refresh separately, so for a moment a story can be on two of them.
      const bySlug = new Map<string, Row>();
      for (let offset = 0; ; ) {
        for (const r of rows) if (!bySlug.has(r.slug)) bySlug.set(r.slug, r);
        if (rows.length < PAGE) break;
        offset += PAGE;
        rows = await page(cols, offset);
        if (!rows) break; // the newest stories still show
      }
      return [...bySlug.values()].map(fromRow);
    }
    return null;
  } catch {
    return null;
  }
}

/** All published stories, newest first. One fetch per request. */
export const getStories = cache(async (): Promise<Story[]> => {
  const list = (await fromDatabase()) ?? fromBundle();
  return [...list].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
});

export async function getStory(slug: string) {
  return (await getStories()).find((s) => s.slug === slug);
}

/** A story that used to live at this address, for a redirect. */
export async function getMovedStory(slug: string) {
  return (await getStories()).find((s) => s.previousSlugs?.includes(slug));
}

/** Editors' order for "Top stories"; newest first after that. */
export function topStories(stories: Story[], n = 5) {
  return [...stories]
    .sort((a, b) => (a.priority ?? 999) - (b.priority ?? 999) || b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, n);
}

/** YouTube's still for a video, used until stories have their own photos. */
export function youtubeThumb(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

/**
 * The homepage's main story, and the news in the editors' order after it.
 * The story editors picked for the main spot leads when it has a YouTube
 * video; otherwise the newest video; otherwise the top-ranked news story.
 * "Top stories" then follow the editors' order (1 first), newest after that.
 * Readers can always open the main story without signing up.
 */
export function homepageLead(stories: Story[]) {
  const news = stories.filter((s) => s.kind !== "video" && s.category !== "explainers");
  const ranked = topStories(news, news.length);
  // A lead that waited for its story to go live wins over the earlier choice.
  const picked = stories.find((s) => s.leadNext && s.youtube) ?? stories.find((s) => s.lead && s.youtube);
  const newestVideo = stories.find((s) => s.kind === "video" && s.youtube);
  const lead = picked ?? newestVideo ?? news.find((s) => s.lead) ?? ranked[0] ?? stories[0];
  const ordered = [lead, ...ranked.filter((s) => s !== lead)].filter(Boolean);
  const video = lead?.youtube ? lead : undefined;
  return { lead, ordered, news, video };
}
