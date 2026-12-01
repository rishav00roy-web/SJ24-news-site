"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/sj24/i18n";
import { createClient } from "@/lib/supabase/client";

/**
 * SJ24's Google OAuth client (Google Cloud project "SJ24 News"). A client ID is
 * public; set NEXT_PUBLIC_GOOGLE_CLIENT_ID on the host to use another one.
 */
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "534548571294-vvo5ob73pc1okr7rskv2cesf4534sh8a.apps.googleusercontent.com";

/* The parts of Google Identity Services used here. */
interface Gsi {
  accounts: {
    id: {
      initialize(o: { client_id: string; callback: (r: { credential: string }) => void; nonce: string }): void;
      renderButton(el: HTMLElement, o: Record<string, string | number>): void;
    };
  };
}
declare global {
  interface Window {
    google?: Gsi;
  }
}

const GSI_SRC = "https://accounts.google.com/gsi/client";

/** Loads Google's sign-in script once; false if it can't load (blocked or offline). */
function loadGsi(): Promise<boolean> {
  if (window.google?.accounts?.id) return Promise.resolve(true);
  return new Promise((resolve) => {
    let s = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    if (!s) {
      s = document.createElement("script");
      s.src = GSI_SRC;
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", () => resolve(!!window.google?.accounts?.id));
    s.addEventListener("error", () => resolve(false));
    setTimeout(() => resolve(!!window.google?.accounts?.id), 10_000);
  });
}

/** A random nonce, and its SHA-256 for Google; Supabase checks the raw one against the hash in the token. */
async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

/**
 * Google's own "Continue with Google" button. Google's window opens on sj24.in
 * and names SJ24, instead of sending readers through the Supabase address.
 * Shows `fallback` (the redirect button) if Google's script can't load.
 */
export function GoogleButton({
  lang,
  fallback,
  onError,
}: {
  lang: Lang;
  fallback: ReactNode;
  onError: (message: string | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let live = true;
    (async () => {
      const ok = await loadGsi();
      if (!live) return;
      if (!ok || !box.current) return setState("failed");
      const { raw, hashed } = await makeNonce();
      if (!live || !box.current) return;
      const g = window.google!.accounts.id;
      g.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: hashed,
        callback: async ({ credential }) => {
          onError(null);
          const { error } = await createClient().auth.signInWithIdToken({ provider: "google", token: credential, nonce: raw });
          if (error) onError(error.message);
        },
      });
      g.renderButton(box.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        locale: lang === "as" ? "as" : "en",
        width: Math.min(400, box.current.offsetWidth || 320),
      });
      setState("ready");
    })();
    return () => {
      live = false;
    };
  }, [lang, onError]);

  if (state === "failed") return <>{fallback}</>;
  // Fixed height so the box doesn't jump while Google's button loads.
  return <div ref={box} className="sj-gate-gsi" aria-busy={state === "loading"} />;
}
