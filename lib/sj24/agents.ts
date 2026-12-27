/**
 * What SJ24 tells software agents: Markdown versions of pages, llms.txt,
 * structured data, and the read-only news tools behind the MCP server and
 * WebMCP. Pure functions over the stories, so they are easy to test.
 */
import { MAKER } from "./maker";
import { SAME_AS } from "./social";
import { categories, categoryOf, districtOf, districts, type Story } from "./catalog";
import { t, type Lang } from "./i18n";
import { contact, pages, titlesAs } from "./pages";

export const SITE = "https://sj24.in";
export const NAME = "SATYAMEV JAYATE 24";
export const SUMMARY =
  "SATYAMEV JAYATE 24 (SJ24) is a digital news service for Assam and the Northeast of India, in English and Assamese, published by Gousamuh Gramaya Foundation, a Section 8 (not-for-profit) company.";

/** Pages an agent may want; same list as the footer's information pages. */
export const INFO_PAGES: [string, string][] = [
  ["about", "About SJ24"],
  ["publisher", "About the Publisher"],
  ["team", "Our Team"],
  ["editorial-policy", "Editorial Policy"],
  ["code-of-ethics", "Code of Ethics"],
  ["contact", "Contact Us"],
  ["advertise", "Advertise With Us"],
  ["join", "Join Our Team"],
  ["reporter-registration", "Reporter Registration"],
  ["privacy", "Privacy Policy"],
  ["terms", "Terms and Conditions"],
  ["disclaimer", "Disclaimer"],
  ["grievance", "Grievance Redressal"],
  ["corrections", "Corrections and Clarifications"],
];

export function storyUrl(s: Story, lang: Lang = "en") {
  return `${SITE}/news/${s.slug}${lang === "as" ? "?lang=as" : ""}`;
}

/** A story as a small JSON record, for the news tools. */
export function storySummary(s: Story, lang: Lang = "en") {
  return {
    slug: s.slug,
    url: storyUrl(s, lang),
    headline: t(s.headline, lang),
    summary: t(s.subheadline, lang),
    section: categoryOf(s.category) ? t(categoryOf(s.category)!.name, lang) : s.category,
    district: districtOf(s.district) ? t(districtOf(s.district)!.name, lang) : undefined,
    kind: s.kind,
    byline: s.byline,
    published: s.publishedAt,
    updated: s.updatedAt,
  };
}

/** Plain search over headlines, summaries, tags, sections and districts, in both languages. */
export function searchStories(stories: Story[], query: string, limit = 10) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return stories.slice(0, limit);
  const scored = stories.map((s) => {
    const head = `${s.headline.en} ${s.headline.as}`.toLowerCase();
    const rest = [
      s.subheadline.en,
      s.subheadline.as,
      s.tags.join(" "),
      s.category,
      categoryOf(s.category)?.name.en ?? "",
      s.district ?? "",
      districtOf(s.district)?.name.en ?? "",
      ...s.body.map((p) => p.en),
    ]
      .join(" ")
      .toLowerCase();
    let score = 0;
    for (const w of words) {
      if (head.includes(w)) score += 3;
      else if (rest.includes(w)) score += 1;
      else return { s, score: 0 };
    }
    return { s, score };
  });
  return scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.s.publishedAt.localeCompare(a.s.publishedAt))
    .slice(0, limit)
    .map((x) => x.s);
}

const md = (text: string) => text.replace(/([\\`*_[\]])/g, "\\$1");
const date = (iso: string) => iso.slice(0, 10);

function storyLine(s: Story, lang: Lang) {
  return `- [${md(t(s.headline, lang))}](${storyUrl(s, lang)}): ${md(t(s.subheadline, lang))} (${date(s.publishedAt)})`;
}

/** The Markdown version of a page, or null if there isn't one. `path` has no query string. */
export function pageMarkdown(path: string, stories: Story[], lang: Lang = "en"): string | null {
  const footer = `\n---\n${NAME} · ${SITE} · Read in ${lang === "as" ? "English" : "Assamese"}: ${SITE}${path}${lang === "as" ? "" : "?lang=as"}\n`;

  if (path === "/") {
    const lines = [`# ${NAME}`, "", SUMMARY, "", "## Latest stories", ...stories.slice(0, 20).map((s) => storyLine(s, lang))];
    lines.push("", "## Sections", ...categories.map((c) => `- [${t(c.name, lang)}](${SITE}/category/${c.slug})`));
    return lines.join("\n") + footer;
  }

  let m = path.match(/^\/news\/([\w-]+)$/);
  if (m) {
    const s = stories.find((x) => x.slug === m![1]) ?? stories.find((x) => x.previousSlugs?.includes(m![1]));
    if (!s) return null;
    const meta = [
      categoryOf(s.category) && t(categoryOf(s.category)!.name, lang),
      districtOf(s.district) && t(districtOf(s.district)!.name, lang),
      `By ${s.byline}`,
      `Published ${s.publishedAt}`,
      s.updatedAt && `Updated ${s.updatedAt}`,
    ].filter(Boolean);
    const lines = [`# ${md(t(s.headline, lang))}`, "", `_${md(t(s.subheadline, lang))}_`, "", meta.join(" · "), ""];
    if (s.youtube) lines.push(`Video: https://www.youtube.com/watch?v=${s.youtube.id} (${s.youtube.channel})`, "");
    if (s.photo) lines.push(`![${md(t(s.photo.alt, lang))}](${s.photo.src}) Photo: ${s.photo.credit}`, "");
    lines.push(...s.body.map((p) => t(p, lang)).join("\n\n").split("\n"));
    if (s.correction) lines.push("", `**Correction:** ${t(s.correction, lang)}`);
    if (s.sources.length) lines.push("", "## Sources", ...s.sources.map((x) => `- [${md(x.name)}](${x.url})`));
    return lines.join("\n") + footer;
  }

  m = path.match(/^\/(category|district)\/([\w-]+)$/);
  if (m) {
    const [, kind, slug] = m;
    const item = kind === "category" ? categoryOf(slug) : districtOf(slug);
    if (!item) return null;
    const list = stories.filter((s) => (kind === "category" ? s.category : s.district) === slug);
    const lines = [`# ${t(item.name, lang)}`, "", list.length ? "" : "No stories yet.", ...list.slice(0, 50).map((s) => storyLine(s, lang))];
    return lines.join("\n") + footer;
  }

  if (path === "/districts") {
    const lines = [`# Districts of Assam`, "", ...districts.map((d) => `- [${t(d.name, lang)}](${SITE}/district/${d.slug})`)];
    return lines.join("\n") + footer;
  }

  m = path.match(/^\/p\/([\w-]+)$/);
  if (m) {
    const page = pages[m[1]];
    const entry = INFO_PAGES.find(([slug]) => slug === m![1]);
    if (!page || !entry) return null;
    const fill = (text: string) =>
      text.replace(/\{(\w+)\}/g, (_, k: string) => {
        const v = k === "ads" ? (contact.ads ?? contact.email) : contact[k as keyof typeof contact];
        return v ?? "to be added";
      });
    const lines = [`# ${lang === "as" ? (titlesAs[m[1]] ?? entry[1]) : entry[1]}`, "", `Last updated: ${page.updated}`, ""];
    if (page.intro) lines.push(fill(t(page.intro, lang)), "");
    if (page.people) lines.push(...page.people.map((p) => `- **${p.name}**, ${t(p.role, lang)}`), "");
    for (const sec of page.sections) {
      lines.push(`## ${t(sec.h, lang)}`, "");
      for (const b of sec.body) {
        if (Array.isArray(b)) lines.push(...b.map((i) => `- ${fill(t(i, lang))}`), "");
        else lines.push(fill(t(b, lang)), "");
      }
    }
    return lines.join("\n").trimEnd() + "\n" + footer;
  }
  return null;
}

/** /llms.txt: what SJ24 is and where to find things. */
export function llmsTxt(stories: Story[]) {
  return [
    `# ${NAME}`,
    "",
    `> ${SUMMARY}`,
    "",
    "Every page is available as Markdown: request it with the header `Accept: text/markdown`. Add `?lang=as` for Assamese. Read-only news tools are available over MCP at https://sj24.in/api/mcp (server card: https://sj24.in/.well-known/mcp/server-card.json).",
    "",
    "## Key pages",
    `- [Home](${SITE}/): latest and top stories`,
    `- [Districts](${SITE}/districts): news from Assam's 35 districts`,
    `- [Search](${SITE}/search?q=): search stories`,
    ...INFO_PAGES.map(([slug, title]) => `- [${title}](${SITE}/p/${slug})`),
    "",
    "## Sections",
    ...categories.map((c) => `- [${c.name.en}](${SITE}/category/${c.slug})`),
    "",
    "## Latest stories",
    ...stories.slice(0, 30).map((s) => storyLine(s, "en")),
    "",
    "## Optional",
    `- [Sitemap](${SITE}/sitemap.xml)`,
    "",
  ].join("\n");
}

/** JSON-LD for the homepage: who SJ24 is, the site, and its top stories. */
export function siteJsonLd(stories: Story[]) {
  const org: Record<string, unknown> = {
    // NewsMediaOrganization is a kind of Organization; naming both lets every
    // reader recognise it, including checkers that only look for "Organization".
    "@type": ["Organization", "NewsMediaOrganization"],
    "@id": `${SITE}/#organization`,
    name: NAME,
    alternateName: "SJ24",
    url: SITE,
    logo: { "@type": "ImageObject", url: `${SITE}/sj24-icon.png`, width: 512, height: 512 },
    image: `${SITE}/brand/sj24-share.jpg`,
    description: SUMMARY,
    slogan: "The truth is rising.",
    areaServed: [
      { "@type": "State", name: "Assam" },
      { "@type": "Place", name: "Northeast India" },
    ],
    knowsLanguage: ["en", "as"],
    parentOrganization: {
      "@type": "Organization",
      "@id": `${SITE}/#publisher`,
      name: "Gousamuh Gramaya Foundation",
      description: "A Section 8 (not-for-profit) company registered in India, publisher of SJ24.",
      url: `${SITE}/p/publisher`,
    },
    foundingLocation: { "@type": "State", name: "Assam", containedInPlace: { "@type": "Country", name: "India" } },
    publishingPrinciples: `${SITE}/p/editorial-policy`,
    ethicsPolicy: `${SITE}/p/code-of-ethics`,
    correctionsPolicy: `${SITE}/p/corrections`,
    actionableFeedbackPolicy: `${SITE}/p/grievance`,
    // SJ24's own profiles, from lib/sj24/social.ts.
    ...(SAME_AS.length ? { sameAs: SAME_AS } : {}),
  };
  const contactPoint = {
    "@type": "ContactPoint",
    contactType: "editorial",
    url: `${SITE}/p/contact`,
    areaServed: "IN",
    availableLanguage: ["English", "Assamese"],
    ...(contact.email ? { email: contact.email } : {}),
    ...(contact.phone ? { telephone: contact.phone } : {}),
  };
  org.contactPoint = contactPoint;
  if (contact.email) org.email = contact.email;
  if (contact.phone) org.telephone = contact.phone;
  if (contact.address) org.address = contact.address;

  return {
    "@context": "https://schema.org",
    "@graph": [
      org,
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        url: SITE,
        name: NAME,
            publisher: { "@id": `${SITE}/#organization` },
        // Who built the website (not who writes the news).
        creator: { "@type": "Person", name: MAKER.name, url: MAKER.url },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "ItemList",
        name: "Latest stories",
        itemListElement: stories.slice(0, 10).map((s, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: storyUrl(s),
          name: s.headline.en,
        })),
      },
    ],
  };
}

export { SAME_AS } from "./social";

export { TOOLS } from "./tools";
import { TOOLS } from "./tools";

type Args = Record<string, unknown>;

/** Runs a news tool. Returns text for the agent, or throws with a message it can read. */
export function runTool(name: string, args: Args, stories: Story[]): string {
  const lang: Lang = args.lang === "as" ? "as" : "en";
  const limit = Math.min(20, Math.max(1, Number(args.limit) || 10));
  if (name === "search_news") {
    const q = String(args.query ?? "").slice(0, 200);
    const found = searchStories(stories, q, limit).map((s) => storySummary(s, lang));
    return JSON.stringify({ query: q, count: found.length, stories: found }, null, 2);
  }
  if (name === "latest_news") {
    const list = stories
      .filter((s) => !args.section || s.category === args.section)
      .filter((s) => !args.district || s.district === args.district)
      .slice(0, limit)
      .map((s) => storySummary(s, lang));
    return JSON.stringify({ count: list.length, stories: list }, null, 2);
  }
  if (name === "get_story") {
    const text = pageMarkdown(`/news/${String(args.slug ?? "")}`, stories, lang);
    if (!text) throw new Error(`No published story with slug "${String(args.slug)}".`);
    return text;
  }
  throw new Error(`Unknown tool "${name}".`);
}
