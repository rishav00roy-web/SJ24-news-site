"use server";

import { createClient } from "@/lib/supabase/server";

export type SignupResult = { ok: boolean; code: "done" | "already" | "invalid" | "unavailable" };

// Adds an email to the morning briefing list (table: newsletter_signups).
export async function signUpForBriefing(input: { email: string; lang: string; website: string }): Promise<SignupResult> {
  // "website" is a hidden field people never see; bots fill it in.
  if (input.website) return { ok: true, code: "done" };

  const email = input.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, code: "invalid" };
  const lang = input.lang === "as" ? "as" : "en";

  // Until the Supabase table exists (or if Supabase isn't reachable), say so
  // plainly rather than pretending the address was saved.
  let error: { code?: string; message: string } | null;
  try {
    const supabase = await createClient();
    // newsletter_signup (0015) also signs someone up again after they unsubscribed.
    // New and returning addresses start "pending" until they confirm by email.
    ({ error } = await supabase.rpc("newsletter_signup", { p_email: email, p_lang: lang }));
    // Before 0015: the plain insert.
    if (error?.code === "PGRST202") ({ error } = await supabase.from("newsletter_signups").insert({ email, lang }));
  } catch (e) {
    console.error("newsletter sign-up failed", e);
    return { ok: false, code: "unavailable" };
  }
  if (!error) return { ok: true, code: "done" };
  if (error.code === "23505") return { ok: true, code: "already" }; // unique violation: already signed up
  console.error("newsletter sign-up failed", error.code, error.message);
  return { ok: false, code: "unavailable" };
}

const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The confirm link in the welcome email, and the unsubscribe link in every briefing. */
export async function setBriefing(token: string, action: "confirm" | "unsubscribe"): Promise<"done" | "unknown" | "unavailable"> {
  if (!TOKEN_RE.test(token)) return "unknown";
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc(action === "confirm" ? "newsletter_confirm" : "newsletter_unsubscribe", {
      p_token: token,
    });
    if (error) {
      console.error(`newsletter ${action} failed`, error.code, error.message);
      return "unavailable";
    }
    return data ? "done" : "unknown";
  } catch (e) {
    console.error(`newsletter ${action} failed`, e);
    return "unavailable";
  }
}
