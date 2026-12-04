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
  en: {
    signUp: "Sign up",
    account: "Your account",
    signOut: "Sign out",
    close: "Close",
    stories: "Stories desk",
    members: "Members",
    newsroom: "Newsroom",
    join: "Join the newsroom",
    waiting: "Newsroom request sent",
  },
  as: {
    signUp: "ছাইন আপ",
    account: "আপোনাৰ একাউণ্ট",
    signOut: "ছাইন আউট",
    close: "বন্ধ কৰক",
    stories: "Stories desk",
    members: "Members",
    newsroom: "Newsroom",
    join: "Join the newsroom",
    waiting: "Newsroom request sent",
  },
};

type Access = { role: string; approved: boolean; newsroom_request: boolean; application?: string } | null;

/** Where this account goes in the newsroom, if anywhere. */
function newsroomLinks(a: Access, tx: (typeof text)["en"]) {
  if (!a) return [];
  if (a.approved && a.role === "admin")
    return [
      { href: "/newsroom/stories", label: tx.stories },
      { href: "/members", label: tx.members },
    ];
  if (a.approved && (a.role === "editor" || a.role === "reporter")) return [{ href: "/newsroom/stories", label: tx.stories }];
  if (a.approved) return [{ href: "/newsroom", label: tx.newsroom }];
  // needs_details shows "waiting" too: the newsroom page asks them for the rest.
  const waiting = a.application ? a.application === "applied" || a.application === "needs_details" : a.newsroom_request;
  return [{ href: "/newsroom", label: waiting ? tx.waiting : tx.join }];
}

export function ReaderButton({ lang }: { lang: Lang }) {
  const tx = text[lang];
  // undefined: still checking; null: signed out; string: signed-in email.
  const [reader, setReader] = useState<string | null | undefined>(undefined);
  const [access, setAccess] = useState<Access>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  // Which account the newest profile request is for. An answer for anyone else
  // (signed out since, or a different account) is dropped.
  const forUser = useRef<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      setReader(null);
      return;
    }
    // Everyone can read their own profile row; it says whether to show the newsroom links.
    const loadAccess = (id: string | undefined) => {
      const same = id === forUser.current;
      forUser.current = id ?? null;
      seq.current += 1;
      const mine = seq.current;
      if (!same) setAccess(null); // a different account: drop the old links at once
      if (!id) return;
      supabase
        .from("profiles")
        .select("*")
        .eq("id", id)
        .maybeSingle()
        .then(({ data }) => {
          if (seq.current === mine) setAccess((data as Access) ?? null);
        });
    };
    supabase.auth.getSession().then(({ data }) => {
      setReader(data.session?.user.email ?? null);
      loadAccess(data.session?.user.id);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setReader(session?.user.email ?? null);
      loadAccess(session?.user.id);
      // Signed in from the window: close it.
      if (session?.user) dialog.current?.close();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signOut() {
    menu.current?.removeAttribute("open");
    await createClient().auth.signOut();
    forUser.current = null;
    seq.current += 1;
    setReader(null);
    setAccess(null);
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
          {newsroomLinks(access, tx).map((l) => (
            <a key={l.href} href={l.href} className="sj-reader-link">
              {l.label}
            </a>
          ))}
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
