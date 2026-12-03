// The newsroom's view of a story: the row as editors and reporters see it,
// the stages it moves through, and small helpers shared by the dashboard,
// the editor and its server actions. Who may do what is enforced by the
// database (migrations 0005-0007); these only decide what the screens offer.
import type { Role } from "./types";

export type StoryStatus = "draft" | "review" | "published" | "archived";
/** stage(story) from 0007: the status, plus "sent back" and "scheduled". */
export type Stage = "draft" | "sent_back" | "review" | "scheduled" | "live" | "archived";
export type StoryKind = "story" | "video" | "photo";
export type Tone = "navy" | "red" | "saffron" | "green" | "teal" | "stone";
/** Who wrote a language's text (0015): a person, a machine, or a machine checked by a person. */
export type Origin = "written" | "machine" | "checked";

export type StoryPhoto = {
  src: string;
  alt: { en: string; as: string };
  caption?: { en: string; as: string };
  credit: string;
  creditUrl?: string;
  focus?: "top" | "bottom";
};

export type StoryRow = {
  id: string;
  slug: string;
  status: StoryStatus;
  stage: Stage;
  kind: StoryKind;
  category: string;
  district: string | null;
  headline_en: string;
  headline_as: string;
  subheadline_en: string;
  subheadline_as: string;
  body: { en: string; as: string }[];
  byline: string;
  sources: { name: string; url: string }[];
  youtube_id: string | null;
  youtube_channel: string | null;
  tone: Tone;
  lead: boolean;
  /** Becomes the homepage lead when this scheduled story goes live. */
  lead_next: boolean;
  priority: number | null;
  correction_en: string | null;
  correction_as: string | null;
  editor_note: string | null;
  author_id: string | null;
  photo: StoryPhoto | null;
  published_at: string | null;
  status_changed_at: string;
  en_origin: Origin;
  as_origin: Origin;
  /** The address is still the automatic one, so it can follow the English headline until publishing. */
  slug_auto: boolean;
  previous_slugs: string[];
  /** Goes up on every save; a save from an older version is refused. */
  version: number;
  updated_at: string;
  created_at: string;
  author?: { full_name: string } | null;
};

export const STORY_COLUMNS =
  "id, slug, status, stage, kind, category, district, headline_en, headline_as, subheadline_en, subheadline_as, " +
  "body, byline, sources, youtube_id, youtube_channel, tone, lead, lead_next, priority, correction_en, correction_as, " +
  "editor_note, author_id, photo, published_at, status_changed_at, updated_at, created_at, " +
  "en_origin, as_origin, slug_auto, previous_slugs, version, " +
  "author:profiles!stories_author_id_fkey(full_name)";

export const LIST_COLUMNS =
  "id, slug, status, stage, kind, category, district, headline_en, headline_as, lead, lead_next, editor_note, author_id, " +
  "published_at, status_changed_at, en_origin, as_origin, author:profiles!stories_author_id_fkey(full_name)";

export const STAGE_LABELS: Record<Stage, string> = {
  draft: "Draft",
  sent_back: "Sent back",
  review: "In review",
  scheduled: "Scheduled",
  live: "Live",
  archived: "Archived",
};

export const KIND_LABELS: Record<StoryKind, string> = { story: "Story", video: "Video", photo: "Photo story" };
export const TONES: Tone[] = ["navy", "red", "saffron", "green", "teal", "stone"];

/** Approved roles that work on stories. "member" is read only. */
export function isStaff(role: Role) {
  return role === "admin" || role === "editor" || role === "reporter";
}
export function isEditor(role: Role) {
  return role === "admin" || role === "editor";
}

/** Whether this person may change this story at all (the database has the final say). */
export function canEditStory(role: Role, userId: string, s: Pick<StoryRow, "author_id" | "status">) {
  if (isEditor(role)) return true;
  // A story in review is the editors'; the reporter can only take it back (the database refuses edits).
  return role === "reporter" && s.author_id === userId && s.status === "draft";
}

/** What a button asks the database to do with a story. */
export type StoryAction =
  | "save" // keep the status, save the text
  | "submit" // draft -> review (reporters and editors)
  | "withdraw" // review -> draft
  | "publish" // -> published, now or at the chosen time
  | "send_back" // review -> draft with a note for the reporter
  | "unpublish" // published -> draft
  | "archive" // -> archived
  | "restore"; // archived -> draft

export const NEXT_STATUS: Record<StoryAction, StoryStatus | null> = {
  save: null,
  submit: "review",
  withdraw: "draft",
  publish: "published",
  send_back: "draft",
  unpublish: "draft",
  archive: "archived",
  restore: "draft",
};

/** "Doloo airport approved!" -> "doloo-airport-approved". Empty when nothing Latin is left. */
export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** A placeholder address, used while a story has no English headline yet. */
export function placeholderSlug() {
  return `story-${Date.now().toString(36)}`;
}

/** Whether a language's text came from the machine and nobody has checked it. */
export function unchecked(s: Pick<StoryRow, "en_origin" | "as_origin">) {
  return s.en_origin === "machine" || s.as_origin === "machine";
}

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** A YouTube link or bare ID -> the 11-character ID, or null. */
export function youtubeId(input: string) {
  const v = input.trim();
  if (!v) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
  try {
    const u = new URL(v.startsWith("http") ? v : `https://${v}`);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0] ?? null;
    else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      id = u.searchParams.get("v") ?? u.pathname.match(/\/(?:embed|shorts|live)\/([^/?#]+)/)?.[1] ?? null;
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// Times are typed and shown in India Standard Time, whatever the browser's zone.
const IST_MS = 5.5 * 60 * 60 * 1000;

/** ISO time -> "2026-12-01T09:30" in IST, for <input type="datetime-local">. */
export function toIstInput(iso: string | null) {
  if (!iso) return "";
  return new Date(Date.parse(iso) + IST_MS).toISOString().slice(0, 16);
}

/** "2026-12-01T09:30" typed in IST -> ISO, or null when blank or invalid. */
export function fromIstInput(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const t = Date.parse(`${value}:00+05:30`);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** "1 Dec, 9:30 am" in IST. */
export function istLabel(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Paragraphs typed in a textarea, separated by blank lines. */
export function splitParagraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Storage bucket for photos uploaded from the editor (migration 0011). */
export const STORY_MEDIA_BUCKET = "story-media";
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
