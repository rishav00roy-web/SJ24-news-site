"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const KEY = "sj24-viewed";

/** India-time date, so a "day" for counting matches the newsroom's day. */
function today() {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

/**
 * Counts one read of a story: once per browser per story per day.
 * Runs only in a real browser after the page loads, so crawlers and link previews aren't counted.
 * Nothing about the reader is sent, only the story's address.
 */
export function ViewPing({ slug }: { slug: string }) {
  useEffect(() => {
    if (navigator.webdriver || /bot|crawl|spider|preview|headless/i.test(navigator.userAgent)) return;
    const day = today();
    let seen: { day: string; slugs: string[] } = { day, slugs: [] };
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved?.day === day && Array.isArray(saved.slugs)) seen = saved;
    } catch {}
    if (seen.slugs.includes(slug)) return;
    const timer = setTimeout(() => {
      createClient()
        .rpc("record_story_view", { p_slug: slug })
        .then(({ error }) => {
          if (error) return;
          try {
            localStorage.setItem(KEY, JSON.stringify({ day, slugs: [...seen.slugs, slug].slice(-200) }));
          } catch {}
        });
    }, 2000);
    return () => clearTimeout(timer);
  }, [slug]);
  return null;
}
