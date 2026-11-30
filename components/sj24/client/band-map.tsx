"use client";

import { useEffect, useRef, useState } from "react";
import { WordDrum } from "./motion";
import { useScreenVideo } from "./use-screen-video";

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
  const { near, playing, toggle } = useScreenVideo(ref, { preloadMargin: "600px" });

  // While the map plays, follow it frame by frame so the word changes with it.
  useEffect(() => {
    const v = ref.current;
    if (!v || !playing) return;
    let raf = 0;
    const follow = () => {
      setIndex(wordAt(v.currentTime));
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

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
