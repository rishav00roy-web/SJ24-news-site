import type { Lang } from "./i18n";
import { todayIst } from "./rashifal";

export const SPECIAL_NAME = { en: "Today's Special", as: "আজিৰ বিশেষ" } as const;

export type SpecialDay = {
  day: string;
  body: string;
  bodyEn: string | null;
  updatedAt: string;
};

/** The desk's one box: first non-empty line is the title, the rest are paragraphs. */
export function splitSpecial(body: string): { title: string; paras: string[] } {
  const lines = body.replace(/\r/g, "").split("\n");
  const first = lines.findIndex((l) => l.trim());
  if (first < 0) return { title: "", paras: [] };
  const title = lines[first].trim();
  const paras = lines
    .slice(first + 1)
    .join("\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return { title, paras };
}

/** Title and paragraphs for a reader in this language: English when translated, else Assamese. */
export function specialFor(data: SpecialDay, lang: Lang) {
  const en = lang === "en" && data.bodyEn ? splitSpecial(data.bodyEn) : null;
  if (en?.title) return { ...en, textLang: "en" as Lang };
  return { ...splitSpecial(data.body), textLang: "as" as Lang };
}

/**
 * Today's Special for a day, or, with no day, today's only.
 * Public read with the anon key; cached a minute under the "special" tag.
 */
export async function getSpecial(day?: string): Promise<SpecialDay | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const now = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();
  const filter = `day=eq.${day ?? todayIst()}&live_at=lte.${encodeURIComponent(now)}`;
  try {
    const res = await fetch(`${url}/rest/v1/today_special?select=day,body,body_en,updated_at&${filter}&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 60, tags: ["special"] },
    });
    if (!res.ok) return null;
    const r = ((await res.json()) as { day: string; body: string; body_en: string | null; updated_at: string }[])[0];
    return r ? { day: r.day, body: r.body, bodyEn: r.body_en, updatedAt: r.updated_at } : null;
  } catch {
    return null;
  }
}

/** "• 2001: text" → year "2001" and the text; other paragraphs come back as text only. */
export function specialItem(para: string): { year?: string; text: string } {
  const clean = para.replace(/^\s*[•\-–*]\s*/, "");
  const m = clean.match(/^([০-৯0-9]{3,4}(?:\s*(?:BC|AD|খ্ৰীষ্টপূৰ্ব))?)\s*[:：\-–]\s*([\s\S]+)$/);
  return m ? { year: m[1], text: m[2].trim() } : { text: clean };
}
