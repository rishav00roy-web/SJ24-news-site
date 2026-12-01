"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { createPost } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";
import { normalizeLink } from "@/lib/links";
import { ImageIcon, LinkIcon, X } from "./icons";

const MAX_BYTES = 50 * 1024 * 1024;

/** Where a post is on its way out: idle, then uploading (with a file), posting, posted. */
type Phase = "idle" | "uploading" | "posting" | "posted";

export function Composer({ userId, name }: { userId: string; name: string }) {
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  // Clears the "Posted" note. One timer at a time, cancelled on unmount.
  const postedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ids = { body: useId(), file: useId(), link: useId() };

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(
    () => () => {
      if (postedTimer.current) clearTimeout(postedTimer.current);
    },
    [],
  );

  const isVideo = file?.type.startsWith("video/");
  const canPost = !pending && (body.trim() || file || link.trim());

  function pickFile(f: File | undefined) {
    setError(null);
    if (!f) return;
    if (!f.type.startsWith("image/") && !f.type.startsWith("video/")) {
      return setError("Choose a picture or a video.");
    }
    if (f.size > MAX_BYTES) return setError("That file is over 50 MB. Choose a smaller one.");
    setFile(f);
  }

  function clearFile() {
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (postedTimer.current) clearTimeout(postedTimer.current);
    postedTimer.current = null;

    let linkUrl: string | null;
    try {
      linkUrl = normalizeLink(link);
    } catch {
      return setError("That link doesn't look right. Check it and try again.");
    }

    // Set before the transition starts: React holds state set inside an async
    // transition (before its first await) until the whole action ends.
    setPhase(file ? "uploading" : "posting");
    startTransition(async () => {
      const supabase = createClient();
      let uploaded: string | null = null;
      try {
        let mediaType: "image" | "video" | null = null;
        if (file) {
          const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
          const path = `${userId}/${crypto.randomUUID()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("post-media")
            .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
          if (upErr) throw new Error(`Upload failed: ${upErr.message}`);
          uploaded = path;
          mediaType = isVideo ? "video" : "image";
          setPhase("posting");
        }

        const res = await createPost({ body, linkUrl, mediaPath: uploaded, mediaType });
        if (res.error) throw new Error(res.error);
      } catch (err) {
        // The post wasn't saved, so don't leave its picture or video behind.
        if (uploaded) await supabase.storage.from("post-media").remove([uploaded]).catch(() => {});
        setPhase("idle");
        return setError(err instanceof Error ? err.message : "Couldn't post. Check your connection and try again.");
      }

      setBody("");
      setLink("");
      setShowLink(false);
      clearFile();
      setPhase("posted");
      postedTimer.current = setTimeout(() => setPhase("idle"), 3000);
    });
  }

  const phaseNote =
    phase === "uploading"
      ? isVideo
        ? "Uploading video…"
        : "Uploading picture…"
      : phase === "posting"
        ? "Posting…"
        : phase === "posted"
          ? "Posted. Everyone can see it now."
          : null;

  return (
    <form className="card composer" onSubmit={submit} aria-label="New post">
      <div className="composer-row">
        <span className="avatar" aria-hidden="true">
          {initials(name)}
        </span>
        <label htmlFor={ids.body} className="visually-hidden">
          What&apos;s the news?
        </label>
        <textarea
          id={ids.body}
          className="textarea"
          placeholder="Share news with everyone…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={5000}
        />
      </div>

      {preview && (
        <div className="composer-preview">
          {isVideo ? (
            <video src={preview} controls />
          ) : (
            // A local blob: preview, which next/image can't load.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Selected picture" />
          )}
          <button type="button" className="btn btn-outline btn-sm remove" onClick={clearFile}>
            <X /> Remove
          </button>
        </div>
      )}

      {showLink && (
        <div className="field">
          <label htmlFor={ids.link}>Link</label>
          <input
            id={ids.link}
            className="input"
            type="url"
            inputMode="url"
            placeholder="https://example.com/article"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="composer-tools">
        <input
          ref={fileRef}
          id={ids.file}
          className="file-input"
          type="file"
          accept="image/*,video/*"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />
        <label htmlFor={ids.file} className="btn btn-ghost btn-sm">
          <ImageIcon /> Photo or video
        </label>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-pressed={showLink}
          onClick={() => {
            setShowLink((v) => !v);
            if (showLink) setLink("");
          }}
        >
          <LinkIcon /> Link
        </button>
        <span className="spacer" />
        {phaseNote && (
          <span className="post-time" role="status">
            {phaseNote}
          </span>
        )}
        <button type="submit" className="btn btn-cta" disabled={!canPost} aria-busy={pending}>
          {pending ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
}
