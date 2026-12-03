// Morning leads for reporters: fresh news from the last day, from Google
// News' free RSS search (no key, no account). Each query is fetched at most
// once every 30 minutes and shared by everyone who opens the morning desk.
// If Google can't be reached, the desk says so and shows the rest.

export type Lead = {
  title: string;
  source: string;
  sourceUrl: string | null;
  url: string;
  publishedAt: string | null;
};

const FEED = "https://news.google.com/rss/search";
const REVALIDATE_SECONDS = 30 * 60;
const MAX_LEADS = 15;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(text: string) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(\w+);/g, (m, name) => ENTITIES[name] ?? m)
    .trim();
}

function tag(item: string, name: string) {
  const m = item.match(new RegExp(`<${name}(\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? { attrs: m[1] ?? "", text: decode(m[2]) } : null;
}

function safeUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Reads a Google News RSS document into leads, newest first. Exported for tests. */
export function parseFeed(xml: string): Lead[] {
  const leads: Lead[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const link = safeUrl(tag(item, "link")?.text);
    const rawTitle = tag(item, "title")?.text ?? "";
    const sourceTag = tag(item, "source");
    const source = sourceTag?.text ?? "";
    const sourceUrl = safeUrl(sourceTag?.attrs.match(/url="([^"]+)"/)?.[1] ?? null);
    // Google adds " - Source" to each title; drop it since the source is shown.
    const title = source && rawTitle.endsWith(` - ${source}`) ? rawTitle.slice(0, -source.length - 3) : rawTitle;
    const date = tag(item, "pubDate")?.text;
    const publishedAt = date && !Number.isNaN(Date.parse(date)) ? new Date(date).toISOString() : null;
    if (link && title) leads.push({ title, source: source || "News", sourceUrl, url: link, publishedAt });
  }
  return leads.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}

/** News from the last 24 hours matching a search. Never throws: null means the feed couldn't be read. */
export async function fetchLeads(query: string): Promise<Lead[] | null> {
  const url = `${FEED}?${new URLSearchParams({ q: `${query} when:1d`, hl: "en-IN", gl: "IN", ceid: "IN:en" })}`;
  try {
    const res = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      headers: { "User-Agent": "SJ24-Newsroom/1.0 (+https://sj24.in)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("leads feed", res.status, query);
      return null;
    }
    return parseFeed(await res.text()).slice(0, MAX_LEADS);
  } catch (e) {
    console.error("leads feed failed", query, e);
    return null;
  }
}

/** Removes leads already shown in an earlier list (same link or same headline). */
export function withoutSeen(leads: Lead[], seen: Lead[]) {
  const urls = new Set(seen.map((l) => l.url));
  const titles = new Set(seen.map((l) => l.title.toLowerCase()));
  return leads.filter((l) => !urls.has(l.url) && !titles.has(l.title.toLowerCase()));
}

/** "35 min ago", "5 h ago", or an IST date for older items. */
export function ago(iso: string | null, now = Date.now()) {
  if (!iso) return "";
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
}
