import type { NextRequest } from "next/server";
import { getStories } from "@/lib/sj24/content";
import { pageMarkdown } from "@/lib/sj24/agents";

/**
 * Markdown versions of public pages. Middleware sends requests that ask for
 * text/markdown here; /api/markdown?path=/news/... also works directly.
 */
export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path") || "/";
  const lang = request.nextUrl.searchParams.get("lang") === "as" ? "as" : "en";
  const text = pageMarkdown(path.replace(/\/+$/, "") || "/", await getStories(), lang);
  if (!text) {
    return new Response("# Not found\n\nThere is no Markdown version of this page.\n", {
      status: 404,
      headers: { "content-type": "text/markdown; charset=utf-8" },
    });
  }
  return new Response(text, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      vary: "Accept",
      "cache-control": "public, max-age=60",
    },
  });
}
