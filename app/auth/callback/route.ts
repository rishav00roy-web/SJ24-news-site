import { NextResponse } from "next/server";
import { RECOVERY_COOKIE, RECOVERY_SECONDS } from "@/lib/recovery";
import { createClient } from "@/lib/supabase/server";

/**
 * Email links (sign-up confirmation, password reset) land here and swap their
 * one-time code for a session. A link that has expired or was already used
 * goes back to sign-in with the reason, instead of failing silently.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/newsroom";
  // Only allow same-site relative paths.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/newsroom";

  // Supabase sends ?error=... instead of a code when the link is no good.
  if (!code) return NextResponse.redirect(`${origin}/login?link=expired`);
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/login?link=expired`);

  const response = NextResponse.redirect(`${origin}${safeNext}`);
  if (safeNext === "/reset-password") {
    // This session came from a reset email: open the reset page for a while.
    response.cookies.set(RECOVERY_COOKIE, "1", {
      httpOnly: true,
      // Safari drops secure cookies on http://localhost, so only on https.
      secure: origin.startsWith("https:"),
      sameSite: "lax",
      path: "/",
      maxAge: RECOVERY_SECONDS,
    });
  }
  return response;
}
