"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Lang } from "@/lib/sj24/i18n";
import { ReaderSignup } from "./read-gate";

/**
 * Top bar: "Sign up" opens the free reader sign-up in a window; once signed
 * in it becomes the reader's account button, with Sign out.
 *
 *   loading -> out (Sign up) -> dialog open -> in (account)
 */
const text = {
  en: { signUp: "Sign up", account: "Your account", signOut: "Sign out", close: "Close" },
  as: { signUp: "ছাইন আপ", account: "আপোনাৰ একাউণ্ট", signOut: "ছাইন আউট", close: "বন্ধ কৰক" },
};

export function ReaderButton({ lang }: { lang: Lang }) {
  const tx = text[lang];
  // undefined: still checking; null: signed out; string: signed-in email.
  const [reader, setReader] = useState<string | null | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      setReader(null);
      return;
    }
    supabase.auth.getSession().then(({ data }) => setReader(data.session?.user.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setReader(session?.user.email ?? null);
      // Signed in from the window: close it.
      if (session?.user) dialog.current?.close();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signOut() {
    menu.current?.removeAttribute("open");
    await createClient().auth.signOut();
    setReader(null);
  }

  // Keep the space while checking, so the bar doesn't jump.
  if (reader === undefined) return <span className="sj-reader-slot" aria-hidden="true" />;

  if (reader) {
    return (
      <details className="sj-reader-menu" ref={menu}>
        <summary aria-label={tx.account} title={reader}>
          <span className="sj-reader-avatar" aria-hidden="true">
            {reader.charAt(0).toUpperCase()}
          </span>
        </summary>
        <div className="sj-reader-pop">
          <p>{reader}</p>
          <button type="button" onClick={signOut}>
            {tx.signOut}
          </button>
        </div>
      </details>
    );
  }

  return (
    <>
      <button type="button" className="sj-reader-btn" onClick={() => dialog.current?.showModal()}>
        {tx.signUp}
      </button>
      <dialog
        ref={dialog}
        className="sj-reader-dialog"
        // Click outside the box closes it.
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <button type="button" className="sj-reader-close" aria-label={tx.close} onClick={() => dialog.current?.close()}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <ReaderSignup lang={lang} variant="join" />
      </dialog>
    </>
  );
}
