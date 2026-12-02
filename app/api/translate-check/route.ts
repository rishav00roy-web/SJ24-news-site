import { NextResponse } from "next/server";
import { translateTexts } from "@/lib/translate";

export const dynamic = "force-dynamic";

// A fixed sample, so this page can't be used to translate other text for free.
const SAMPLE = "গুৱাহাটীত আজি বৰষুণ হৈছে।";
let last: { at: number; body: unknown } | null = null;

/** Open /api/translate-check to see which translation service works from this server. */
export async function GET() {
  if (last && Date.now() - last.at < 60_000) return NextResponse.json(last.body);
  const res = await translateTexts([SAMPLE], "as", "en");
  const body = {
    bhashiniKeysSet: Boolean(process.env.BHASHINI_USER_ID && process.env.BHASHINI_API_KEY),
    ...("error" in res ? { ok: false, error: res.error } : { ok: true, engine: res.engine, assamese: SAMPLE, english: res.texts[0] }),
  };
  last = { at: Date.now(), body };
  return NextResponse.json(body);
}
