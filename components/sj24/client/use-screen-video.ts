import { useEffect, useRef, useState } from "react";

/**
 * A muted, decorative video that only downloads when it's getting close to
 * the screen and only plays while on screen. With reduced motion it waits
 * for a tap. Two facts, kept apart on purpose:
 *   - `playing`: what the video is doing (it also pauses when scrolled away);
 *   - the reader's own choice to stop it, which is kept here and nowhere else.
 */
export function useScreenVideo(
  ref: { readonly current: HTMLVideoElement | null },
  { preloadMargin, playMargin = "0px" }: { preloadMargin: string; playMargin?: string },
) {
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);
  const stoppedByReader = useRef(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // Reduced motion counts as having pressed pause already.
    stoppedByReader.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    const stopListening = () => {
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
    };
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return stopListening;
    }
    const nearIo = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          nearIo.disconnect();
        }
      },
      { rootMargin: `${preloadMargin} 0px` },
    );
    const screenIo = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !stoppedByReader.current) v.play().catch(() => {});
        else v.pause();
      },
      { rootMargin: `${playMargin} 0px` },
    );
    nearIo.observe(v);
    screenIo.observe(v);
    return () => {
      nearIo.disconnect();
      screenIo.disconnect();
      stopListening();
    };
  }, [ref, preloadMargin, playMargin]);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    setNear(true);
    if (v.paused) {
      stoppedByReader.current = false;
      v.play().catch(() => {});
    } else {
      stoppedByReader.current = true;
      v.pause();
    }
  }

  return { near, playing, toggle };
}
