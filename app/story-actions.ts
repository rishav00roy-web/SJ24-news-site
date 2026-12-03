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
  slugify,
  splitParagraphs,
  youtubeId,
  type StoryAction,
  type StoryKind,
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
};

export type StoryResult = { error: string | null; id?: string };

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

  const slug = input.slug.trim() || slugify(headlineEn) || `story-${Date.now().toString(36)}`;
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
    row.lead = input.lead;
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
  if (error.code === "42501") return "You don't have permission to do that with this story.";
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
    const { data, error } = await supabase.from("stories").update({ status: "draft" }).eq("id", id).select("id");
    if (error) return { error: friendly(error) };
    if (!data?.length) return { error: "This story was deleted, or you can no longer change it. Refresh the page." };
    refresh(id);
    return { error: null, id };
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
  if (next && next !== "published") row.lead = false;

  try {
    if (!id) {
      if (!row.status) row.status = "draft";
      const { data, error } = await supabase.from("stories").insert(row).select("id").single();
      if (error) return { error: friendly(error) };
      refresh(data.id);
      return { error: null, id: data.id };
    }
    const { data, error } = await supabase.from("stories").update(row).eq("id", id).select("id");
    if (error) return { error: friendly(error) };
    if (!data?.length) return { error: "This story was deleted, or you can no longer change it. Refresh the page." };
    refresh(id);
    return { error: null, id };
  } catch {
    return { error: "Couldn't save. Check your connection and try again." };
  }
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
