import { setBriefing } from "@/app/newsletter-actions";

/**
 * One-click unsubscribe (RFC 8058): mail apps POST here when the reader presses
 * "Unsubscribe" next to the sender. Briefings send these headers:
 *   List-Unsubscribe: <https://sj24.in/api/newsletter/unsubscribe?t=TOKEN>
 *   List-Unsubscribe-Post: List-Unsubscribe=One-Click
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const result = await setBriefing(token, "unsubscribe");
  if (result === "unavailable") return new Response("Try again later", { status: 503 });
  // Unknown tokens get the same answer, so the endpoint doesn't reveal who is on the list.
  return new Response("Unsubscribed", { status: 200 });
}
