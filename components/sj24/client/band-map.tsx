"use client";

import { useEffect, useRef, useState } from "react";
import { WordDrum } from "./motion";

/**
 * The navy band: "SJ24 reports from …" with a map that zooms out from the
 * Brahmaputra to the Northeast, India and the globe (Gemini-made video, its
 * own lettering cropped off). The words are real text, switched to match the
 * map, so they stay sharp, read in Assamese and reach screen readers.
 *
 * The video downloads only when the band is near the screen, plays only while
 * on screen, never starts by itself with reduced motion, and can be paused.
 */

// When the map in public/band/map.mp4 moves on to the next place (seconds).
const CUES = [2.1, 4.35, 6.1];

function wordAt(t: number) {
  let i = 0;
  while (i < CUES.length && t >= CUES[i]) i++;
  return i;
}

export function BandMap({
  prefix,
  words,
  pauseLabel,
  playLabel,
}: {
  prefix: string;
  /** Four places, in the order the map shows them. */
  words: string[];
  pauseLabel: string;
  playLabel: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.dataset.userStopped = "1";
    let raf = 0;
    // Follow the video frame by frame while it plays.
    const follow = () => {
      setIndex(wordAt(v.currentTime));
      raf = requestAnimationFrame(follow);
    };
    const on = () => {
      setPlaying(true);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(follow);
    };
    const off = () => {
      setPlaying(false);
      cancelAnimationFrame(raf);
    };
    v.addEventListener("play", on);
    v.addEventListener("pause", off);
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return () => {
        v.removeEventListener("play", on);
        v.removeEventListener("pause", off);
      };
    }
    const nearIo = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          nearIo.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    nearIo.observe(v);
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !v.dataset.userStopped) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => {
      nearIo.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      v.removeEventListener("play", on);
      v.removeEventListener("pause", off);
    };
  }, []);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    setNear(true);
    if (v.paused) {
      delete v.dataset.userStopped;
      v.play().catch(() => {});
    } else {
      v.dataset.userStopped = "1";
      v.pause();
    }
  }

  return (
    <div className="sj-band-inner">
      <WordDrum words={words} index={index} prefix={prefix} />
      <div className="sj-band-map">
        <video
          ref={ref}
          className="sj-band-video"
          muted
          loop
          playsInline
          preload="none"
          poster={near ? "/band/map-poster.webp" : undefined}
          width={680}
          height={660}
          aria-hidden="true"
        >
          <source src="/band/map.mp4" type="video/mp4" />
        </video>
        <button type="button" className="sj-band-toggle" onClick={toggle} aria-label={playing ? pauseLabel : playLabel}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            {playing ? <path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <path fill="currentColor" d="M8 5v14l11-7z" />}
          </svg>
        </button>
      </div>
    </div>
  );
}
