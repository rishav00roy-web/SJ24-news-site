"use client";

import { useRef } from "react";
import { useScreenVideo } from "./use-screen-video";

/**
 * The footer crowd video. Nothing downloads until the footer is near the
 * screen, and it plays only while on screen. The play/pause button is always
 * there: anything that moves needs a way to stop it, and when the device
 * asks for less motion (or blocks autoplay, as battery saver does) the video
 * waits on its still picture until someone taps play.
 */
export function CrowdVideo({ pauseLabel, playLabel }: { pauseLabel: string; playLabel: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const { near, playing, toggle } = useScreenVideo(ref, { preloadMargin: "800px", playMargin: "200px" });

  return (
    <>
      <video
        ref={ref}
        className="sj-crowd-video"
        muted
        loop
        playsInline
        preload="none"
        poster={near ? "/footer/crowd-poster.webp" : undefined}
        width={1280}
        height={560}
        aria-hidden="true"
      >
        <source src="/footer/crowd.mp4" type="video/mp4" />
      </video>
      <button type="button" className="sj-crowd-toggle" onClick={toggle} aria-label={playing ? pauseLabel : playLabel}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          {playing ? (
            <path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z" />
          ) : (
            <path fill="currentColor" d="M8 5v14l11-7z" />
          )}
        </svg>
      </button>
    </>
  );
}
