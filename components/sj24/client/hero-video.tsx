"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VideoLogo } from "@/components/sj24/video-logo";

/**
 * The homepage lead: SJ24's newest video, playing muted once the page has
 * loaded (YouTube's privacy-enhanced player). Its still shows first, so the
 * page never waits for YouTube. With reduced motion or data saver it stays on
 * the still until the reader presses play, and then plays with sound.
 * It pauses while scrolled out of view.
 *
 *   still -> muted   (by itself, after load)
 *   still -> sound   (reader pressed play)
 *
 * The still is YouTube's large picture, then its standard one, then none (a
 * black box with the play button) if neither loads.
 */
const STILLS = ["maxresdefault", "hqdefault"] as const;
type Still = (typeof STILLS)[number];
export function HeroVideo({
  id,
  title,
  playLabel,
}: {
  id: string;
  title: string;
  playLabel: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [mode, setMode] = useState<"still" | "muted" | "sound">("still");
  const img = useRef<HTMLImageElement>(null);
  const [still, setStill] = useState<Still | null>(STILLS[0]);

  // A still that failed, or YouTube's small grey stand-in for a video without
  // the large picture (some browsers show that rather than report an error).
  // Checked on load and error, and once after hydration in case the picture
  // finished before React was listening. Only the still that actually failed
  // moves on, so two reports of one failure can't skip a step.
  const checkStill = useCallback(() => {
    const el = img.current;
    if (!el || !el.complete || el.naturalWidth > 120) return;
    const failed = el.currentSrc || el.src;
    setStill((s) => {
      if (!s || !failed.endsWith(`/${s}.jpg`)) return s;
      return STILLS[STILLS.indexOf(s) + 1] ?? null;
    });
  }, []);
  useEffect(checkStill, [checkStill, still]);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const saveData = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection?.saveData;
    if (reduced || saveData) return;
    const start = () => setMode((m) => (m === "still" ? "muted" : m));
    if (document.readyState === "complete") {
      const t = window.setTimeout(start, 300);
      return () => window.clearTimeout(t);
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  // Pause while off screen, play again on return (YouTube's player API).
  useEffect(() => {
    const el = box.current;
    if (mode === "still" || !el || !("IntersectionObserver" in window)) return;
    const send = (func: "playVideo" | "pauseVideo") =>
      frame.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func, args: [] }),
        "https://www.youtube-nocookie.com",
      );
    const io = new IntersectionObserver(
      ([e]) => send(e.isIntersecting ? "playVideo" : "pauseVideo"),
      {
        threshold: 0.25,
      },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mode]);

  const params = new URLSearchParams({
    autoplay: "1",
    playsinline: "1",
    rel: "0",
    enablejsapi: "1",
  });
  if (mode === "muted") {
    params.set("mute", "1");
    // Loop the one video rather than end on YouTube's suggestions.
    params.set("loop", "1");
    params.set("playlist", id);
  }

  return (
    <div ref={box} className="sj-hero-video">
      {mode === "still" ? (
        <button
          type="button"
          className="sj-hero-still"
          onClick={() => setMode("sound")}
          aria-label={`${playLabel}: ${title}`}
        >
          {still && (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube's own still
            <img
              ref={img}
              src={`https://i.ytimg.com/vi/${id}/${still}.jpg`}
              alt=""
              onLoad={checkStill}
              onError={checkStill}
            />
          )}
          <span className="sj-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="26" height="26">
              <path fill="currentColor" d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      ) : (
        <iframe
          ref={frame}
          src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; web-share; accelerometer; gyroscope; clipboard-write"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
      <VideoLogo />
    </div>
  );
}
