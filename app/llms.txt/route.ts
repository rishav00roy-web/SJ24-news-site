import { getStories } from "@/lib/sj24/content";
import { llmsTxt } from "@/lib/sj24/agents";

export const revalidate = 300;

export async function GET() {
  return new Response(llmsTxt(await getStories()), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
