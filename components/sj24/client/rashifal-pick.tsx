"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export type PickSign = {
  slug: string;
  symbol: string;
  name: string;
  text: string;
  textLang: "as" | "en";
  colour?: string;
  number?: string;
};

const KEY = "sj24-rashi";

/**
 * Today's Rashifal on the home page: twelve sign buttons, and the chosen sign's text.
 * The reader's sign is remembered on this device, so it opens first next time.
 */
export function RashifalPick({
  lang,
  signs,
  allHref,
  shareUrl,
}: {
  lang: "as" | "en";
  signs: PickSign[];
  allHref: string;
  shareUrl: string;
}) {
  const as = lang === "as";
  const [pick, setPick] = useState<number | null>(null);
  const [mine, setMine] = useState<number | null>(null);

  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < signs.length && localStorage.getItem(KEY) !== null) {
      setPick(saved);
      setMine(saved);
    }
  }, [signs.length]);

  function choose(i: number) {
    setPick(i);
    setMine(i);
    try {
      localStorage.setItem(KEY, String(i));
    } catch {
      // Private mode: works for this visit only.
    }
  }

  const s = pick === null ? null : signs[pick];
  const share = s
    ? `https://wa.me/?text=${encodeURIComponent(
        `${s.symbol} ${s.name}: ${s.text}${s.colour ? ` ${as ? "শুভ ৰং" : "Lucky colour"}: ${s.colour}` : ""}${
          s.number ? `, ${as ? "শুভ সংখ্যা" : "lucky number"}: ${s.number}` : ""
        }\n\n${as ? "আজিৰ ৰাশিফল" : "Today's Horoscope"}: ${shareUrl}#${s.slug}`,
      )}`
    : "";

  return (
    <section className="sj-rp" aria-labelledby="rp-h">
      <div className="sj-rp-head">
        <h2 id="rp-h" className="sj-rail-title">
          {as ? "আজিৰ ৰাশিফল" : "Today's Horoscope"}
        </h2>
        <Link href={allHref} className="sj-rp-all">
          {as ? "১২টা ৰাশি" : "All 12"} →
        </Link>
      </div>
      <div className="sj-rp-signs" role="group" aria-label={as ? "আপোনাৰ ৰাশি বাছক" : "Choose your sign"}>
        {signs.map((x, i) => (
          <button
            key={x.slug}
            type="button"
            className="sj-rp-sign"
            aria-pressed={pick === i}
            onClick={() => choose(i)}
            data-mine={mine === i || undefined}
          >
            <span className="sj-rp-sym" aria-hidden="true">
              {x.symbol}
            </span>
            <span className="sj-rp-name" lang="as">
              {x.name}
            </span>
          </button>
        ))}
      </div>
      {s ? (
        <div className="sj-rp-card" aria-live="polite">
          <p className="sj-rp-title">
            <span aria-hidden="true">{s.symbol}</span> <span lang="as">{s.name}</span>
            {mine === pick && <span className="sj-rp-badge">{as ? "আপোনাৰ ৰাশি" : "Your sign"}</span>}
          </p>
          <p className="sj-rp-text" lang={s.textLang}>
            {s.text}
          </p>
          {(s.colour || s.number) && (
            <p className="sj-rp-lucky" lang={s.textLang}>
              {s.colour && (
                <span>
                  {s.textLang === "en" ? "Lucky colour" : "শুভ ৰং"}: {s.colour}
                </span>
              )}
              {s.number && (
                <span>
                  {s.textLang === "en" ? "Lucky number" : "শুভ সংখ্যা"}: {s.number}
                </span>
              )}
            </p>
          )}
          <a className="sj-rp-share" href={share} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.8 14.02c-.24.68-1.42 1.3-1.95 1.35-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.92-4.66-4.1-.13-.18-1.11-1.48-1.11-2.82 0-1.34.7-2 .95-2.27.25-.27.54-.34.72-.34h.52c.17 0 .39-.06.61.47.24.56.79 1.92.86 2.06.07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.9 1.05.93 1.93 1.22 2.2 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.33Z" />
            </svg>
            {as ? "WhatsAppত শ্বেয়াৰ কৰক" : "Share on WhatsApp"}
          </a>
        </div>
      ) : (
        <p className="sj-rp-hint">
          {as ? "আপোনাৰ ৰাশিত টিপক। পিছৰ বাৰ সেইটোৱেই প্ৰথমে খোল খাব।" : "Tap your sign. Next time it opens first."}
        </p>
      )}
    </section>
  );
}
