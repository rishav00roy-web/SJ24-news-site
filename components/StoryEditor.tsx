"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { deleteStory, saveStory, translateToEnglish, type StoryInput } from "@/app/story-actions";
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
  type StoryAction,
  type StoryKind,
  type StoryRow,
} from "@/lib/stories";
import type { Role } from "@/lib/types";

function initialInput(story: StoryRow | null, userName: string): StoryInput {
  return {
    slug: story?.slug ?? "",
    kind: story?.kind ?? "story",
    category: story?.category ?? "assam",
    district: story?.district ?? "",
    headlineEn: story?.headline_en ?? "",
    headlineAs: story?.headline_as ?? "",
    subheadlineEn: story?.subheadline_en ?? "",
    subheadlineAs: story?.subheadline_as ?? "",
    bodyEn: (story?.body ?? []).map((p) => p.en).filter(Boolean).join("\n\n"),
    bodyAs: (story?.body ?? []).map((p) => p.as).filter(Boolean).join("\n\n"),
    byline: story?.byline ?? userName,
    sources: (story?.sources ?? []).map((s) => `${s.name} | ${s.url}`).join("\n"),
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
  };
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

export function StoryEditor({
  story,
  role,
  userId,
  userName,
}: {
  story: StoryRow | null;
  role: Role;
  userId: string;
  userName: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<StoryInput>(() => initialInput(story, userName));
  const [slugTouched, setSlugTouched] = useState(Boolean(story));
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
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
  const slugLocked = status === "published" || status === "archived";
  const busy = pending || uploading || translating;

  function set<K extends keyof StoryInput>(key: K, value: StoryInput[K]) {
    setDone(null);
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "headlineEn" && !slugTouched) next.slug = slugify(String(value));
      return next;
    });
  }

  function run(action: StoryAction) {
    setError(null);
    setDone(null);
    if (action === "send_back" && !note.trim()) {
      setShowNote(true);
      return setError("Tell the reporter what to change.");
    }
    startTransition(async () => {
      try {
        const res = await saveStory(story?.id ?? null, form, action, note);
        if (res.error) return setError(res.error);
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

  const hasAssamese = [form.headlineAs, form.subheadlineAs, form.bodyAs, form.photoAltAs, form.photoCaptionAs, form.correctionAs].some((t) =>
    t.trim(),
  );
  const hasEnglish = [form.headlineEn, form.subheadlineEn, form.bodyEn, form.photoAltEn, form.photoCaptionEn, form.correctionEn].some((t) =>
    t.trim(),
  );

  /** Fills the English fields from the Assamese, for a person to check before publishing. */
  async function translate() {
    setError(null);
    setDone(null);
    setConfirmTranslate(false);
    setTranslating(true);
    try {
      const res = await translateToEnglish({
        headlineAs: form.headlineAs,
        subheadlineAs: form.subheadlineAs,
        bodyAs: form.bodyAs,
        photoAltAs: form.photoAltAs,
        photoCaptionAs: form.photoCaptionAs,
        correctionAs: editor ? form.correctionAs : "",
      });
      if (res.error !== null) return setError(res.error);
      setForm((f) => {
        const next = {
          ...f,
          headlineEn: res.headlineEn,
          subheadlineEn: res.subheadlineEn,
          bodyEn: res.bodyEn,
          photoAltEn: res.photoAltEn,
          photoCaptionEn: res.photoCaptionEn,
          ...(editor ? { correctionEn: res.correctionEn } : {}),
        };
        if (!slugTouched) next.slug = slugify(res.headlineEn);
        return next;
      });
      setDone(
        `English filled in by machine translation (${ENGINE_NAMES[res.engine]}). Read it through and fix names and facts, then save.`,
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

  return (
    <main className="feed desk desk-editor">
      <div className="feed-head">
        <h1>{story ? "Edit story" : "New story"}</h1>
        <Link href="/newsroom/stories" className="btn btn-ghost btn-sm">
          All stories
        </Link>
      </div>

      {story && (
        <p className="desk-status">
          <span className={`stage stage-${stage}`}>{STAGE_LABELS[stage]}</span>
          {story.lead && <span className="pin-tag">Homepage lead</span>}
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
        className="card desk-form"
        onSubmit={(e) => {
          e.preventDefault();
          run("save");
        }}
      >
        <fieldset disabled={!editable || busy} className="desk-fieldset">
          <section className="desk-section" aria-labelledby={id("words")}>
            <h2 id={id("words")} className="section-title">
              Headline and text
            </h2>
            <div className="desk-translate">
              {confirmTranslate ? (
                <>
                  <span>Replace the English that&apos;s already written?</span>
                  <button type="button" className="btn btn-outline btn-sm" onClick={translate}>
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
                  disabled={!hasAssamese}
                  aria-busy={translating}
                  onClick={() => (hasEnglish ? setConfirmTranslate(true) : translate())}
                >
                  {translating ? "Translating…" : "Translate Assamese to English"}
                </button>
              )}
              <small className="desk-help">Write in Assamese, then press this to fill every English box. Always check the English before it goes live.</small>
            </div>
            <div className="desk-pair">
              <div className="field">
                <label htmlFor={id("hen")}>Headline (English)</label>
                <input id={id("hen")} className="input" value={form.headlineEn} onChange={(e) => set("headlineEn", e.target.value)} maxLength={200} />
              </div>
              <div className="field">
                <label htmlFor={id("has")}>Headline (Assamese)</label>
                <input id={id("has")} className="input" lang="as" value={form.headlineAs} onChange={(e) => set("headlineAs", e.target.value)} maxLength={200} />
              </div>
              <div className="field">
                <label htmlFor={id("sen")}>Summary line (English)</label>
                <textarea id={id("sen")} className="textarea desk-short" value={form.subheadlineEn} onChange={(e) => set("subheadlineEn", e.target.value)} maxLength={400} />
              </div>
              <div className="field">
                <label htmlFor={id("sas")}>Summary line (Assamese)</label>
                <textarea id={id("sas")} className="textarea desk-short" lang="as" value={form.subheadlineAs} onChange={(e) => set("subheadlineAs", e.target.value)} maxLength={400} />
              </div>
              <div className="field">
                <label htmlFor={id("ben")}>Story (English)</label>
                <textarea id={id("ben")} className="textarea desk-body" value={form.bodyEn} onChange={(e) => set("bodyEn", e.target.value)} aria-describedby={id("bhelp")} />
              </div>
              <div className="field">
                <label htmlFor={id("bas")}>Story (Assamese)</label>
                <textarea id={id("bas")} className="textarea desk-body" lang="as" value={form.bodyAs} onChange={(e) => set("bodyAs", e.target.value)} aria-describedby={id("bhelp")} />
              </div>
            </div>
            <p id={id("bhelp")} className="desk-help">
              Leave a blank line between paragraphs. If you write both languages, give them the same number of paragraphs.
              Assamese is optional: readers see the English where it&apos;s missing.
            </p>
          </section>

          <section className="desk-section" aria-labelledby={id("place")}>
            <h2 id={id("place")} className="section-title">
              Section and place
            </h2>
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
                  <option value="">None (not about one district)</option>
                  {districts.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={id("kind")}>Kind</label>
                <select id={id("kind")} className="input" value={form.kind} onChange={(e) => set("kind", e.target.value as StoryKind)}>
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={id("by")}>Byline</label>
                <input id={id("by")} className="input" value={form.byline} onChange={(e) => set("byline", e.target.value)} maxLength={120} />
              </div>
            </div>
          </section>

          <section className="desk-section" aria-labelledby={id("media")}>
            <h2 id={id("media")} className="section-title">
              Photo and video
            </h2>
            <div className="desk-photo">
              {form.photoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.photoSrc} alt={form.photoAltEn || "Story photo"} className="desk-photo-preview" />
              ) : (
                <div className="desk-photo-empty">No photo</div>
              )}
              <div className="desk-photo-actions">
                <input
                  ref={fileRef}
                  id={id("file")}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="file-input"
                  onChange={(e) => upload(e.target.files?.[0])}
                />
                <label htmlFor={id("file")} className="btn btn-outline btn-sm">
                  {uploading ? "Uploading…" : form.photoSrc ? "Replace photo" : "Upload photo"}
                </label>
                {form.photoSrc && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => set("photoSrc", "")}>
                    Remove photo
                  </button>
                )}
              </div>
            </div>
            <div className="desk-pair">
              <div className="field desk-wide">
                <label htmlFor={id("psrc")}>Or paste a photo link</label>
                <input id={id("psrc")} className="input" type="url" placeholder="https://" value={form.photoSrc} onChange={(e) => set("photoSrc", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={id("palt")}>What the photo shows (English)</label>
                <input id={id("palt")} className="input" value={form.photoAltEn} onChange={(e) => set("photoAltEn", e.target.value)} maxLength={300} />
              </div>
              <div className="field">
                <label htmlFor={id("palta")}>What the photo shows (Assamese)</label>
                <input id={id("palta")} className="input" lang="as" value={form.photoAltAs} onChange={(e) => set("photoAltAs", e.target.value)} maxLength={300} />
              </div>
              <div className="field">
                <label htmlFor={id("pcap")}>Caption (English)</label>
                <input id={id("pcap")} className="input" value={form.photoCaptionEn} onChange={(e) => set("photoCaptionEn", e.target.value)} maxLength={300} />
              </div>
              <div className="field">
                <label htmlFor={id("pcapa")}>Caption (Assamese)</label>
                <input id={id("pcapa")} className="input" lang="as" value={form.photoCaptionAs} onChange={(e) => set("photoCaptionAs", e.target.value)} maxLength={300} />
              </div>
              <div className="field">
                <label htmlFor={id("pcr")}>Photo credit</label>
                <input id={id("pcr")} className="input" placeholder="SJ24 / Your name, or the photographer and licence" value={form.photoCredit} onChange={(e) => set("photoCredit", e.target.value)} maxLength={200} />
              </div>
              <div className="field">
                <label htmlFor={id("pcru")}>Credit link (optional)</label>
                <input id={id("pcru")} className="input" type="url" placeholder="https://" value={form.photoCreditUrl} onChange={(e) => set("photoCreditUrl", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={id("yt")}>YouTube link{form.kind === "video" ? "" : " (optional)"}</label>
                <input id={id("yt")} className="input" type="url" placeholder="https://www.youtube.com/watch?v=…" value={form.youtube} onChange={(e) => set("youtube", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={id("ytc")}>YouTube channel name</label>
                <input id={id("ytc")} className="input" value={form.youtubeChannel} onChange={(e) => set("youtubeChannel", e.target.value)} maxLength={120} />
              </div>
            </div>
          </section>

          <section className="desk-section" aria-labelledby={id("facts")}>
            <h2 id={id("facts")} className="section-title">
              Sources and address
            </h2>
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
            <div className="desk-grid">
              <div className="field desk-wide">
                <label htmlFor={id("slug")}>Web address</label>
                <div className="desk-slug">
                  <span aria-hidden="true">sj24.in/news/</span>
                  <input
                    id={id("slug")}
                    className="input"
                    value={form.slug}
                    disabled={slugLocked}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value.toLowerCase());
                    }}
                    maxLength={120}
                  />
                </div>
                {slugLocked && <small className="desk-help">The address can&apos;t change once a story has been published.</small>}
              </div>
              <div className="field">
                <label htmlFor={id("tone")}>Colour while there&apos;s no photo</label>
                <select id={id("tone")} className="input" value={form.tone} onChange={(e) => set("tone", e.target.value as StoryInput["tone"])}>
                  {TONES.map((t) => (
                    <option key={t} value={t}>
                      {t[0]!.toUpperCase() + t.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {editor && (
            <section className="desk-section" aria-labelledby={id("ed")}>
              <h2 id={id("ed")} className="section-title">
                Editors only
              </h2>
              <div className="desk-grid">
                <div className="field">
                  <label htmlFor={id("at")}>Publish time (India time)</label>
                  <input id={id("at")} className="input" type="datetime-local" value={form.publishAt} onChange={(e) => set("publishAt", e.target.value)} />
                  <small className="desk-help">Leave empty to publish now. A future time schedules it.</small>
                </div>
                <div className="field">
                  <label htmlFor={id("prio")}>Top-stories order</label>
                  <input id={id("prio")} className="input" inputMode="numeric" placeholder="1 shows first" value={form.priority} onChange={(e) => set("priority", e.target.value)} />
                </div>
                <label className="desk-check desk-wide">
                  <input type="checkbox" checked={form.lead} disabled={status !== "published"} onChange={(e) => set("lead", e.target.checked)} />
                  Homepage lead {status !== "published" && "(publish the story first)"}
                </label>
                <div className="field">
                  <label htmlFor={id("cen")}>Correction (English)</label>
                  <textarea id={id("cen")} className="textarea desk-short" value={form.correctionEn} onChange={(e) => set("correctionEn", e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor={id("cas")}>Correction (Assamese)</label>
                  <textarea id={id("cas")} className="textarea desk-short" lang="as" value={form.correctionAs} onChange={(e) => set("correctionAs", e.target.value)} />
                </div>
              </div>
            </section>
          )}
        </fieldset>

        {showNote && (
          <div className="field desk-section">
            <label htmlFor={id("note")}>Note to the reporter</label>
            <textarea id={id("note")} className="textarea desk-short" value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
          </div>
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

        <div className="desk-actions">
          {editable && (
            <button type="submit" className="btn btn-outline" disabled={busy} aria-busy={pending}>
              {status === "published" ? "Save changes" : "Save draft"}
            </button>
          )}

          {/* Reporters */}
          {!editor && editable && status === "draft" && (
            <button type="button" className="btn btn-cta" disabled={busy} onClick={() => run("submit")}>
              Send for review
            </button>
          )}
          {!editor && story && status === "review" && story.author_id === userId && (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => run("withdraw")}>
              Take back to drafts
            </button>
          )}

          {/* Editors */}
          {editor && status !== "published" && status !== "archived" && (
            <button type="button" className="btn btn-cta" disabled={busy} onClick={() => run("publish")}>
              {form.publishAt ? "Schedule" : "Publish now"}
            </button>
          )}
          {editor && status === "review" &&
            (showNote ? (
              <button type="button" className="btn btn-outline" disabled={busy} onClick={() => run("send_back")}>
                Send back with note
              </button>
            ) : (
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setShowNote(true)}>
                Send back…
              </button>
            ))}
          {editor && status === "published" && (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => run("unpublish")}>
              Unpublish
            </button>
          )}
          {editor && story && status !== "archived" && (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => run("archive")}>
              Archive
            </button>
          )}
          {editor && status === "archived" && (
            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => run("restore")}>
              Restore to drafts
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
      </form>
    </main>
  );
}
