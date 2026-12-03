"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { MIN_PASSWORD } from "@/lib/passwords";
import type { Lang } from "@/lib/sj24/i18n";
import { GoogleButton } from "./google-button";

/**
 * Sign up to keep reading. Anyone can read the homepage's main story and two
 * more stories; after that a story shows its first two paragraphs and asks
 * for a free reader account. Signed-in readers read everything.
 *
 *   checking not known yet (sign-in and count are read after the page loads):
 *            the story shows clipped, like locked but without the sign-up box,
 *            so it never shows in full and then snaps shut
 *   open     free story or signed in
 *   counted  a free story: `left` more after this one
 *   locked   free stories used up, not signed in
 *
 * The count lives in this browser only. The full story is always in the page,
 * so search engines and people without JavaScript still get it.
 */
const FREE_STORIES = 2;
const READ_KEY = "sj24-free-reads";
/** Google is set up in Supabase (Authentication > Sign In / Providers > Google); set to false to hide the button. */
const GOOGLE_SIGN_IN = true;

type Gate = { state: "checking" } | { state: "open" } | { state: "counted"; left: number } | { state: "locked" };

const text = {
  en: {
    title: "Keep reading for free",
    lead: `You've read your ${FREE_STORIES} free stories. Create a free SJ24 account to read every story.`,
    joinTitle: "Join SJ24 for free",
    joinLead: "A free account lets you read every story, in English or Assamese.",
    google: "Continue with Google",
    or: "or",
    name: "Your name",
    email: "Email",
    password: `Password (at least ${MIN_PASSWORD} characters)`,
    passwordIn: "Password",
    create: "Create free account",
    signIn: "Sign in",
    toSignIn: "Already have an account? Sign in",
    toSignUp: "New to SJ24? Create a free account",
    confirm: "Check your inbox to confirm your email, then come back to this story.",
    note: "Free. We use your email only for your SJ24 account.",
    privacy: "Privacy Policy",
    left: (n: number) => (n === 1 ? "1 free story left. A free account lets you read every story." : `${n} free stories left.`),
    none: "This is your last free story. A free account lets you read every story.",
    signedIn: "Signed in",
    signOut: "Sign out",
    failed: "Couldn't sign in. Check your connection and try again.",
  },
  as: {
    title: "বিনামূলীয়াকৈ পঢ়ি থাকক",
    lead: "আপুনি ২টা বিনামূলীয়া বাতৰি পঢ়িলে। সকলো বাতৰি পঢ়িবলৈ বিনামূলীয়া SJ24 একাউণ্ট খোলক।",
    joinTitle: "বিনামূলীয়াকৈ SJ24-ত যোগ দিয়ক",
    joinLead: "বিনামূলীয়া একাউণ্টেৰে সকলো বাতৰি পঢ়িব পাৰিব, অসমীয়া বা ইংৰাজীত।",
    google: "Google-ৰ জৰিয়তে আগবাঢ়ক",
    or: "নহলে",
    name: "আপোনাৰ নাম",
    email: "ইমেইল",
    password: "পাছৱৰ্ড (অন্ততঃ ৮টা আখৰ)",
    passwordIn: "পাছৱৰ্ড",
    create: "বিনামূলীয়া একাউণ্ট খোলক",
    signIn: "ছাইন ইন কৰক",
    toSignIn: "আগতে একাউণ্ট আছে? ছাইন ইন কৰক",
    toSignUp: "SJ24-ত নতুন? বিনামূলীয়া একাউণ্ট খোলক",
    confirm: "আপোনাৰ ইমেইল নিশ্চিত কৰিবলৈ ইনবক্স চাওক, তাৰ পিছত এই বাতৰিলৈ উভতি আহক।",
    note: "বিনামূলীয়া। আপোনাৰ ইমেইল কেৱল SJ24 একাউণ্টৰ বাবে ব্যৱহাৰ কৰা হয়।",
    privacy: "গোপনীয়তা নীতি",
    left: (n: number) =>
      n === 1 ? "আৰু ১টা বিনামূলীয়া বাতৰি বাকী। বিনামূলীয়া একাউণ্টেৰে সকলো বাতৰি পঢ়িব পাৰিব।" : "আৰু ২টা বিনামূলীয়া বাতৰি বাকী।",
    none: "এইটো আপোনাৰ শেষ বিনামূলীয়া বাতৰি। বিনামূলীয়া একাউণ্টেৰে সকলো বাতৰি পঢ়িব পাৰিব।",
    signedIn: "ছাইন ইন হৈ আছে",
    signOut: "ছাইন আউট",
    failed: "ছাইন ইন কৰিব পৰা নগ'ল। সংযোগ পৰীক্ষা কৰি আকৌ চেষ্টা কৰক।",
  },
};

function readList(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(READ_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Counts this story if it's new; returns what the reader may do. */
function meter(slug: string): Gate {
  const read = readList();
  if (read.includes(slug)) return { state: "counted", left: Math.max(0, FREE_STORIES - read.length) };
  if (read.length >= FREE_STORIES) return { state: "locked" };
  const next = [...read, slug];
  try {
    localStorage.setItem(READ_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked (private mode): let them read rather than lock them out.
    return { state: "open" };
  }
  return { state: "counted", left: FREE_STORIES - next.length };
}

export function ReadGate({ slug, free, lang, children }: { slug: string; free: boolean; lang: Lang; children: ReactNode }) {
  const tx = text[lang];
  // The homepage's main story is open to everyone, so it needs no check.
  const [gate, setGate] = useState<Gate>(free ? { state: "open" } : { state: "checking" });
  const [reader, setReader] = useState<string | null>(null);

  useEffect(() => {
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      setGate({ state: "open" }); // No accounts available here: everything stays open.
      return;
    }
    let live = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!live) return;
      const user = data.session?.user;
      if (user) {
        setReader(user.email ?? "");
        setGate({ state: "open" });
      } else {
        setGate(free ? { state: "open" } : meter(slug));
      }
    }, () => live && setGate({ state: "open" }));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setReader(session?.user ? (session.user.email ?? "") : null);
      if (session?.user) setGate({ state: "open" });
    });
    return () => {
      live = false;
      sub.subscription.unsubscribe();
    };
  }, [slug, free]);

  async function signOut() {
    await createClient().auth.signOut();
    setReader(null);
  }

  return (
    <div className="sj-gate-wrap" data-gate={gate.state}>
      {children}
      {gate.state === "counted" && (
        <p className="sj-gate-meter" role="status">
          {gate.left > 0 ? tx.left(gate.left) : tx.none}
        </p>
      )}
      {gate.state === "locked" && <ReaderSignup lang={lang} />}
      {reader !== null && (
        <p className="sj-gate-meter">
          {tx.signedIn}
          {reader ? `: ${reader}` : ""} ·{" "}
          <button type="button" className="sj-gate-link" onClick={signOut}>
            {tx.signOut}
          </button>
        </p>
      )}
    </div>
  );
}

/**
 * The free reader sign-up (and sign-in) box: under a locked story, or in the
 * window the top bar's Sign up button opens ("join").
 */
export function ReaderSignup({ lang, variant = "wall" }: { lang: Lang; variant?: "wall" | "join" }) {
  const tx = text[lang];
  const headingId = useId();
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const signup = mode === "signup";

  function back() {
    // Come back to this same story after Google or the email link.
    return `${window.location.origin}/auth/callback?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  }

  async function google() {
    if (busy) return;
    setError(null);
    // Stays busy while the browser goes to Google, so a second press does nothing.
    setBusy(true);
    try {
      const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: back() } });
      if (error) {
        setError(error.message);
        setBusy(false);
      }
    } catch {
      setError(tx.failed);
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const supabase = createClient();
      if (signup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: back() },
        });
        if (error) return setError(error.message);
        // With email confirmation on, Supabase sends a link instead of signing in.
        if (!data.session) setNotice(tx.confirm);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return setError(error.message);
      }
    } catch {
      setError(tx.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sj-gate" aria-labelledby={headingId}>
      <h2 id={headingId}>{variant === "join" ? tx.joinTitle : tx.title}</h2>
      <p>{variant === "join" ? tx.joinLead : tx.lead}</p>
      {GOOGLE_SIGN_IN && (
        <>
          <GoogleButton
            lang={lang}
            onError={setError}
            fallback={
              <button type="button" className="sj-gate-google" onClick={google} disabled={busy} aria-busy={busy}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" />
                  <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9H1.3v3.1A12 12 0 0 0 12 24z" />
                  <path fill="#FBBC05" d="M5.3 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1z" />
                  <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
                </svg>
                {tx.google}
              </button>
            }
          />
          <p className="sj-gate-or">{tx.or}</p>
        </>
      )}
      {notice ? (
        <p role="status" className="sj-gate-sent">
          {notice}
        </p>
      ) : (
      <form className="sj-gate-form" onSubmit={submit}>
        {signup && (
          <label>
            <span>{tx.name}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </label>
        )}
        <label>
          <span>{tx.email}</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label>
          <span>{signup ? tx.password : tx.passwordIn}</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={signup ? MIN_PASSWORD : undefined}
            required
          />
        </label>
        {error && (
          <p className="sj-gate-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="sj-gate-submit" disabled={busy} aria-busy={busy}>
          {signup ? tx.create : tx.signIn}
        </button>
      </form>
      )}
      <button
        type="button"
        className="sj-gate-link"
        onClick={() => {
          setMode(signup ? "signin" : "signup");
          setError(null);
          setNotice(null);
        }}
      >
        {signup ? tx.toSignIn : tx.toSignUp}
      </button>
      <p className="sj-gate-note">
        {tx.note} <a href={lang === "as" ? "/p/privacy?lang=as" : "/p/privacy"}>{tx.privacy}</a>
      </p>
    </section>
  );
}
