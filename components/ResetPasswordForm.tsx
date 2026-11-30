"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { resetPassword } from "@/app/actions";
import { MIN_PASSWORD } from "@/lib/passwords";

/** New password, for someone who arrived from a reset email. */
export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    let res: Awaited<ReturnType<typeof resetPassword>>;
    try {
      res = await resetPassword(password);
    } catch {
      res = { error: "Couldn't save. Check your connection and try again." };
    }
    setBusy(false);
    if (res.error) return setError(res.error);
    router.replace("/newsroom");
    router.refresh();
  }

  return (
    <main className="auth">
      <div className="card auth-card">
        <h1>Choose a new password</h1>
        <form className="auth-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="password">New password</label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={busy} aria-busy={busy}>
            {busy ? "Saving…" : "Save password"}
          </button>
        </form>
      </div>
    </main>
  );
}
