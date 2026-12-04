"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteStory, saveStory, translateStory, type StoryInput } from "@/app/story-actions";
import { categories, districts } from "@/lib/sj24/catalog";
import { createClient } from "@/lib/supabase/client";
import {
  KIND_LABELS,
  MAX_PHOTO_BYTES,
  STAGE_LABELS,
  STORY_MEDIA_BUCKET,
  TONES,
  canEditStory,
  isEditor as isEditorRole,
  istLabel,
  slugify,
  toIstInput,
  unchecked,
  type StoryAction,
  type StoryKind,
  type StoryRow,
} from "@/lib/stories";
import type { Role } from "@/lib/types";

/** What a new story can start with, e.g. a lead picked on SJ24 Desk. */
export type StoryPrefill = { district?: string; sources?: string };

function initialInput(story: StoryRow | null, userName: string, prefill?: StoryPrefill): StoryInput {
  return {
    slug: story?.slug ?? "",
    kind: story?.kind ?? "story",
    category: story?.category ?? "assam",
    district: story ? (story.district ?? "") : (prefill?.district ?? ""),
    headlineEn: story?.headline_en ?? "",
    headlineAs: story?.headline_as ?? "",
    subheadlineEn: story?.subheadline_en ?? "",
    subheadlineAs: story?.subheadline_as ?? "",
    bodyEn: (story?.body ?? []).map((p) => p.en).filter(Boolean).join("\n\n"),
    bodyAs: (story?.body ?? []).map((p) => p.as).filter(Boolean).join("\n\n"),
    byline: story?.byline ?? userName,
    sources: story ? (story.sources ?? []).map((s) => `${s.name} | ${s.url}`).join("\n") : (prefill?.sources ?? ""),
    youtube: story?.youtube_id ? `https://www.youtube.com/watch?v=${story.youtube_id}` : "",
    youtubeChannel: story?.youtube_channel ?? "",
    tone: story?.tone ?? "navy",
    photoSrc: story?.photo?.src ?? "",
    photoAltEn: story?.photo?.alt.en ?? "",
    photoAltAs: story?.photo?.alt.as ?? "",
    photoCaptionEn: story?.photo?.caption?.en ?? "",
    photoCaptionAs: story?.photo?.caption?.as ?? "",
    photoCredit: story?.photo?.credit ?? "",
    photoCreditUrl: story?.photo?.creditUrl ?? "",
    publishAt: story?.status === "published" ? toIstInput(story.published_at) : "",
    lead: story?.lead ?? false,
    priority: story?.priority != null ? String(story.priority) : "",
    correctionEn: story?.correction_en ?? "",
    correctionAs: story?.correction_as ?? "",
    enOrigin: story?.en_origin ?? "written",
    asOrigin: story?.as_origin ?? "written",
    slugAuto: story ? story.slug_auto : true,
    version: story?.version ?? null,
  };
}

/** The form as saved, for telling whether anything has changed since. */
function snapshot(f: StoryInput) {
  return JSON.stringify({ ...f, version: null });
}

const ENGINE_NAMES = { bhashini: "Bhashini", google: "Google", mymemory: "MyMemory" } as const;

const DONE: Partial<Record<StoryAction, string>> = {
  save: "Saved.",
  submit: "Sent to the editors for review.",
  withdraw: "Taken back to your drafts.",
  publish: "Published.",
  send_back: "Sent back to the reporter.",
  unpublish: "Taken off the site. It's a draft again.",
  archive: "Archived.",
  restore: "Back in drafts.",
};

function ordinal(n: number) {
  return ["", "1st", "2nd", "3rd", "4th", "5th"][n] ?? `${n}th`;
}

export function StoryEditor({
  story,
  role,
  userId,
  userName,
  prefill,
}: {
  story: StoryRow | null;
  role: Role;
  userId: string;
  userName: string;
  prefill?: StoryPrefill;
}) {
  const router = useRouter();
  const [form, setForm] = useState<StoryInput>(() => initialInput(story, userName, prefill));
  // What was last saved. Anything different is unsaved, and leaving asks first.
  const [saved, setSaved] = useState(() => snapshot(initialInput(story, userName, prefill)));
  const dirty = snapshot(form) !== saved;
  // A language filled in by machine this session (or saved that way) offers the "checked" tick.
  const [machineSeen, setMachineSeen] = useState({
    en: story?.en_origin === "machine",
    as: story?.as_origin === "machine",
  });
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lang, setLang] = useState<"en" | "as">("as");
  const [translating, setTranslating] = useState(false);
  const [confirmTranslate, setConfirmTranslate] = useState(false);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;

  const editor = isEditorRole(role);
  const status = story?.status ?? "draft";
  const stage = story?.stage ?? "draft";
  const editable = !story || canEditStory(role, userId, story);
  // A live story's address is already shared; changing it breaks links.
  // Reporters can't change it; editors can, and the old address then redirects.
  const wasPublished = status === "published" || status === "archived";
  const slugLocked = wasPublished && !editor;
  const busy = pending || uploading || translating;

  // The homepage spot: "lead" for the main spot, "1".."5" for Top stories, "" for none.
  const slot = form.lead ? "lead" : form.priority.trim();
  const customSlot = !form.lead && slot !== "" && !["1", "2", "3", "4", "5"].includes(slot);
  const needsYoutube = form.lead && !form.youtube.trim();
  function pickSlot(value: string) {
    setDone(null);
    setForm((f) => (value === "lead" ? { ...f, lead: true, priority: "" } : { ...f, lead: false, priority: value }));
  }

  function set<K extends keyof StoryInput>(key: K, value: StoryInput[K]) {
    setDone(null);
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "headlineEn" && f.slugAuto) next.slug = slugify(String(value));
      return next;
    });
  }

  // Leaving with unsaved changes (closing the tab, reloading) asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const goesLive = (action: StoryAction) => action === "publish" || (action === "save" && status === "published");

  function run(action: StoryAction) {
    setError(null);
    setDone(null);
    if (action === "send_back" && !note.trim()) {
      setShowNote(true);
      return setError("Tell the reporter what to change.");
    }
    if (editor && goesLive(action) && unchecked({ en_origin: form.enOrigin, as_origin: form.asOrigin })) {
      return setError("Read the machine translation, fix names and facts, and tick \"I've checked the translation\" first.");
    }
    const sent = form;
    startTransition(async () => {
      try {
        const res = await saveStory(story?.id ?? null, sent, action, note);
        if (res.error) return setError(res.error);
        // The database may have made the address final; keep the form in step with what's saved.
        const now: StoryInput = {
          ...sent,
          version: res.version ?? sent.version,
          slug: res.slug ?? sent.slug,
          slugAuto: res.slugAuto ?? sent.slugAuto,
        };
        setForm(now);
        setSaved(snapshot(now));
        setDone(DONE[action] ?? "Saved.");
        setShowNote(false);
        setNote("");
        if (!story && res.id) router.replace(`/newsroom/stories/${res.id}`);
        else router.refresh();
      } catch {
        setError("Couldn't save. Check your connection and try again.");
      }
    });
  }

  function remove() {
    if (!story) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteStory(story.id);
      if (res.error) return setError(res.error);
      router.replace("/newsroom/stories");
    });
  }

  const KEYS = {
    en: { headline: "headlineEn", subheadline: "subheadlineEn", body: "bodyEn", photoAlt: "photoAltEn", photoCaption: "photoCaptionEn", correction: "correctionEn" },
    as: { headline: "headlineAs", subheadline: "subheadlineAs", body: "bodyAs", photoAlt: "photoAltAs", photoCaption: "photoCaptionAs", correction: "correctionAs" },
  } as const;
  const LANG_LABEL = { en: "English", as: "অসমীয়া" } as const;
  // The button translates from the tab you're on into the other language.
  const from = lang;
  const to = lang === "as" ? "en" : "as";
  const hasText = (l: "en" | "as") => Object.values(KEYS[l]).some((k) => form[k].trim());
  const hasSource = hasText(from);

  /** Fills the other language's fields from this one, for a person to check before publishing. */
  async function translate() {
    setError(null);
    setDone(null);
    setConfirmTranslate(false);
    setTranslating(true);
    const src = KEYS[from];
    const dst = KEYS[to];
    try {
      const res = await translateStory(
        {
          headline: form[src.headline],
          subheadline: form[src.subheadline],
          body: form[src.body],
          photoAlt: form[src.photoAlt],
          photoCaption: form[src.photoCaption],
          correction: editor ? form[src.correction] : "",
        },
        from,
      );
      if (res.error !== null) return setError(res.error);
      setForm((f) => {
        const next: StoryInput = {
          ...f,
          [dst.headline]: res.headline,
          [dst.subheadline]: res.subheadline,
          [dst.body]: res.body,
          [dst.photoAlt]: res.photoAlt,
          [dst.photoCaption]: res.photoCaption,
          ...(editor ? { [dst.correction]: res.correction } : {}),
        };
        next[to === "en" ? "enOrigin" : "asOrigin"] = "machine";
        if (to === "en" && f.slugAuto) next.slug = slugify(res.headline);
        return next;
      });
      setMachineSeen((m) => ({ ...m, [to]: true }));
      setLang(to);
      setDone(
        `${to === "en" ? "English" : "Assamese"} filled in by machine translation (${ENGINE_NAMES[res.engine]}). Read it through and fix names and facts, then save.`,
      );
    } catch {
      setError("Couldn't translate. Check your connection and try again.");
    } finally {
      setTranslating(false);
    }
  }

  async function upload(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose a photo (JPG, PNG or WebP).");
    if (file.size > MAX_PHOTO_BYTES) return setError("That photo is over 10 MB. Choose a smaller one.");
    setUploading(true);
    try {
      const supabase = createClient();
      const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${userId}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upError } = await supabase.storage
        .from(STORY_MEDIA_BUCKET)
        .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (upError) {
        return setError(
          upError.message.includes("not found")
            ? "Photo uploads aren't switched on yet (migration 0011). Paste a photo link instead."
            : `Couldn't upload the photo: ${upError.message}`,
        );
      }
      const { data } = supabase.storage.from(STORY_MEDIA_BUCKET).getPublicUrl(path);
      setForm((f) => ({ ...f, photoSrc: data.publicUrl, photoCredit: f.photoCredit || `SJ24 / ${userName}` }));
      setDone(null);
    } catch {
      setError("Couldn't upload the photo. Check your connection and try again.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const kinds = Object.keys(KIND_LABELS) as StoryKind[];
  const as = lang === "as";
  // The English and Assamese versions of one field share a slot; the switch at the top picks which.
  const L = <E extends keyof StoryInput, A extends keyof StoryInput>(en: E, asKey: A) => (as ? asKey : en);
  const langAttr = as ? "as" : undefined;
  const asDone = Boolean(form.headlineAs.trim() && form.bodyAs.trim());
  const enDone = Boolean(form.headlineEn.trim() && form.bodyEn.trim());

  // The one or two buttons that move the story on; everything rarer sits below the form.
  const primary: { label: string; action: StoryAction | "note"; tone: "cta" | "outline" | "ghost" }[] = [];
  if (!editor && editable && status === "draft") primary.push({ label: "Send for review", action: "submit", tone: "cta" });
  if (!editor && story && status === "review" && story.author_id === userId)
    primary.push({ label: "Take back to drafts", action: "withdraw", tone: "outline" });
  if (editor && status === "review")
    primary.push(showNote ? { label: "Send back with note", action: "send_back", tone: "outline" } : { label: "Send back…", action: "note", tone: "outline" });
  if (editor && status !== "published" && status !== "archived")
    primary.push({ label: form.publishAt ? "Schedule" : "Publish now", action: "publish", tone: "cta" });
  if (editor && status === "archived") primary.push({ label: "Restore to drafts", action: "restore", tone: "outline" });

  const hasMore: boolean = Boolean(story) && ((editor && status !== "archived") || role === "admin");

  return (
    <main className="feed desk desk-editor">
      <div className="feed-head">
        <h1>{story ? "Edit story" : "New story"}</h1>
        <Link
          href="/newsroom/stories"
          className="btn btn-ghost btn-sm"
          onClick={(e) => {
            if (dirty && !window.confirm("You have changes that aren't saved. Leave without saving?")) e.preventDefault();
          }}
        >
          ← All stories
        </Link>
      </div>

      {story && (
        <p className="desk-status">
          <span className={`stage stage-${stage}`}>{STAGE_LABELS[stage]}</span>
          {story.lead && <span className="pin-tag">Homepage lead</span>}
          {story.lead_next && <span className="pin-tag">Becomes the homepage lead when it goes live</span>}
          {unchecked(story) && <span className="pin-tag pin-tag-warn">Translation not checked</span>}
          {stage === "scheduled" && story.published_at && <span>Goes live {istLabel(story.published_at)}</span>}
          {stage === "live" && story.published_at && (
            <>
              <span>Live since {istLabel(story.published_at)}</span>
              <a href={`/news/${story.slug}`} target="_blank" rel="noopener noreferrer">
                View on the site
              </a>
            </>
          )}
          {editor && story.author && <span>Filed by {story.author.full_name}</span>}
        </p>
      )}

      {story?.editor_note && stage === "sent_back" && (
        <p className="note desk-sent-back" role="status">
          <strong>Editor&apos;s note:</strong> {story.editor_note}
        </p>
      )}

      {!editable && (
        <p className="note" role="status">
          {status === "review"
            ? "This story is with the editors. Take it back to your drafts to change it."
            : "This story is published or archived, so only an editor can change it now."}
        </p>
      )}

      <form
        className="desk-form"
        onSubmit={(e) => {
          e.preventDefault();
          run("save");
        }}
      >
        <div className="desk-langbar" role="group" aria-label="Language you're writing in">
          <div className="desk-seg">
            <button type="button" aria-pressed={as} onClick={() => { setLang("as"); setConfirmTranslate(false); }} lang="as">
              অসমীয়া {asDone && <span aria-label="written">✓</span>}
            </button>
            <button type="button" aria-pressed={!as} onClick={() => { setLang("en"); setConfirmTranslate(false); }}>
              English {enDone && <span aria-label="written">✓</span>}
            </button>
          </div>
          <div className="desk-translate">
            {confirmTranslate ? (
              <>
                <span lang={to === "as" ? "as" : undefined}>Replace the {LANG_LABEL[to]} that&apos;s already written?</span>
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={translate}>
                  Replace
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmTranslate(false)}>
                  Keep
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={!editable || busy || !hasSource}
                aria-busy={translating}
                title={hasSource ? `Fill the ${LANG_LABEL[to]} from the ${LANG_LABEL[from]}` : `Write the ${LANG_LABEL[from]} first`}
                onClick={() => (hasText(to) ? setConfirmTranslate(true) : translate())}
              >
                {translating ? "Translating…" : `Translate ${LANG_LABEL[from]} → ${LANG_LABEL[to]}`}
              </button>
            )}
          </div>
        </div>

        <fieldset disabled={!editable || busy} className="desk-fieldset">
          <section className="card desk-card" aria-labelledby={id("words")}>
            <h2 id={id("words")} className="visually-hidden">
              Headline and story
            </h2>
            <div className="field">
              <label htmlFor={id("h")}>Headline</label>
              <input
                key={`h-${lang}`}
                id={id("h")}
                className="input desk-headline"
                lang={langAttr}
                placeholder={as ? "অসমীয়া শিৰোনাম" : "What happened, in one line"}
                value={form[L("headlineEn", "headlineAs")]}
                onChange={(e) => set(L("headlineEn", "headlineAs"), e.target.value)}
                maxLength={200}
              />
            </div>
            <div className="field">
              <label htmlFor={id("s")}>
                Summary <span className="optional">(optional)</span>
              </label>
              <textarea
                key={`s-${lang}`}
                id={id("s")}
                className="textarea desk-short"
                lang={langAttr}
                placeholder="One or two sentences under the headline"
                value={form[L("subheadlineEn", "subheadlineAs")]}
                onChange={(e) => set(L("subheadlineEn", "subheadlineAs"), e.target.value)}
                maxLength={400}
              />
            </div>
            <div className="field">
              <label htmlFor={id("b")}>Story</label>
              <textarea
                key={`b-${lang}`}
                id={id("b")}
                className="textarea desk-body"
                lang={langAttr}
                placeholder="Write the story here. Leave an empty line between paragraphs."
                value={form[L("bodyEn", "bodyAs")]}
                onChange={(e) => set(L("bodyEn", "bodyAs"), e.target.value)}
                aria-describedby={id("bhelp")}
              />
              <small id={id("bhelp")} className="desk-help">
                {as
                  ? "Write in Assamese, then press Translate at the top to fill the English. Both are needed before the story goes on."
                  : "Check the English, or write it here and press Translate to fill the Assamese. Keep the same number of paragraphs in both."}
              </small>
            </div>
          </section>

          <section className="card desk-card" aria-labelledby={id("place")}>
            <h2 id={id("place")} className="section-title">
              Details
            </h2>
            <div className="field">
              <span className="desk-label" id={id("kindl")}>
                Kind
              </span>
              <div className="desk-seg desk-seg-wide" role="group" aria-labelledby={id("kindl")}>
                {kinds.map((k) => (
                  <button key={k} type="button" aria-pressed={form.kind === k} onClick={() => set("kind", k)}>
                    {k === "photo" ? "Photo" : KIND_LABELS[k]}
                  </button>
                ))}
              </div>
            </div>
            <div className="desk-grid">
              <div className="field">
                <label htmlFor={id("cat")}>Section</label>
                <select id={id("cat")} className="input" value={form.category} onChange={(e) => set("category", e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={id("dist")}>District</label>
                <select id={id("dist")} className="input" value={form.district} onChange={(e) => set("district", e.target.value)}>
                  <option value="">None</option>
                  {districts.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field desk-wide">
                <label htmlFor={id("by")}>Byline</label>
                <input id={id("by")} className="input" value={form.byline} onChange={(e) => set("byline", e.target.value)} maxLength={120} />
              </div>
            </div>
            {form.kind === "video" && (
              <div className="field">
                <label htmlFor={id("yt")}>YouTube link</label>
                <input id={id("yt")} className="input" type="url" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" value={form.youtube} onChange={(e) => set("youtube", e.target.value)} />
              </div>
            )}
          </section>

          <section className="card desk-card" aria-labelledby={id("media")}>
            <h2 id={id("media")} className="section-title">
              Photo{form.kind === "photo" ? "" : <span className="optional"> (optional)</span>}
            </h2>
            <input
              ref={fileRef}
              id={id("file")}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="file-input"
              onChange={(e) => upload(e.target.files?.[0])}
            />
            {form.photoSrc ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={form.photoSrc} alt={form.photoAltEn || "Story photo"} className="desk-photo-preview" />
                <div className="desk-photo-actions">
                  <label htmlFor={id("file")} className="btn btn-outline btn-sm">
                    {uploading ? "Uploading…" : "Replace"}
                  </label>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => set("photoSrc", "")}>
                    Remove
                  </button>
                </div>
                <div className="field">
                  <label htmlFor={id("palt")}>What the photo shows</label>
                  <input
                    key={`palt-${lang}`}
                    id={id("palt")}
                    className="input"
                    lang={langAttr}
                    placeholder="For readers who can't see it"
                    value={form[L("photoAltEn", "photoAltAs")]}
                    onChange={(e) => set(L("photoAltEn", "photoAltAs"), e.target.value)}
                    maxLength={300}
                  />
                </div>
                <div className="field">
                  <label htmlFor={id("pcap")}>
                    Caption <span className="optional">(optional)</span>
                  </label>
                  <input
                    key={`pcap-${lang}`}
                    id={id("pcap")}
                    className="input"
                    lang={langAttr}
                    value={form[L("photoCaptionEn", "photoCaptionAs")]}
                    onChange={(e) => set(L("photoCaptionEn", "photoCaptionAs"), e.target.value)}
                    maxLength={300}
                  />
                </div>
                <div className="field">
                  <label htmlFor={id("pcr")}>Photo credit</label>
                  <input id={id("pcr")} className="input" placeholder="SJ24 / Your name, or the photographer and licence" value={form.photoCredit} onChange={(e) => set("photoCredit", e.target.value)} maxLength={200} />
                </div>
              </>
            ) : (
              <label htmlFor={id("file")} className="desk-drop">
                <strong>{uploading ? "Uploading…" : "Add a photo"}</strong>
                <span>JPG, PNG or WebP, up to 10 MB</span>
              </label>
            )}
          </section>

          <details className="card desk-card desk-more">
            <summary>More options</summary>
            <p className="desk-help">Sources, web address, links. All optional.</p>
            <div className="field">
              <label htmlFor={id("src")}>Sources, one per line</label>
              <textarea
                id={id("src")}
                className="textarea desk-short"
                placeholder="Assam Cabinet press release | https://…"
                value={form.sources}
                onChange={(e) => set("sources", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor={id("slug")}>Web address</label>
              <div className="desk-slug">
                <span aria-hidden="true">sj24.in/news/</span>
                <input
                  id={id("slug")}
                  className="input"
                  value={form.slug}
                  disabled={slugLocked}
                  onChange={(e) => {
                    const v = e.target.value.toLowerCase();
                    setDone(null);
                    // Cleared: back to the automatic address.
                    setForm((f) => (v ? { ...f, slug: v, slugAuto: false } : { ...f, slug: slugify(f.headlineEn), slugAuto: true }));
                  }}
                  maxLength={120}
                />
              </div>
              <small className="desk-help">
                {slugLocked
                  ? "Only an editor can change a published story's address."
                  : wasPublished
                    ? "Change it only to fix a bad address: links to the old one will redirect here."
                    : form.slugAuto
                      ? "Follows the English headline until the story is published, then stays fixed."
                      : "You set this address. Clear it to go back to one made from the English headline."}
              </small>
            </div>
            <div className="desk-grid">
              {form.kind !== "video" && (
                <div className="field">
                  <label htmlFor={id("yt")}>YouTube link</label>
                  <input id={id("yt")} className="input" type="url" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" value={form.youtube} onChange={(e) => set("youtube", e.target.value)} />
                </div>
              )}
              <div className="field">
                <label htmlFor={id("ytc")}>YouTube channel name</label>
                <input id={id("ytc")} className="input" value={form.youtubeChannel} onChange={(e) => set("youtubeChannel", e.target.value)} maxLength={120} />
              </div>
              <div className="field">
                <label htmlFor={id("psrc")}>Photo link instead of uploading</label>
                <input id={id("psrc")} className="input" type="url" inputMode="url" placeholder="https://" value={form.photoSrc} onChange={(e) => set("photoSrc", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={id("pcru")}>Photo credit link</label>
                <input id={id("pcru")} className="input" type="url" inputMode="url" placeholder="https://" value={form.photoCreditUrl} onChange={(e) => set("photoCreditUrl", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={id("tone")}>Colour when there&apos;s no photo</label>
                <select id={id("tone")} className="input" value={form.tone} onChange={(e) => set("tone", e.target.value as StoryInput["tone"])}>
                  {TONES.map((t) => (
                    <option key={t} value={t}>
                      {t[0]!.toUpperCase() + t.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </details>

          {editor && (
            <details className="card desk-card desk-more" open={Boolean(form.publishAt || form.lead || form.priority || form.correctionEn || form.correctionAs)}>
              <summary>Publishing (editors)</summary>
              <div className="desk-grid">
                <div className="field">
                  <label htmlFor={id("at")}>Publish time (India time)</label>
                  <input id={id("at")} className="input" type="datetime-local" value={form.publishAt} onChange={(e) => set("publishAt", e.target.value)} />
                  <small className="desk-help">Empty publishes now. A future time schedules it.</small>
                </div>
              </div>
              <div className="field">
                <label htmlFor={id("slot")}>Where it shows on the homepage</label>
                <select id={id("slot")} className="input" value={slot} onChange={(e) => pickSlot(e.target.value)}>
                  <option value="lead" disabled={status === "archived"}>
                    Main spot (big video at the top) – needs a YouTube link
                  </option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={String(n)}>
                      Top stories #{n} – {n === 1 ? "first in the list beside the main spot" : `${ordinal(n)} in the list beside the main spot`}
                    </option>
                  ))}
                  {customSlot && <option value={form.priority}>Order {form.priority} – below the top 5</option>}
                  <option value="">None – shows by time, newest first</option>
                </select>
                <small className="desk-help">
                  {slot === "lead"
                    ? needsYoutube
                      ? "Add the YouTube link below. The main spot plays the video."
                      : form.publishAt && Date.parse(`${form.publishAt}:00+05:30`) > Date.now()
                        ? "Takes the main spot the moment it goes live. Until then the current main story stays."
                        : status === "published"
                          ? "Replaces the current main story. Only one story holds this spot."
                          : "Takes the main spot when you publish. Only one story holds this spot."
                    : slot
                      ? "If two stories share a number, the newer one goes first. Article pages list the top 5 too."
                      : "Goes in Latest news and its section, not in Top stories."}
                </small>
              </div>
              {slot === "lead" && form.kind !== "video" && (
                <div className="field">
                  <label htmlFor={id("yt2")}>YouTube link for the main spot</label>
                  <input id={id("yt2")} className="input" type="url" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" value={form.youtube} onChange={(e) => set("youtube", e.target.value)} />
                </div>
              )}
              <div className="field">
                <label htmlFor={id("cor")}>Correction</label>
                <textarea
                  key={`cor-${lang}`}
                  id={id("cor")}
                  className="textarea desk-short"
                  lang={langAttr}
                  placeholder="Shown under the story when you fix a mistake"
                  value={form[L("correctionEn", "correctionAs")] ?? ""}
                  onChange={(e) => set(L("correctionEn", "correctionAs"), e.target.value)}
                />
              </div>
            </details>
          )}
        </fieldset>

        {hasMore && (
          <div className="desk-rare">
            {editor && status === "published" && (
              <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run("unpublish")}>
                Unpublish
              </button>
            )}
            {editor && story && status !== "archived" && (
              <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run("archive")}>
                Archive
              </button>
            )}
            {role === "admin" && story && (
              <span className="desk-delete">
                {confirmDelete ? (
                  <>
                    <span>Delete for good?</span>
                    <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={remove}>
                      Delete
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(false)}>
                      Keep
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setConfirmDelete(true)}>
                    Delete
                  </button>
                )}
              </span>
            )}
          </div>
        )}

        <div className="desk-actions">
          {showNote && (
            <div className="field desk-note-field">
              <label htmlFor={id("note")}>Note to the reporter</label>
              <textarea id={id("note")} className="textarea desk-short" value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
            </div>
          )}
          {(["en", "as"] as const)
            .filter((l) => machineSeen[l] && form[l === "en" ? "enOrigin" : "asOrigin"] !== "written")
            .map((l) => {
              const key = l === "en" ? "enOrigin" : "asOrigin";
              return (
                <label key={l} className="desk-check">
                  <input
                    type="checkbox"
                    checked={form[key] === "checked"}
                    disabled={!editable || busy}
                    onChange={(e) => {
                      const v = e.target.checked ? "checked" : "machine";
                      setDone(null);
                      setForm((f) => ({ ...f, [key]: v }));
                    }}
                  />
                  <span>
                    I&apos;ve checked the {LANG_LABEL[l]} translation: read it all and fixed names, places and facts.
                    {form[key] === "machine" && " It can't be published until then."}
                  </span>
                </label>
              );
            })}
          {dirty && !pending && (
            <p className="desk-help" role="status">
              Unsaved changes
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {done && (
            <p className="note" role="status">
              {done}
            </p>
          )}
          <div className="desk-buttons">
            {editable && (
              <button type="submit" className="btn btn-outline" disabled={busy} aria-busy={pending}>
                {status === "published" ? "Save changes" : "Save draft"}
              </button>
            )}
            {primary.map((b) => (
              <button
                key={b.label}
                type="button"
                className={`btn btn-${b.tone}`}
                disabled={busy}
                onClick={() => (b.action === "note" ? setShowNote(true) : run(b.action))}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </form>
    </main>
  );
}
