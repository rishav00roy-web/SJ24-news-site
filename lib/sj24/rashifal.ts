import type { Text } from "./i18n";

/** The twelve signs, in the order the database stores their texts. */
export const SIGNS: { slug: string; symbol: string; name: Text; dates: Text }[] = [
  { slug: "aries", symbol: "♈", name: { en: "Aries", as: "মেষ" }, dates: { en: "21 Mar – 19 Apr", as: "২১ মাৰ্চ – ১৯ এপ্ৰিল" } },
  { slug: "taurus", symbol: "♉", name: { en: "Taurus", as: "বৃষ" }, dates: { en: "20 Apr – 20 May", as: "২০ এপ্ৰিল – ২০ মে’" } },
  { slug: "gemini", symbol: "♊", name: { en: "Gemini", as: "মিথুন" }, dates: { en: "21 May – 20 Jun", as: "২১ মে’ – ২০ জুন" } },
  { slug: "cancer", symbol: "♋", name: { en: "Cancer", as: "কৰ্কট" }, dates: { en: "21 Jun – 22 Jul", as: "২১ জুন – ২২ জুলাই" } },
  { slug: "leo", symbol: "♌", name: { en: "Leo", as: "সিংহ" }, dates: { en: "23 Jul – 22 Aug", as: "২৩ জুলাই – ২২ আগষ্ট" } },
  { slug: "virgo", symbol: "♍", name: { en: "Virgo", as: "কন্যা" }, dates: { en: "23 Aug – 22 Sep", as: "২৩ আগষ্ট – ২২ ছেপ্তেম্বৰ" } },
  { slug: "libra", symbol: "♎", name: { en: "Libra", as: "তুলা" }, dates: { en: "23 Sep – 22 Oct", as: "২৩ ছেপ্তেম্বৰ – ২২ অক্টোবৰ" } },
  { slug: "scorpio", symbol: "♏", name: { en: "Scorpio", as: "বৃশ্চিক" }, dates: { en: "23 Oct – 21 Nov", as: "২৩ অক্টোবৰ – ২১ নৱেম্বৰ" } },
  { slug: "sagittarius", symbol: "♐", name: { en: "Sagittarius", as: "ধনু" }, dates: { en: "22 Nov – 21 Dec", as: "২২ নৱেম্বৰ – ২১ ডিচেম্বৰ" } },
  { slug: "capricorn", symbol: "♑", name: { en: "Capricorn", as: "মকৰ" }, dates: { en: "22 Dec – 19 Jan", as: "২২ ডিচেম্বৰ – ১৯ জানুৱাৰী" } },
  { slug: "aquarius", symbol: "♒", name: { en: "Aquarius", as: "কুম্ভ" }, dates: { en: "20 Jan – 18 Feb", as: "২০ জানুৱাৰী – ১৮ ফেব্ৰুৱাৰী" } },
  { slug: "pisces", symbol: "♓", name: { en: "Pisces", as: "মীন" }, dates: { en: "19 Feb – 20 Mar", as: "১৯ ফেব্ৰুৱাৰী – ২০ মাৰ্চ" } },
];

export const RASHIFAL_NAME: Text = { en: "Rashifal", as: "ৰাশিফল" };

export type RashifalDay = { day: string; signs: string[]; body: string | null; updatedAt: string };

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date in India, as YYYY-MM-DD. */
export function todayIst(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function isDay(value: string | undefined): value is string {
  return !!value && DAY_RE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** The day before or after, as YYYY-MM-DD. */
export function shiftDay(day: string, by: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

/** "HH:MM" India time on a day, as an ISO timestamp. */
export function istTime(day: string, time: string) {
  return `${day}T${time}:00+05:30`;
}

/** The India-time clock reading ("HH:MM") of a timestamp. */
export function istClock(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}

/** Noon India time on that day, for date formatting. */
export function dayAsDate(day: string) {
  return new Date(`${day}T12:00:00+05:30`);
}

/**
 * The Rashifal for a day, or, with no day, the newest one on or before today.
 * Public read with the anon key; cached a minute under the "rashifal" tag.
 */
export async function getRashifal(day?: string): Promise<RashifalDay | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  // Only what has gone live. Rounded to the minute so the cache still works.
  const now = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();
  const live = `live_at=lte.${encodeURIComponent(now)}`;
  const filter = day ? `day=eq.${day}&${live}` : `day=lte.${todayIst()}&${live}&order=day.desc`;
  try {
    const res = await fetch(`${url}/rest/v1/rashifal?select=day,signs,body,updated_at&${filter}&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 60, tags: ["rashifal"] },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { day: string; signs: string[]; body: string | null; updated_at: string }[];
    const r = rows[0];
    return r ? { day: r.day, signs: r.signs, body: r.body, updatedAt: r.updated_at } : null;
  } catch {
    return null;
  }
}

const SIGN_WORDS = SIGNS.map((s) => s.name.as);
// "১. মেষ: text" or "1. মেষ - text" (Assamese or Latin digits, optional number).
const SIGN_LINE = new RegExp(`^\\s*(?:[০-৯0-9]+\\s*[.।)]\\s*)?(${SIGN_WORDS.join("|")})(?:\\s*ৰাশি)?\\s*[:：\\-–]\\s*(.*)$`);

export type ParsedRashifal = { header: string[]; signs: string[]; footer: string[]; found: number };

/** Splits a pasted Rashifal into the lines before the signs, the 12 signs, and the lines after. */
export function parseRashifal(body: string): ParsedRashifal {
  const header: string[] = [];
  const footer: string[] = [];
  const signs = SIGNS.map(() => "");
  let current = -1;
  let seen = 0;
  for (const raw of body.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const m = line.match(SIGN_LINE);
    if (m) {
      current = SIGN_WORDS.indexOf(m[1]);
      signs[current] = m[2].trim();
      seen++;
      continue;
    }
    if (!line) {
      if (current >= 0) current = -2; // a blank line ends a sign
      else if (seen === 0 && header.length) header.push("");
      continue;
    }
    if (seen === 0) header.push(line);
    else if (current >= 0) signs[current] += `\n${line}`;
    else footer.push(line);
  }
  while (header.length && !header[header.length - 1]) header.pop();
  return { header, signs, footer, found: signs.filter(Boolean).length };
}

/** "শুভ ৰং: ৰঙা, শুভ সংখ্যা: ৯" pulled out of a sign's text, for chips. */
export function luckyBits(text: string) {
  const colour = text.match(/শুভ\s*ৰং\s*[:：]\s*([^,，।\n]+)/)?.[1]?.trim();
  const number = text.match(/শুভ\s*সংখ্যা\s*[:：]\s*([^,，।\n]+)/)?.[1]?.trim();
  const rest = text
    .replace(/শুভ\s*ৰং\s*[:：]\s*[^,，।\n]+[,，]?\s*/, "")
    .replace(/শুভ\s*সংখ্যা\s*[:：]\s*[^,，।\n]+[,，]?\s*/, "")
    .trim();
  return { colour, number, rest: colour || number ? rest : text };
}
