import type { Lang } from "./i18n";

const zone = "Asia/Kolkata";

function locale(lang: Lang) {
  return lang === "as" ? "as-IN" : "en-IN";
}

/** Assamese months, always in full (browsers shorten some, e.g. ডিচে). */
const MONTHS_AS = [
  "জানুৱাৰী",
  "ফেব্ৰুৱাৰী",
  "মাৰ্চ",
  "এপ্ৰিল",
  "মে'",
  "জুন",
  "জুলাই",
  "আগষ্ট",
  "ছেপ্টেম্বৰ",
  "অক্টোবৰ",
  "নৱেম্বৰ",
  "ডিচেম্বৰ",
];

const monthNumber = new Intl.DateTimeFormat("en-IN", { month: "numeric", timeZone: zone });

/** Formats a date, putting the full Assamese month name in place of the browser's. */
function format(date: Date, lang: Lang, options: Intl.DateTimeFormatOptions) {
  const formatter = new Intl.DateTimeFormat(locale(lang), { ...options, timeZone: zone });
  if (lang !== "as" || !options.month) return formatter.format(date);
  const month = MONTHS_AS[Number(monthNumber.format(date)) - 1];
  return formatter
    .formatToParts(date)
    .map((p) => (p.type === "month" ? month : p.value))
    .join("");
}

export function longDate(iso: string | Date, lang: Lang) {
  return format(new Date(iso), lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** e.g. 3 December 2026 / ৩ ডিচেম্বৰ ২০২৬ */
export function dayMonthYear(iso: string | Date, lang: Lang) {
  return format(new Date(iso), lang, { day: "numeric", month: "long", year: "numeric" });
}

export function dateTime(iso: string, lang: Lang) {
  const d = new Date(iso);
  const time = format(d, lang, { hour: "numeric", minute: "2-digit" });
  // Assamese: full month, then the time, e.g. ৩ ডিচেম্বৰ ২০২৬, পূৰ্বাহ্ন ১০.৩০
  if (lang === "as") return `${format(d, lang, { day: "numeric", month: "long", year: "numeric" }).replace(",", "")}, ${time}`;
  return `${format(d, lang, { day: "numeric", month: "short", year: "numeric" })}, ${time}`;
}

export function clock(date: Date, lang: Lang) {
  return new Intl.DateTimeFormat(locale(lang), {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZone: zone,
  }).format(date);
}
