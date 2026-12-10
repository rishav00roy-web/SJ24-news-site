"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NewsroomDetailsFields } from "./NewsroomDetailsFields";
import { checkDetails, emptyDetails, type NewsroomDetails } from "@/lib/newsroom-details";
import { submitNewsroomDetails } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import { MIN_PASSWORD } from "@/lib/passwords";
import { GoogleButton } from "./sj24/client/google-button";

const LINK_EXPIRED =
  "That email link has expired or was already used. Sign in below, or use “Forgot password?” to get a new link.";

/** Sign in, create an account, or ask for a password-reset email. */
export function LoginForm({ linkExpired = false }: { linkExpired?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(linkExpired ? LINK_EXPIRED : null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState<NewsroomDetails>(emptyDetails);

  // Google's button signs in on this page; once it has, go to the newsroom.
  // Anyone not yet on the team lands on the newsroom's "ask to join" screen.
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        router.replace("/newsroom/stories");
        router.refresh();
      }
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  async function googleRedirect() {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=/newsroom/stories` },
      });
      if (error) {
        setError(error.message);
        setBusy(false);
      }
    } catch {
      setError("Couldn't reach SJ24. Check your connection and try again.");
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);
    if (mode === "signup") {
      const problem = checkDetails(details);
      if (problem) return setError(problem);
    }
    setBusy(true);
    // One way out of "working": whatever happens below, including a dropped
    // connection, the button comes back.
    try {
      const supabase = createClient();

      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        if (error) return setError(error.message);
        setNotice("If that email has an account, a reset link is on its way.");
        setMode("signin");
        return;
      }

      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return setError(error.message);
        router.replace("/newsroom/stories");
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Signing up here asks to join the newsroom; readers sign up on stories.
          data: { full_name: name.trim(), newsroom: "true" },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) return setError(error.message);
      if (data.session) {
        // Signed in straight away: save the details now. If that fails, the account
        // stays at "needs details" and the newsroom page asks for them again.
        await submitNewsroomDetails(details).catch(() => null);
        router.replace("/newsroom");
        router.refresh();
      } else {
        setNotice("Check your email for a confirmation link, then sign in to finish your application.");
        setMode("signin");
      }
    } catch {
      setError("Couldn't reach SJ24. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const signup = mode === "signup";
  const forgot = mode === "forgot";

  return (
    <main className="auth">
      <div className="card auth-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/sj24-icon.png" alt="SJ24" width={72} height={72} className="auth-logo" />
        <p className="auth-eyebrow">SJ24 Newsroom · Staff only</p>
        <h1>{signup ? "Request access" : forgot ? "Reset your password" : "Team sign-in"}</h1>
        <p className="lede">
          {signup
            ? "Tell us about yourself. An SJ24 admin approves new team members."
            : "For SJ24 admins, editors and reporters. Readers don't need this page."}
        </p>

        {!signup && !forgot && (
          <div className="auth-google">
            <GoogleButton
              lang="en"
              onError={setError}
              fallback={
                <button type="button" className="auth-google-btn" onClick={googleRedirect} disabled={busy}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" />
                    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9H1.3v3.1A12 12 0 0 0 12 24z" />
                    <path fill="#FBBC05" d="M5.3 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1z" />
                    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
                  </svg>
                  Continue with Google
                </button>
              }
            />
            <p className="auth-or">or use email</p>
          </div>
        )}

        <form className="auth-form" onSubmit={submit}>
          {signup && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                className="input"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {signup && <NewsroomDetailsFields value={details} onChange={setDetails} />}
          {!forgot && (
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={signup ? MIN_PASSWORD : undefined}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {!signup && (
              <button
                type="button"
                className="link-btn forgot-link"
                onClick={() => {
                  setMode("forgot");
                  setError(null);
                  setNotice(null);
                }}
              >
                Forgot password?
              </button>
            )}
          </div>
          )}

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="note" role="status">
              {notice}
            </p>
          )}

          <button type="submit" className="btn btn-primary" disabled={busy} aria-busy={busy}>
            {busy ? (signup ? "Creating account…" : forgot ? "Sending…" : "Signing in…") : signup ? "Create account" : forgot ? "Send reset link" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          {signup || forgot ? "Already on the team? " : "New to the team? "}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setMode(signup || forgot ? "signin" : "signup");
              setError(null);
              setNotice(null);
            }}
          >
            {signup || forgot ? "Sign in" : "Request access"}
          </button>
        </p>
        <p className="auth-back">
          <Link href="/">← Back to sj24.in</Link>
        </p>
      </div>
    </main>
  );
}
