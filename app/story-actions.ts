"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { categories, districts } from "@/lib/sj24/catalog";
import { createClient } from "@/lib/supabase/server";
import { translateTexts, type Engine } from "@/lib/translate";
import {
  NEXT_STATUS,
  SLUG_RE,
  TONES,
  fromIstInput,
  placeholderSlug,
  slugify,
  splitParagraphs,
  youtubeId,
  type StoryAction,
  type Origin,
  type StoryKind,
  type StoryStatus,
  type Tone,
} from "@/lib/stories";

/** What the story editor sends: the form as typed, plus the button pressed. */
export type StoryInput = {
  slug: string;
  kind: StoryKind;
  category: string;
  district: string;
  headlineEn: string;
  headlineAs: string;
  subheadlineEn: string;
  subheadlineAs: string;
  bodyEn: string;
  bodyAs: string;
  byline: string;
  /** One source per line: "Name | https://link" */
  sources: string;
  youtube: string;
  youtubeChannel: string;
  tone: Tone;
  photoSrc: string;
  photoAltEn: string;
  photoAltAs: string;
  photoCaptionEn: string;
  photoCaptionAs: string;
  photoCredit: string;
  photoCreditUrl: string;
  // Editors only; the database ignores these from reporters.
  publishAt: string;
  lead: boolean;
  priority: string;
  correctionEn: string;
  correctionAs: string;
  /** Who wrote each language: a person, the machine, or the machine checked by a person. */
  enOrigin: Origin;
  asOrigin: Origin;
  /** The address is still automatic: it follows the English headline until the story is published. */
  slugAuto: boolean;
  /** The version the editor opened; null for a new story. */
  version: number | null;
};

export type StoryResult = { error: string | null; id?: string; version?: number; slug?: string; slugAuto?: boolean };

const ORIGINS: Origin[] = ["written", "machine", "checked"];

const CONFLICT =
  "Someone else saved this story after you opened it. Copy anything you've changed, then reload the page to see their version.";

const KINDS: StoryKind[] = ["story", "video", "photo"];

function parseSources(text: string): { name: string; url: string }[] | string {
  const out: { name: string; url: string }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const bar = line.lastIndexOf("|");
    const name = (bar >= 0 ? line.slice(0, bar) : line).trim();
    const url = (bar >= 0 ? line.slice(bar + 1) : "").trim();
    if (!/^https?:\/\/\S+$/.test(url)) return `This source needs a link after "|": ${line}`;
    out.push({ name: name || url, url });
  }
  return out;
}

/** The row to write, or a message saying what to fix. */
function buildRow(input: StoryInput, action: StoryAction, isEditor: boolean) {
  const headlineEn = input.headlineEn.trim();
  const headlineAs = input.headlineAs.trim();
  if (!headlineEn && !headlineAs) return "Write a headline first.";

  const en = splitParagraphs(input.bodyEn);
  const as = splitParagraphs(input.bodyAs);
  if (en.length && as.length && en.length !== as.length) {
    return `The English text has ${en.length} paragraphs and the Assamese ${as.length}. Give both the same number, separated by blank lines.`;
  }
  const going = action === "submit" || action === "publish";
  if (going && !headlineAs) return "Add the Assamese headline before sending the story on.";
  if (going && !as.length && input.kind === "story") return "Write the story in Assamese before sending it on.";
  if (going && !headlineEn) return "Add the English headline before sending the story on. Press \"Translate Assamese to English\" to fill it in.";
  if (going && !en.length && input.kind === "story") return "Write the story's text before sending it on.";

  if (!categories.some((c) => c.slug === input.category)) return "Choose a section.";
  if (input.district && !districts.some((d) => d.slug === input.district)) return "Choose a district from the list.";
  if (!KINDS.includes(input.kind)) return "Choose what kind of story this is.";

  // An automatic address follows the English headline until the story is published.
  let slug = input.slug.trim() || slugify(headlineEn) || placeholderSlug();
  if (input.slugAuto && action === "publish") slug = slugify(headlineEn) || slug;
  if (!SLUG_RE.test(slug) || slug.length > 120) {
    return "The web address can only use small English letters, numbers and single dashes, like doloo-airport-approved.";
  }

  const sources = parseSources(input.sources);
  if (typeof sources === "string") return sources;

  let yt: string | null = null;
  if (input.youtube.trim()) {
    yt = youtubeId(input.youtube);
    if (!yt) return "That YouTube link doesn't look right. Paste the video's full link.";
  }
  if (input.kind === "video" && !yt) return "A video story needs a YouTube link.";

  let photo = null;
  const src = input.photoSrc.trim();
  if (src) {
    if (!src.startsWith("https://")) return "The photo link must start with https://";
    if (!input.photoAltEn.trim()) return "Describe what the photo shows (English), for readers who can't see it.";
    if (!input.photoCredit.trim()) return "Every photo needs a credit: who took it, and the licence if it isn't ours.";
    const creditUrl = input.photoCreditUrl.trim();
    if (creditUrl && !creditUrl.startsWith("https://")) return "The credit link must start with https://";
    const capEn = input.photoCaptionEn.trim();
    const capAs = input.photoCaptionAs.trim();
    photo = {
      src,
      alt: { en: input.photoAltEn.trim(), as: input.photoAltAs.trim() },
      ...(capEn || capAs ? { caption: { en: capEn, as: capAs } } : {}),
      credit: input.photoCredit.trim(),
      ...(creditUrl ? { creditUrl } : {}),
    };
  } else if (input.kind === "photo") {
    return "A photo story needs a photo.";
  }

  const n = Math.max(en.length, as.length);
  const row: Record<string, unknown> = {
    slug,
    kind: input.kind,
    category: input.category,
    district: input.district || null,
    headline_en: headlineEn,
    headline_as: headlineAs,
    subheadline_en: input.subheadlineEn.trim(),
    subheadline_as: input.subheadlineAs.trim(),
    body: Array.from({ length: n }, (_, i) => ({ en: en[i] ?? "", as: as[i] ?? "" })),
    byline: input.byline.trim() || "SJ24 Desk",
    sources,
    youtube_id: yt,
    youtube_channel: yt ? input.youtubeChannel.trim() || null : null,
    tone: TONES.includes(input.tone) ? input.tone : "navy",
    photo,
    en_origin: ORIGINS.includes(input.enOrigin) ? input.enOrigin : "written",
    as_origin: ORIGINS.includes(input.asOrigin) ? input.asOrigin : "written",
    slug_auto: Boolean(input.slugAuto),
  };

  if (isEditor) {
    row.correction_en = input.correctionEn.trim() || null;
    row.correction_as = input.correctionAs.trim() || null;
    const p = input.priority.trim();
    if (p && !/^\d{1,3}$/.test(p)) return "Pick where the story shows on the homepage.";
    if (input.lead && !yt) {
      return "The homepage main spot needs a YouTube link. Add one, or pick a Top stories place instead.";
    }
    row.priority = p ? Number(p) : null;
    if (input.publishAt.trim()) {
      const at = fromIstInput(input.publishAt);
      if (!at) return "Check the publish time.";
      row.published_at = at;
    } else if (action === "publish") {
      row.published_at = null; // the database stamps it now
    }
  }
  return row;
}

function friendly(error: { code?: string; message: string }) {
  if (error.code === "23505" && error.message.includes("slug")) {
    return "Another story already uses this web address. Change the address and try again.";
  }
  if (error.code === "23505" && error.message.includes("lead")) {
    return "Another editor just chose a different lead story. Refresh and try again.";
  }
  if (error.code === "42501" && !error.message.startsWith("Only editors") && !error.message.startsWith("This story is in review")) {
    return "You don't have permission to do that with this story.";
  }
  if (error.message.includes("stories_photo_shape")) return "The photo needs an https link, a description and a credit.";
  return error.message;
}

async function staff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: role } = await supabase.rpc("staff_role");
  return { supabase, user, role: (role as string | null) ?? null };
}

function refresh(id?: string) {
  // Public pages cache stories for a minute under this tag (lib/sj24/content.ts).
  revalidateTag("stories");
  revalidatePath("/newsroom/stories");
  if (id) revalidatePath(`/newsroom/stories/${id}`);
}

/** Creates (no id) or changes a story, and moves it to its next stage. */
export async function saveStory(id: string | null, input: StoryInput, action: StoryAction, note?: string): Promise<StoryResult> {
  const { supabase, role } = await staff();
  if (role !== "admin" && role !== "editor" && role !== "reporter") {
    return { error: "Only SJ24's reporters, editors and admins can write stories." };
  }
  const isEditor = role !== "reporter";
  if (!isEditor && !["save", "submit", "withdraw"].includes(action)) {
    return { error: "Only an editor can do that." };
  }

  // Taking a story back from review only moves it: the database refuses a reporter's
  // edits while it's in review, and the form may differ in ways the reporter didn't mean.
  if (action === "withdraw") {
    if (!id) return { error: "Save the story first." };
    let q = supabase.from("stories").update({ status: "draft" }).eq("id", id);
    if (input.version !== null) q = q.eq("version", input.version);
    const { data, error } = await q.select("id, version");
    if (error) return { error: friendly(error) };
    if (!data?.length) return { error: await missing(supabase, id, input.version) };
    refresh(id);
    return { error: null, id, version: data[0]!.version as number };
  }

  const built = buildRow(input, action, isEditor);
  if (typeof built === "string") return { error: built };
  const row = built;

  const next = NEXT_STATUS[action];
  if (next) row.status = next;
  if (action === "send_back") {
    const text = note?.trim();
    if (!text) return { error: "Tell the reporter what to change." };
    row.editor_note = text;
  }

  try {
    // Where the story stands now, to check the version and work out the homepage spot.
    type Current = { status: StoryStatus; version: number; published_at: string | null };
    let current: Current | null = null;
    if (id) {
      const { data, error } = await supabase.from("stories").select("status, version, published_at").eq("id", id).maybeSingle();
      if (error) return { error: friendly(error) };
      if (!data) return { error: "This story was deleted, or you can no longer change it. Refresh the page." };
      current = data as Current;
      if (input.version !== null && current.version !== input.version) return { error: CONFLICT };
    }

    // The main spot: the lead now if the story will be live, or the lead the moment it goes live
    // if it's scheduled. Only editors set it; the database refuses it from anyone else.
    const after: StoryStatus = next ?? current?.status ?? "draft";
    if (isEditor) {
      if (input.lead) {
        if (after !== "published" && !next) {
          return { error: "The main spot is for published stories. Choose it when you publish or schedule the story." };
        }
        if (after !== "published") {
          // Unpublished, archived or sent back: it gives up the spot.
          row.lead = false;
          row.lead_next = false;
        } else {
          const at = (row.published_at as string | null | undefined) ?? current?.published_at ?? null;
          const scheduled = Boolean(at && Date.parse(at) > Date.now());
          row.lead = !scheduled;
          row.lead_next = scheduled;
        }
      } else {
        row.lead = false;
        row.lead_next = false;
      }
    } else if (next && next !== "published") {
      row.lead = false;
    }

    // An automatic address that's taken gets a number on the end instead of an error.
    const base = row.slug as string;
    for (let n = 1; n <= 6; n++) {
      if (n > 1) row.slug = `${base.slice(0, 116)}-${n}`;
      if (!id) {
        if (!row.status) row.status = "draft";
        const { data, error } = await supabase.from("stories").insert(row).select("id, version, slug, slug_auto").single();
        if (error && retrySlug(error, input, n)) continue;
        if (error) return { error: friendly(error) };
        refresh(data.id);
        return { error: null, id: data.id, version: data.version as number, slug: data.slug as string, slugAuto: data.slug_auto as boolean };
      }
      let q = supabase.from("stories").update(row).eq("id", id);
      if (input.version !== null) q = q.eq("version", input.version);
      const { data, error } = await q.select("id, version, slug, slug_auto");
      if (error && retrySlug(error, input, n)) continue;
      if (error) return { error: friendly(error) };
      if (!data?.length) return { error: await missing(supabase, id, input.version) };
      refresh(id);
      const r = data[0]!;
      return { error: null, id, version: r.version as number, slug: r.slug as string, slugAuto: r.slug_auto as boolean };
    }
    return { error: friendly({ code: "23505", message: "slug" }) };
  } catch {
    return { error: "Couldn't save. Check your connection and try again." };
  }
}

function retrySlug(error: { code?: string; message: string }, input: StoryInput, n: number) {
  return error.code === "23505" && error.message.includes("slug") && input.slugAuto && n < 6;
}

/** Why an update changed nothing: someone saved first, or the story is gone or out of reach. */
async function missing(supabase: Awaited<ReturnType<typeof createClient>>, id: string, version: number | null) {
  const { data } = await supabase.from("stories").select("version").eq("id", id).maybeSingle();
  if (data && version !== null && data.version !== version) return CONFLICT;
  return "This story was deleted, or you can no longer change it. Refresh the page.";
}

/** Admins only (the database refuses everyone else). */
export async function deleteStory(id: string): Promise<StoryResult> {
  const { supabase, role } = await staff();
  if (role !== "admin") return { error: "Only an admin can delete a story. Archive it instead." };
  const { data, error } = await supabase.from("stories").delete().eq("id", id).select("id");
  if (error) return { error: friendly(error) };
  if (!data?.length) return { error: "This story was already deleted." };
  refresh();
  return { error: null };
}

/** One language's words of a story, as the editor sends them to be translated. */
export type StoryTexts = {
  headline: string;
  subheadline: string;
  body: string;
  photoAlt: string;
  photoCaption: string;
  correction: string;
};

export type TranslateOutput = { error: string } | ({ error: null; engine: Engine } & StoryTexts);

const LANG_NAMES = { as: "Assamese", en: "English" } as const;

/**
 * Machine-translates a story's words between Assamese and English, paragraph by paragraph,
 * so both keep the same number of paragraphs. Staff only: it spends the shared quota.
 */
export async function translateStory(input: StoryTexts, from: "as" | "en"): Promise<TranslateOutput> {
  const { role } = await staff();
  if (role !== "admin" && role !== "editor" && role !== "reporter") {
    return { error: "Only SJ24's reporters, editors and admins can translate stories." };
  }
  if (from !== "as" && from !== "en") return { error: "Choose a language to translate from." };
  const to = from === "as" ? "en" : "as";
  const paragraphs = splitParagraphs(input.body);
  const fields = [input.headline, input.subheadline, input.photoAlt, input.photoCaption, input.correction];
  if (![...fields, ...paragraphs].some((t) => t.trim())) return { error: `Write the ${LANG_NAMES[from]} first.` };
  const total = [...fields, ...paragraphs].reduce((n, t) => n + t.length, 0);
  if (total > 60_000) return { error: "This story is too long to translate in one go. Translate it in parts." };

  const res = await translateTexts([...fields, ...paragraphs], from, to);
  if ("error" in res) return { error: res.error };
  const [headline, subheadline, photoAlt, photoCaption, correction, ...body] = res.texts;
  return {
    error: null,
    engine: res.engine,
    headline: headline ?? "",
    subheadline: subheadline ?? "",
    body: body.join("\n\n"),
    photoAlt: photoAlt ?? "",
    photoCaption: photoCaption ?? "",
    correction: correction ?? "",
  };
}
