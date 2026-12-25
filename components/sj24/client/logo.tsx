"use client";

import { useEffect, useState } from "react";

const STILL = "/brand/sj24-logo-v3-still.webp";

// Remembers, until the page is reloaded, that the animation has been shown.
let played = false;

/**
 * The masthead logo. It animates once when the site opens, then holds on the
 * finished logo. Moving between pages, or asking for less motion, gives the still.
 */
export function Logo() {
  const [animate] = useState(!played);
  useEffect(() => {
    played = true;
  }, []);

  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={STILL} />
      <img
        src={animate ? "/brand/sj24-logo-v3.webp" : STILL}
        alt=""
        width={189}
        height={100}
        className="sj-logo"
        fetchPriority="high"
      />
    </picture>
  );
}
