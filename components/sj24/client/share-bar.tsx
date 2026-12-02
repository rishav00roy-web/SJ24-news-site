"use client";

import { useEffect, useState } from "react";

type Labels = { share: string; copy: string; copied: string; more: string; print?: string };

/** Brand glyphs (simple single-path marks), drawn in currentColor. */
const glyph = {
  whatsapp:
    "M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.8 14.02c-.24.68-1.42 1.3-1.95 1.35-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.92-4.66-4.1-.13-.18-1.11-1.48-1.11-2.82 0-1.34.7-2 .95-2.27.25-.27.54-.34.72-.34h.52c.17 0 .39-.06.61.47.24.56.79 1.92.86 2.06.07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.9 1.05.93 1.93 1.22 2.2 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.33Z",
  facebook:
    "M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z",
  x: "M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.17h1.7L7.4 4.73H5.58l11.09 14.44Z",
  link: "M10.6 13.4a1 1 0 0 1 0-1.4l3.4-3.4a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0ZM8.46 19.07a4.5 4.5 0 0 1-3.18-7.68l2.12-2.12a1 1 0 1 1 1.42 1.41L6.7 12.8a2.5 2.5 0 0 0 3.53 3.54l2.12-2.12a1 1 0 0 1 1.42 1.41l-2.12 2.12a4.47 4.47 0 0 1-3.19 1.32Zm8.56-4.93a1 1 0 0 1-.71-1.7l2.12-2.13a2.5 2.5 0 1 0-3.53-3.53l-2.12 2.12a1 1 0 0 1-1.42-1.41l2.12-2.12a4.5 4.5 0 0 1 6.37 6.36l-2.12 2.12a1 1 0 0 1-.71.29Z",
  share:
    "M12 2.6a1 1 0 0 1 .7.29l4 4a1 1 0 1 1-1.4 1.42L13 6v9a1 1 0 1 1-2 0V6L8.7 8.3a1 1 0 0 1-1.4-1.4l4-4a1 1 0 0 1 .7-.3ZM5 11a1 1 0 0 1 1 1v6.5c0 .28.22.5.5.5h11a.5.5 0 0 0 .5-.5V12a1 1 0 1 1 2 0v6.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5V12a1 1 0 0 1 1-1Z",
  print:
    "M7 3h10a1 1 0 0 1 1 1v3h1a3 3 0 0 1 3 3v6a2 2 0 0 1-2 2h-2v2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-2H4a2 2 0 0 1-2-2v-6a3 3 0 0 1 3-3h1V4a1 1 0 0 1 1-1Zm1 4h8V5H8v2Zm0 8v4h8v-4H8Z",
};

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/**
 * Share row for a story: WhatsApp, Facebook, X, copy link, and the phone's own
 * share sheet where the browser has one. Links work without JavaScript.
 */
export function ShareBar({
  url,
  title,
  labels,
  compact = false,
}: {
  url: string;
  title: string;
  labels: Labels;
  compact?: boolean;
}) {
  const [canShare, setCanShare] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);

  const u = encodeURIComponent(url);
  const links = [
    { key: "whatsapp", name: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
    { key: "facebook", name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { key: "x", name: "X", href: `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${u}` },
  ] as const;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement("textarea");
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function native() {
    try {
      await navigator.share({ title, url });
    } catch {
      /* closed by the reader */
    }
  }

  return (
    <div className={compact ? "sj-share sj-share-compact" : "sj-share"} role="group" aria-label={labels.share}>
      {!compact && <span>{labels.share}</span>}
      {links.map((l) => (
        <a
          key={l.key}
          href={l.href}
          className={`sj-share-btn sj-share-${l.key}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={compact ? `${labels.share}: ${l.name}` : undefined}
        >
          <Glyph d={glyph[l.key]} />
          <span className={compact ? "visually-hidden" : undefined}>{l.name}</span>
        </a>
      ))}
      <button type="button" className="sj-share-btn" onClick={copy} aria-label={compact ? labels.copy : undefined}>
        <Glyph d={glyph.link} />
        <span className={compact && !copied ? "visually-hidden" : undefined} aria-live="polite">
          {copied ? labels.copied : labels.copy}
        </span>
      </button>
      {canShare && (
        <button type="button" className="sj-share-btn" onClick={native} aria-label={compact ? labels.more : undefined}>
          <Glyph d={glyph.share} />
          <span className={compact ? "visually-hidden" : undefined}>{labels.more}</span>
        </button>
      )}
      {labels.print && (
        <button type="button" className="sj-share-btn" onClick={() => window.print()}>
          <Glyph d={glyph.print} />
          <span>{labels.print}</span>
        </button>
      )}
    </div>
  );
}
