import type { createClient } from "@/lib/supabase/server";

// A newsroom application's stages (migration 0015). The database keeps them;
// these are the names the screens use, and the one definition of "waiting".

export type Application = "none" | "needs_details" | "applied" | "approved" | "declined" | "removed";

/** Applications an admin still has to answer. Both the badge and the Members page count these. */
export const WAITING: Application[] = ["needs_details", "applied"];

export function isWaiting(a: Application | null | undefined) {
  return a === "needs_details" || a === "applied";
}

/** How many applications are waiting, for the admin's badge. */
export async function waitingCount(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).in("application", WAITING);
  return count ?? 0;
}
