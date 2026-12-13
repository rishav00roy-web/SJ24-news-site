import Link from "next/link";
import { href, t, ui, type Lang } from "@/lib/sj24/i18n";
import { longDate, dateTime } from "@/lib/sj24/format";
import { categories, categoryOf, districtOf, type Category, type Story } from "@/lib/sj24/catalog";
import { youtubeThumb } from "@/lib/sj24/content";
import { PHOTO_SIZES, photoSources } from "@/lib/sj24/photos";
import { CrowdVideo } from "./client/crowd-video";
import { NewsletterForm } from "./client/newsletter-form";
import { contact, titlesAs } from "@/lib/sj24/pages";
import { SOCIAL } from "@/lib/sj24/social";
import { RASHIFAL_NAME } from "@/lib/sj24/rashifal";
import { SPECIAL_NAME } from "@/lib/sj24/special";
import { ReaderButton } from "./client/reader-button";
import { CookieBanner } from "./client/cookie-banner";
import { FloatingNav, LiveClock, NavMore, ThemeToggle } from "./client/header";

// The addresses live in lib/sj24/social.ts (also used for sameAs in the structured data).
const icons = [
  { name: "Facebook" as const, d: "M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.7-.6Z" },
  { name: "YouTube" as const, d: "M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z" },
  { name: "X" as const, d: "M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.5l11.2 14.5Z" },
  { name: "Instagram" as const, d: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM17.5 6.3a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H8Z" },
  { name: "WhatsApp" as const, d: "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.4 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7a11.6 11.6 0 0 1-4.5-4c-.6-.9-1-1.9-1-2.9 0-1 .5-1.6.8-1.9.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.1 1.5 1.8 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.6-.1 1.2Z" },
];
const social = icons.map((i) => ({ ...i, url: SOCIAL[i.name] ?? "#" }));

// The menu shows the sections readers use most; the rest sit under "More".
const PRIMARY = ["assam", "northeast", "national", "international", "politics", "sports"];
const primary = PRIMARY.map((slug) => categories.find((c) => c.slug === slug)!).filter(Boolean);
const secondary = categories.filter((c) => !PRIMARY.includes(c.slug));

export function Picture({ story, lang, size = "md" }: { story: Story; lang: Lang; size?: "sm" | "md" | "lg" }) {
  const cat = categoryOf(story.category);
  return (
    <div className={`sj-pic sj-pic-${size}`} data-tone={story.tone}>
      <span className="sj-pic-fill" aria-hidden="true" />
      {story.youtube ? (
        // eslint-disable-next-line @next/next/no-img-element -- YouTube's own still, not ours to resize
        <img className="sj-pic-img" src={youtubeThumb(story.youtube.id)} alt="" loading="lazy" decoding="async" />
      ) : (
        story.photo && (
          // eslint-disable-next-line @next/next/no-img-element -- sizes come ready-made from the photo's host
          <img
            className="sj-pic-img"
            {...photoSources(story.photo.src)}
            sizes={PHOTO_SIZES[size]}
            alt={t(story.photo.alt, lang)}
            data-focus={story.photo.focus}
            // The large picture is the first thing people see: fetch it first.
            loading={size === "lg" ? "eager" : "lazy"}
            fetchPriority={size === "lg" ? "high" : undefined}
            decoding="async"
          />
        )
      )}
      {story.kind === "video" && (
        <span className="sj-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path fill="currentColor" d="M8 5v14l11-7z" />
          </svg>
        </span>
      )}
      {story.kind === "photo" && <span className="sj-pic-badge">{t(ui.gallery, lang)}</span>}
      {!story.youtube && !story.photo && (
        <span className="sj-pic-label" aria-hidden="true">
          {cat ? t(cat.name, lang) : ""}
        </span>
      )}
    </div>
  );
}

export function Kicker({ story, lang }: { story: Story; lang: Lang }) {
  const cat = categoryOf(story.category);
  const dist = districtOf(story.district);
  return (
    <p className="sj-kicker">
      {cat && <Link href={href(`/category/${cat.slug}`, lang)}>{t(cat.name, lang)}</Link>}
      {dist && (
        <>
          <span aria-hidden="true"> · </span>
          <Link href={href(`/district/${dist.slug}`, lang)}>{t(dist.name, lang)}</Link>
        </>
      )}
    </p>
  );
}

export function StoryCard({
  story,
  lang,
  variant = "card",
}: {
  story: Story;
  lang: Lang;
  variant?: "card" | "row" | "text";
}) {
  const url = href(`/news/${story.slug}`, lang);
  return (
    <article className={`sj-card sj-card-${variant}`}>
      {variant !== "text" && (
        <Link href={url} tabIndex={-1} aria-hidden="true">
          <Picture story={story} lang={lang} size={variant === "row" ? "sm" : "md"} />
        </Link>
      )}
      <div>
        <Kicker story={story} lang={lang} />
        <h3 className="sj-card-title">
          <Link href={url}>{t(story.headline, lang)}</Link>
        </h3>
        {variant === "card" && <p className="sj-card-sub">{t(story.subheadline, lang)}</p>}
        <p className="sj-meta">
          <time dateTime={story.publishedAt}>{dateTime(story.publishedAt, lang)}</time>
        </p>
      </div>
    </article>
  );
}

export function SectionHead({ title, more, lang, id }: { title: string; more?: string; lang: Lang; id?: string }) {
  return (
    <div className="sj-section-head">
      <h2 id={id}>{title}</h2>
      {more && (
        <Link href={href(more, lang)} className="sj-more">
          {t(ui.readMore, lang)} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}

/**
 * Ad slots stay hidden until real ads are booked. Set this to true to show
 * the placeholder boxes again (for example to check the layout).
 */
const SHOW_EMPTY_AD_SLOTS = false;

export function AdSlot({ lang, size = "wide" }: { lang: Lang; size?: "wide" | "box" }) {
  if (!SHOW_EMPTY_AD_SLOTS) return null;
  return (
    <aside className={`sj-ad sj-ad-${size}`} aria-label={t(ui.advert, lang)}>
      <span className="sj-ad-label">{t(ui.advert, lang)}</span>
      <span className="sj-ad-fill">{size === "wide" ? "728 × 90" : "300 × 250"}</span>
    </aside>
  );
}


function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        d="m20 20-4.5-4.5M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z"
      />
    </svg>
  );
}

type NavProps = { lang: Lang; active?: string; /** How many sections stay in the bar on phones; the rest move into More. */ onPhone: number };

/** The main sections as a row of links, used by the masthead and the floating pill. */
function CategoryLinks({ lang, active, onPhone, className, withHome }: NavProps & { className: string; withHome?: boolean }) {
  return (
    <ul className={className}>
      {withHome && (
        <li>
          <Link href={href("/", lang)} aria-current={active === "home" ? "page" : undefined}>
            {lang === "as" ? "মুখ্য পৃষ্ঠা" : "Home"}
          </Link>
        </li>
      )}
      {/* Phones: Horoscope takes Assam's place in the bar (Assam moves under More). */}
      <li data-phone>
        <Link href={href("/rashifal", lang)} aria-current={active === "rashifal" ? "page" : undefined}>
          {t(RASHIFAL_NAME, lang)}
        </Link>
      </li>
      {primary.map((c, i) => (
        // data-small: the last one on phones also leaves on small phones.
        <li key={c.slug} data-wide={i === 0 || i >= onPhone || undefined} data-small={i === onPhone - 1 || undefined}>
          <Link href={href(`/category/${c.slug}`, lang)} aria-current={active === c.slug ? "page" : undefined}>
            {t(c.name, lang)}
          </Link>
        </li>
      ))}
      {/* Wider screens: Horoscope at the end of the bar. */}
      <li data-wide>
        <Link href={href("/rashifal", lang)} aria-current={active === "rashifal" ? "page" : undefined}>
          {t(RASHIFAL_NAME, lang)}
        </Link>
      </li>
    </ul>
  );
}

/** "More": the other sections, plus on phones the main ones that left the bar. */
function MoreMenu({ lang, active, onPhone }: NavProps) {
  const link = (c: Category, narrow?: boolean, small?: boolean) => (
    <li key={c.slug} data-narrow={narrow || undefined} data-small={small || undefined}>
      <Link href={href(`/category/${c.slug}`, lang)} aria-current={active === c.slug ? "page" : undefined}>
        {t(c.name, lang)}
      </Link>
    </li>
  );
  return (
    <NavMore label={lang === "as" ? "আৰু" : "More"} current={secondary.some((c) => c.slug === active)}>
      <ul className="sj-more-list">
        {link(primary[0], true)}
        {onPhone > 1 && link(primary[onPhone - 1], false, true)}
        {primary.slice(onPhone).map((c) => link(c, true))}
        {secondary.map((c) => link(c))}
        <li className="sj-more-districts">
          <Link href={href("/districts", lang)}>{t(ui.allDistricts, lang)} →</Link>
        </li>
      </ul>
    </NavMore>
  );
}

export function SiteShell({
  lang,
  path,
  active,
  children,
}: {
  lang: Lang;
  /** Current path without the language parameter, for the language switch. */
  path: string;
  active?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="sj" lang={lang === "as" ? "as" : "en"}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="sj-util">
        <div className="sj-wrap sj-util-inner">
          <span className="sj-date">{longDate(new Date(), lang)}</span>
          <LiveClock lang={lang} />
          <span className="sj-spacer" />
          <ul className="sj-social" aria-label="SJ24 on social media">
            {social.map((s) => (
              <li key={s.name}>
                <a href={s.url} aria-label={s.name} title={s.name} data-brand={s.name.toLowerCase()}>
                  <span className="sj-social-tile">
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                      <path fill="currentColor" d={s.d} />
                    </svg>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {/* Not prefetched: following a language link remembers (or forgets) the choice. */}
          <nav className="sj-lang" aria-label="Language">
            <Link href={path.includes("?") ? `${path}&lang=en` : `${path}?lang=en`} prefetch={false} aria-current={lang === "en" ? "true" : undefined} hrefLang="en">
              English
            </Link>
            <Link href={href(path, "as")} prefetch={false} aria-current={lang === "as" ? "true" : undefined} hrefLang="as" lang="as">
              অসমীয়া
            </Link>
          </nav>
          <ThemeToggle label={t(ui.dark, lang)} />
          <ReaderButton lang={lang} />
        </div>
      </div>

      <header className="sj-header">
        <div className="sj-masthead">
          <div className="sj-wrap sj-masthead-inner">
            <Link href={href("/", lang)} className="sj-brand" aria-label="SATYAMEV JAYATE 24, home">
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized; 1x, 2x and 3x */}
              <img
                src="/brand/sj24-logo-72.webp"
                srcSet="/brand/sj24-logo-72.webp 1x, /brand/sj24-logo-144.webp 2x, /brand/sj24-logo-216.webp 3x"
                alt=""
                width={257}
                height={72}
                className="sj-logo"
                fetchPriority="high"
              />
            </Link>
            <p className="sj-tagline">{t(ui.tagline, lang)}</p>
            <span className="sj-spacer" />
            <form action="/search" method="get" className="sj-search" role="search">
              <label htmlFor="sj-q" className="visually-hidden">
                {t(ui.search, lang)}
              </label>
              <input id="sj-q" name="q" type="search" placeholder={t(ui.search, lang)} className="sj-search-input" />
              {lang === "as" && <input type="hidden" name="lang" value="as" />}
              <button type="submit" className="sj-icon-btn" aria-label={t(ui.search, lang)}>
                <SearchIcon />
              </button>
            </form>
          </div>
        </div>

        <nav className="sj-nav" aria-label="Sections">
          <div className="sj-wrap sj-nav-inner">
            <CategoryLinks lang={lang} active={active} onPhone={3} className="sj-nav-list" withHome />
            <MoreMenu lang={lang} active={active} onPhone={3} />
          </div>
        </nav>
      </header>

      <FloatingNav label={lang === "as" ? "শাখা (সৰু)" : "Sections, compact"}>
        <Link href={href("/", lang)} className="sj-float-mark" aria-label="SATYAMEV JAYATE 24, home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sj24-icon-96.png" alt="" width={30} height={30} />
        </Link>
        <CategoryLinks lang={lang} active={active} onPhone={2} className="sj-float-links" />
        <MoreMenu lang={lang} active={active} onPhone={2} />
        <Link href={href("/search", lang)} className="sj-float-search" aria-label={t(ui.search, lang)}>
          <SearchIcon />
        </Link>
      </FloatingNav>

      <main id="main" className="sj-main">
        {children}
      </main>

      <SiteFooter lang={lang} />
      <CookieBanner lang={lang} />
    </div>
  );
}

export const infoPages = [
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
] as const;

const aboutPages = new Set(["about", "publisher", "team", "contact", "advertise", "join", "reporter-registration"]);

function SiteFooter({ lang }: { lang: Lang }) {
  const as = lang === "as";
  const columns = [
    {
      title: as ? "শাখা" : "Sections",
      links: [
        ...categories.slice(0, 8).map((c) => ({ to: `/category/${c.slug}`, label: t(c.name, lang) })),
        { to: "/rashifal", label: t(RASHIFAL_NAME, lang) },
        { to: "/today", label: t(SPECIAL_NAME, lang) },
        { to: "/districts", label: t(ui.allDistricts, lang) },
      ],
    },
    {
      title: "SJ24",
      links: infoPages
        .filter(([slug]) => aboutPages.has(slug))
        .map(([slug, title]) => ({ to: `/p/${slug}`, label: as ? (titlesAs[slug] ?? title) : title })),
    },
    {
      title: as ? "নীতি" : "Policies",
      links: infoPages
        .filter(([slug]) => !aboutPages.has(slug))
        .map(([slug, title]) => ({ to: `/p/${slug}`, label: as ? (titlesAs[slug] ?? title) : title })),
    },
  ];
  return (
    <footer className="sj-footer">
      {/* The crowd stands on its own light strip; the dark sheet rises over
          their feet with a curved top edge and holds everything else. */}
      <div className="sj-footer-crowd">
        <p className="sj-footer-mark" aria-hidden="true">
          SJ24
        </p>
        <CrowdVideo
          pauseLabel={as ? "ভিডিঅ' ৰখাওক" : "Pause the crowd animation"}
          playLabel={as ? "ভিডিঅ' চলাওক" : "Play the crowd animation"}
        />
      </div>
      <div className="sj-foot-sheet">
      <section className="sj-foot-news" aria-labelledby="foot-news-h">
        <div className="sj-wrap sj-foot-news-inner">
          <p className="sj-foot-eyebrow">{as ? "দৈনিক বাতৰি-পত্ৰ" : "Daily newsletter"}</p>
          <h2 id="foot-news-h">{as ? "প্ৰতিদিনে ৰাতিপুৱা SJ24" : "SJ24, every morning"}</h2>
          <p className="sj-foot-lede">
            {as
              ? "অসম আৰু উত্তৰ-পূবৰ দিনটোৰ আটাইতকৈ গুৰুত্বপূৰ্ণ বাতৰি, প্ৰতিদিনে ৰাতিপুৱা এবাৰ, অসমীয়া বা ইংৰাজীত।"
              : "The day's most important stories from Assam and the Northeast, once every morning, in English or Assamese."}
          </p>
          <NewsletterForm lang={lang} />
          <p className="sj-foot-small">
            {as ? "বিনামূলীয়া। আপোনাৰ ইমেইল কেৱল বাতৰি-পত্ৰৰ বাবে ব্যৱহাৰ কৰা হ'ব।" : "Free. We use your email only to send the newsletter."}{" "}
            <Link href={href("/p/privacy", lang)}>{as ? "গোপনীয়তা নীতি" : "Privacy Policy"}</Link>
          </p>
        </div>
      </section>

      <div className="sj-wrap sj-foot-contact">
        <div>
          <h2>{as ? "অভিযোগ বিষয়া" : "Grievance Officer"}</h2>
          <p>
            {contact.grievanceName ?? <em>{as ? "পিছত যোগ কৰা হ'ব" : "to be added"}</em>}
            {contact.grievanceEmail && (
              <>
                <br />
                {as ? "ইমেইল" : "Email"}: <a href={`mailto:${contact.grievanceEmail}`}>{contact.grievanceEmail}</a>
              </>
            )}
          </p>
        </div>
        <div>
          <h2>{as ? "প্ৰকাশক" : "Published by"}</h2>
          <p>{t(ui.publisher, lang)}</p>
        </div>
      </div>

      <div className="sj-wrap sj-foot-links">
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2>{col.title}</h2>
            <ul>
              {col.links.map((l) => (
                <li key={l.to}>
                  <Link href={href(l.to, lang)}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="sj-wrap sj-foot-social">
        <ul aria-label={as ? "সামাজিক মাধ্যমত SJ24" : "SJ24 on social media"}>
          {social.map((s) => (
            <li key={s.name}>
              <a href={s.url} data-brand={s.name.toLowerCase()}>
                <span className="sj-foot-ring">
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path fill="currentColor" d={s.d} />
                  </svg>
                </span>
                <span>{s.name}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="sj-footer-statement">{as ? "এখন দেশ, অজস্ৰ কণ্ঠ।" : "One country, countless voices."}</p>
        <p className="sj-foot-sub">
          {as
            ? "অসম, উত্তৰ-পূব, ভাৰত আৰু বিশ্বৰ পৰা SJ24-ৰ বাতৰি।"
            : "SJ24 reports from Assam, the Northeast, India and the world."}
        </p>
      </div>

      <div className="sj-footer-base">
        <div className="sj-wrap">
          <p>
            © {new Date().getFullYear()} SATYAMEV JAYATE 24 · www.sj24.in · Gousamuh Gramaya Foundation ·{" "}
            <a href="/team">{as ? "নিউজৰুম (দলৰ বাবে)" : "Team sign-in"}</a>
          </p>
          <a href="#main" className="sj-totop">
            {as ? "ওপৰলৈ" : "Back to top"} <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
      </div>
    </footer>
  );
}
