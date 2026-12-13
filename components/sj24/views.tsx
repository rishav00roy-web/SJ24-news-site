import Link from "next/link";
import { href, t, ui, type Lang } from "@/lib/sj24/i18n";
import { dateTime, dayMonthYear } from "@/lib/sj24/format";
import {
  categoryOf,
  districtOf,
  districts,
  type Story,
} from "@/lib/sj24/catalog";
import { homepageLead, topStories } from "@/lib/sj24/content";
import { LineFigure } from "./client/line-figure";
import { BandMap } from "./client/band-map";
import { HeroVideo } from "./client/hero-video";
import { contact, pages, titlesAs, type ContactKey } from "@/lib/sj24/pages";
import { ReadGate } from "./client/read-gate";
import { ElasticDivider } from "./client/motion";
import { ShareBar } from "./client/share-bar";
import { RashifalPick, type PickSign } from "./client/rashifal-pick";
import { SPECIAL_NAME, specialItem } from "@/lib/sj24/special";
import { ViewPing } from "./client/view-ping";
import { VideoLogo } from "@/components/sj24/video-logo";
import {
  AdSlot,
  Kicker,
  Picture,
  SectionHead,
  SiteShell,
  StoryCard,
  infoPages,
} from "./site";

const SITE = "https://sj24.in";

function TopStories({ lang, stories }: { lang: Lang; stories: Story[] }) {
  const top = topStories(stories);
  if (!top.length) return null;
  return (
    <section className="sj-mostread" aria-labelledby="mr-h">
      <h2 id="mr-h" className="sj-rail-title">
        {t(ui.topStories, lang)}
      </h2>
      <ol>
        {top.map((s) => (
          <li key={s.slug}>
            <Link href={href(`/news/${s.slug}`, lang)}>
              {t(s.headline, lang)}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HomeView({
  lang,
  stories,
  rashifal,
  todaySpecial,
}: {
  lang: Lang;
  stories: Story[];
  /** Today's Rashifal, once it is live; null hides the box. */
  rashifal?: PickSign[] | null;
  /** Today's Special, once it is live; null hides the box. */
  todaySpecial?: { title: string; paras: string[]; textLang: Lang } | null;
}) {
  // Stories arrive newest first.
  const videos = stories.filter((s) => s.kind === "video");
  // The newest video leads the page and plays; without one, the lead story does.
  const { lead, ordered, news, video: heroVideo } = homepageLead(stories);
  const side = ordered.filter((s) => s !== lead).slice(0, heroVideo ? 5 : 4);
  // Each story appears once on the page.
  const shown = new Set([lead, ...side]);
  const latest = news.filter((s) => !shown.has(s)).slice(0, 4);
  latest.forEach((s) => shown.add(s));
  const ne = stories.filter((s) =>
    ["northeast", "national"].includes(s.category),
  );
  const districtStories = stories.filter((s) => s.district).slice(0, 3);
  const moreVideos = videos.filter((s) => !shown.has(s));
  const photos = stories.filter((s) => s.kind === "photo");
  const special = stories.filter((s) =>
    ["special-reports", "explainers"].includes(s.category),
  );
  const opinion = stories.filter((s) => s.category === "opinion");
  const rural = stories.filter(
    (s) =>
      ["agriculture", "culture"].includes(s.category) &&
      s.kind !== "video" &&
      !shown.has(s),
  );
  const regions =
    lang === "as"
      ? ["অসম", "উত্তৰ-পূব", "ভাৰত", "বিশ্ব"]
      : ["Assam", "the Northeast", "India", "the world"];

  // Phones read the lead, then Latest news, then Today's Special; Top stories come after.
  const latestEl =
    latest.length > 0 ? (
      <>
        <SectionHead title={t(ui.latest, lang)} lang={lang} />
        <div className="sj-grid-4">
          {latest.map((s) => (
            <StoryCard key={s.slug} story={s} lang={lang} />
          ))}
        </div>
      </>
    ) : null;
  // Rendered twice (phone and desktop copies), so each copy gets its own heading id.
  const specialEl = (id: string) =>
    todaySpecial ? (
      <section
        className="sj-special-home"
        aria-labelledby={id}
        lang={todaySpecial.textLang}
      >
        <SectionHead
          title={t(SPECIAL_NAME, lang)}
          more="/today"
          lang={lang}
          id={id}
        />
        <p className="sj-special-home-title">
          <Link href={href("/today", lang)}>{todaySpecial.title}</Link>
        </p>
        <div className="sj-special-cards">
          {todaySpecial.paras.map((p, i) => {
            const { year, text } = specialItem(p);
            return (
              <article key={i} className="sj-card sj-card-text">
                {year && <p className="sj-kicker sj-special-year">{year}</p>}
                <h3 className="sj-card-title">
                  <Link href={href("/today", lang)}>{text}</Link>
                </h3>
              </article>
            );
          })}
        </div>
      </section>
    ) : null;

  if (!lead) {
    return (
      <SiteShell lang={lang} path="/" active="home">
        <div className="sj-wrap">
          <h1 className="sj-page-title">SATYAMEV JAYATE 24</h1>
          <p className="sj-empty">{t(ui.noStories, lang)}</p>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell lang={lang} path="/" active="home">
      <h1 className="visually-hidden">
        {lang === "as"
          ? "সত্যমেৱ জয়তে ২৪: অসম, উত্তৰ-পূব, ভাৰত আৰু বিশ্বৰ বাতৰি"
          : "SATYAMEV JAYATE 24: news from Assam, the Northeast, India and the world"}
      </h1>
      <div className="sj-wrap">
        <section className="sj-hero" aria-label="Top stories">
          <article className="sj-lead">
            {lead.youtube ? (
              <HeroVideo
                id={lead.youtube.id}
                title={t(lead.headline, lang)}
                playLabel={lang === "as" ? "ভিডিঅ' চলাওক" : "Play video"}
              />
            ) : (
              <Link
                href={href(`/news/${lead.slug}`, lang)}
                tabIndex={-1}
                aria-hidden="true"
              >
                <Picture story={lead} lang={lang} size="lg" />
              </Link>
            )}
            <Kicker story={lead} lang={lang} />
            <h2 className="sj-lead-title">
              <Link href={href(`/news/${lead.slug}`, lang)}>
                {t(lead.headline, lang)}
              </Link>
            </h2>
            <p className="sj-lead-sub">{t(lead.subheadline, lang)}</p>
            <p className="sj-meta">
              {t(ui.by, lang)} {lead.byline} ·{" "}
              <time dateTime={lead.publishedAt}>
                {dateTime(lead.publishedAt, lang)}
              </time>
            </p>
          </article>
          {(latestEl || todaySpecial) && (
            <div className="sj-phone-only">
              {latestEl}
              {specialEl("tsp-h-phone")}
            </div>
          )}
          <div className="sj-hero-side">
            <h2 className="sj-rail-title">{t(ui.topStories, lang)}</h2>
            {side.map((s) => (
              <StoryCard key={s.slug} story={s} lang={lang} variant="row" />
            ))}
            {rashifal && (
              <RashifalPick
                lang={lang}
                signs={rashifal}
                allHref={href("/rashifal", lang)}
                shareUrl={`${SITE}/rashifal`}
              />
            )}
          </div>
        </section>
      </div>

      {todaySpecial && (
        <div className="sj-wrap sj-desk-only">{specialEl("tsp-h")}</div>
      )}

      <section className="sj-band">
        <div className="sj-wrap">
          <BandMap
            prefix={lang === "as" ? "SJ24 ৰ বাতৰি:" : "SJ24 reports from"}
            words={regions}
            pauseLabel={
              lang === "as" ? "মানচিত্ৰ ৰখাওক" : "Pause the map animation"
            }
            playLabel={
              lang === "as" ? "মানচিত্ৰ চলাওক" : "Play the map animation"
            }
          />
        </div>
      </section>

      <div className="sj-wrap">
        {latestEl && <div className="sj-desk-only">{latestEl}</div>}

        <AdSlot lang={lang} />
        <ElasticDivider />

        <section className="sj-districts" aria-labelledby="dist-h">
          <div className="sj-stage sj-districts-figure">
            <LineFigure
              kind="relay"
              label={
                lang === "as"
                  ? "সজ্জাৰ ৰেখাচিত্ৰ: এটা কেন্দ্ৰৰ পৰা শাখাবোৰলৈ সংযোগ।"
                  : "Decorative line drawing: one hub connected to branches of tiles; the route to the one you point at lights up."
              }
            />
            <p className="sj-stage-note">
              {lang === "as"
                ? "এটা নিউজৰুম · ৩৫খন জিলা"
                : "One newsroom · 35 districts"}
            </p>
          </div>
          <div>
            <SectionHead
              id="dist-h"
              title={t(ui.districts, lang)}
              more="/districts"
              lang={lang}
            />
            <ul className="sj-chips">
              {districts.slice(0, 14).map((d) => (
                <li key={d.slug}>
                  <Link
                    href={href(`/district/${d.slug}`, lang)}
                    className="sj-chip"
                  >
                    {t(d.name, lang)}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={href("/districts", lang)}
                  className="sj-chip sj-chip-strong"
                >
                  {t(ui.allDistricts, lang)} ({districts.length})
                </Link>
              </li>
            </ul>
            <div className="sj-grid-3">
              {districtStories.map((s) => (
                <StoryCard key={s.slug} story={s} lang={lang} variant="text" />
              ))}
            </div>
          </div>
        </section>

        {ne.length > 0 && (
          <>
            <ElasticDivider />
            <section aria-labelledby="ne-h">
              <SectionHead
                id="ne-h"
                title={t(ui.northeast, lang)}
                more="/category/northeast"
                lang={lang}
              />
              <div className="sj-grid-3">
                {ne.slice(0, 3).map((s) => (
                  <StoryCard key={s.slug} story={s} lang={lang} />
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      {moreVideos.length > 0 && (
        <section className="sj-video" aria-labelledby="v-h">
          <div className="sj-wrap">
            <SectionHead id="v-h" title={t(ui.video, lang)} lang={lang} />
            <div className="sj-video-grid">
              {moreVideos.slice(0, 4).map((s, i) => (
                <StoryCard
                  key={s.slug}
                  story={s}
                  lang={lang}
                  variant={i === 0 ? "card" : "row"}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="sj-wrap">
        {photos.length > 0 && (
          <section aria-labelledby="g-h">
            <SectionHead id="g-h" title={t(ui.gallery, lang)} lang={lang} />
            <div className="sj-grid-3">
              {photos.map((s) => (
                <StoryCard key={s.slug} story={s} lang={lang} />
              ))}
            </div>
          </section>
        )}

        {(special.length > 0 || opinion.length > 0 || rural.length > 0) && (
          <>
            <ElasticDivider />
            <div className="sj-two">
              {special.length > 0 && (
                <section aria-labelledby="sp-h">
                  <SectionHead
                    id="sp-h"
                    title={t(ui.explainers, lang)}
                    more="/category/explainers"
                    lang={lang}
                  />
                  {special.slice(0, 3).map((s) => (
                    <StoryCard
                      key={s.slug}
                      story={s}
                      lang={lang}
                      variant="row"
                    />
                  ))}
                </section>
              )}
              {(opinion.length > 0 || rural.length > 0) && (
                <section
                  aria-labelledby={opinion.length ? "op-h" : "ru-h"}
                  className="sj-opinion"
                >
                  {opinion.length > 0 && (
                    <>
                      <SectionHead
                        id="op-h"
                        title={t(ui.opinion, lang)}
                        more="/category/opinion"
                        lang={lang}
                      />
                      {opinion.map((s) => (
                        <StoryCard
                          key={s.slug}
                          story={s}
                          lang={lang}
                          variant="text"
                        />
                      ))}
                    </>
                  )}
                  {rural.length > 0 && (
                    <>
                      <SectionHead
                        id="ru-h"
                        title={t(ui.rural, lang)}
                        lang={lang}
                      />
                      {rural.map((s) => (
                        <StoryCard
                          key={s.slug}
                          story={s}
                          lang={lang}
                          variant="row"
                        />
                      ))}
                    </>
                  )}
                </section>
              )}
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}

export function ArticleView({
  story,
  lang,
  stories,
}: {
  story: Story;
  lang: Lang;
  stories: Story[];
}) {
  const dist = districtOf(story.district);
  const others = stories.filter((s) => s.slug !== story.slug);
  const related = others
    .filter((s) => s.category === story.category)
    .slice(0, 3);
  const more = [
    ...related,
    ...others.filter((s) => !related.includes(s)),
  ].slice(0, 3);
  const url = `${SITE}/news/${story.slug}`;
  const title = t(story.headline, lang);
  // The homepage's main story is always free to read.
  const free = homepageLead(stories).lead?.slug === story.slug;
  const shareUrl = lang === "as" ? `${url}?lang=as` : url;
  const shareLabels = {
    share: t(ui.share, lang),
    copy: t(ui.copyLink, lang),
    copied: t(ui.copied, lang),
    more: t(ui.moreShare, lang),
  };
  return (
    <SiteShell lang={lang} path={`/news/${story.slug}`} active={story.category}>
      <div className="sj-wrap sj-article-layout">
        <article className="sj-article">
          <ViewPing slug={story.slug} />
          <Kicker story={story} lang={lang} />
          <h1 className="sj-article-title">{title}</h1>
          <p className="sj-article-sub">{t(story.subheadline, lang)}</p>
          <div className="sj-byline">
            <p>
              <strong>
                {t(ui.by, lang)} {story.byline}
              </strong>
              {dist && <> · {t(dist.name, lang)}</>}
            </p>
            <p className="sj-meta">
              <time dateTime={story.publishedAt}>
                {dateTime(story.publishedAt, lang)}
              </time>
              {story.updatedAt && (
                <>
                  {" "}
                  · {lang === "as" ? "আপডেট" : "Updated"}{" "}
                  <time dateTime={story.updatedAt}>
                    {dateTime(story.updatedAt, lang)}
                  </time>
                </>
              )}
            </p>
          </div>
          <ShareBar url={shareUrl} title={title} labels={shareLabels} compact />

          {story.youtube ? (
            <figure className="sj-article-figure">
              <div className="sj-embed">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${story.youtube.id}`}
                  title={title}
                  loading="lazy"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
                <VideoLogo />
              </div>
              <figcaption>
                {t(ui.watchOn, lang)}: {story.youtube.channel} · YouTube
              </figcaption>
            </figure>
          ) : (
            story.photo && (
              <figure className="sj-article-figure">
                <Picture story={story} lang={lang} size="lg" />
                <figcaption>
                  {story.photo.caption && (
                    <>{t(story.photo.caption, lang)} · </>
                  )}
                  <span className="sj-credit">
                    {lang === "as" ? "ছবি" : "Photo"}:{" "}
                    {story.photo.creditUrl ? (
                      <a
                        href={story.photo.creditUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {story.photo.credit}
                      </a>
                    ) : (
                      story.photo.credit
                    )}
                  </span>
                </figcaption>
              </figure>
            )
          )}

          {story.correction && (
            <aside
              className="sj-correction"
              aria-label={t(ui.correction, lang)}
            >
              <strong>{t(ui.correction, lang)}:</strong>{" "}
              {t(story.correction, lang)}
            </aside>
          )}

          <ReadGate slug={story.slug} free={free} lang={lang}>
            <div className="sj-article-body">
              {story.body.map((p, i) => (
                <p key={i}>{t(p, lang)}</p>
              ))}
            </div>
            {story.photo?.more?.map((m) => (
              <figure key={m.src} className="sj-article-figure">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.src}
                  alt={t(m.alt, lang)}
                  loading="lazy"
                  className="sj-article-more"
                />
                <figcaption>
                  {m.caption && <>{t(m.caption, lang)} · </>}
                  <span className="sj-credit">
                    {lang === "as" ? "ছবি" : "Photo"}: {story.photo!.credit}
                  </span>
                </figcaption>
              </figure>
            ))}
          </ReadGate>
          <script
            type="application/ld+json"
            // Tells search engines the story is behind a free sign-up, so the
            // full text in the page isn't mistaken for hiding content.
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "NewsArticle",
                headline: title,
                datePublished: story.publishedAt,
                ...(story.updatedAt ? { dateModified: story.updatedAt } : {}),
                ...(story.photo ? { image: [story.photo.src] } : {}),
                author: { "@type": "Organization", name: story.byline },
                publisher: {
                  "@type": "Organization",
                  name: "SATYAMEV JAYATE 24",
                },
                isAccessibleForFree: free,
                ...(free
                  ? {}
                  : {
                      hasPart: {
                        "@type": "WebPageElement",
                        isAccessibleForFree: false,
                        cssSelector: ".sj-article-body",
                      },
                    }),
              }).replace(/</g, "\\u003c"),
            }}
          />

          {story.sources.length > 0 && (
            <section className="sj-sources" aria-labelledby="src-h">
              <h2 id="src-h">{t(ui.sources, lang)}</h2>
              <ul>
                {story.sources.map((src) => (
                  <li key={src.url + src.name}>
                    <a href={src.url} target="_blank" rel="noopener noreferrer">
                      {src.name}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ShareBar
            url={shareUrl}
            title={title}
            labels={{ ...shareLabels, print: t(ui.print, lang) }}
          />

          <ul className="sj-tags" aria-label="Tags">
            {story.tags.map((tag) => {
              const c = categoryOf(tag);
              const d = districtOf(tag);
              const name = c ? t(c.name, lang) : d ? t(d.name, lang) : tag;
              const link = c ? `/category/${tag}` : `/district/${tag}`;
              return (
                <li key={tag}>
                  <Link href={href(link, lang)} className="sj-chip">
                    #{name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </article>
        <aside className="sj-rail">
          <AdSlot lang={lang} size="box" />
          <TopStories lang={lang} stories={others} />
        </aside>
      </div>
      <div className="sj-wrap">
        <ElasticDivider />
        <SectionHead title={t(ui.related, lang)} lang={lang} />
        <div className="sj-grid-3">
          {more.map((s) => (
            <StoryCard key={s.slug} story={s} lang={lang} />
          ))}
        </div>
      </div>
    </SiteShell>
  );
}

export function ListView({
  lang,
  title,
  path,
  active,
  items,
}: {
  lang: Lang;
  title: string;
  path: string;
  active?: string;
  items: Story[];
}) {
  return (
    <SiteShell lang={lang} path={path} active={active}>
      <div className="sj-wrap">
        <h1 className="sj-page-title">{title}</h1>
        {path === "/search" && (
          <form
            action="/search"
            method="get"
            className="sj-search sj-search-page"
            role="search"
          >
            <label htmlFor="sj-q2" className="visually-hidden">
              {t(ui.search, lang)}
            </label>
            <input
              id="sj-q2"
              name="q"
              type="search"
              placeholder={t(ui.search, lang)}
              className="sj-search-input"
            />
            {lang === "as" && <input type="hidden" name="lang" value="as" />}
            <button type="submit" className="sj-btn">
              {t(ui.search, lang)}
            </button>
          </form>
        )}
        {path === "/search" && !items.length && (
          <div className="sj-stage sj-search-stage">
            <LineFigure
              kind="loupe"
              label={
                lang === "as"
                  ? "সজ্জাৰ ৰেখাচিত্ৰ: এখন বিবৰ্ধক কাঁচ।"
                  : "Decorative line drawing: a magnifying glass passing over a page."
              }
            />
          </div>
        )}
        {items.length ? (
          <div className="sj-grid-3">
            {items.map((s) => (
              <StoryCard key={s.slug} story={s} lang={lang} />
            ))}
          </div>
        ) : (
          <p className="sj-empty">{t(ui.noStories, lang)}</p>
        )}
      </div>
    </SiteShell>
  );
}

export function DistrictsView({
  lang,
  stories,
}: {
  lang: Lang;
  stories: Story[];
}) {
  return (
    <SiteShell lang={lang} path="/districts">
      <div className="sj-wrap">
        <h1 className="sj-page-title">{t(ui.allDistricts, lang)}</h1>
        <ul className="sj-district-grid">
          {districts.map((d) => {
            const count = stories.filter((s) => s.district === d.slug).length;
            return (
              <li key={d.slug}>
                <Link href={href(`/district/${d.slug}`, lang)}>
                  <span>{t(d.name, lang)}</span>
                  <small>{count}</small>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </SiteShell>
  );
}

/** Fills {email} and the like from SJ24's details, or marks them "to be added". */
function Filled({ text, lang }: { text: string; lang: Lang }) {
  const parts = text.split(/\{(\w+)\}/);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const key = part as ContactKey;
        const value =
          key === "ads" ? (contact.ads ?? contact.email) : contact[key];
        if (!value)
          return (
            <em key={i}>
              {lang === "as" ? "পিছত যোগ কৰা হ'ব" : "to be added"}
            </em>
          );
        return value.includes("@") ? (
          <a key={i} href={`mailto:${value}`}>
            {value}
          </a>
        ) : (
          value
        );
      })}
    </>
  );
}

export function InfoView({ lang, slug }: { lang: Lang; slug: string }) {
  const entry = infoPages.find(([s]) => s === slug);
  const page = pages[slug];
  if (!entry || !page) return null;
  const title = lang === "as" ? (titlesAs[slug] ?? entry[1]) : entry[1];
  const date = dayMonthYear(page.updated, lang);
  return (
    <SiteShell lang={lang} path={`/p/${slug}`}>
      <article className="sj-wrap sj-info">
        <h1 className="sj-page-title">{title}</h1>
        <p className="sj-info-date">
          {lang === "as" ? "শেষবাৰ আপডেট" : "Last updated"}: {date}
        </p>
        {page.intro && (
          <p className="sj-info-intro">
            <Filled text={t(page.intro, lang)} lang={lang} />
          </p>
        )}
        {page.people && (
          <ul className="sj-team" role="list">
            {page.people.map((p) => (
              <li key={p.name} className="sj-team-card">
                <span className="sj-team-initials" aria-hidden="true">
                  {p.name
                    .split(" ")
                    .filter(Boolean)
                    .map((w, i, all) =>
                      i === 0 || i === all.length - 1 ? w[0] : "",
                    )
                    .join("")}
                </span>
                <span className="sj-team-name">{p.name}</span>
                <span className="sj-team-role">{t(p.role, lang)}</span>
              </li>
            ))}
          </ul>
        )}
        {page.sections.map((s, i) => (
          <section key={i}>
            <h2>{t(s.h, lang)}</h2>
            {s.body.map((b, j) =>
              Array.isArray(b) ? (
                <ul key={j}>
                  {b.map((item, k) => (
                    <li key={k}>
                      <Filled text={t(item, lang)} lang={lang} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p key={j}>
                  <Filled text={t(b, lang)} lang={lang} />
                </p>
              ),
            )}
          </section>
        ))}
      </article>
    </SiteShell>
  );
}
