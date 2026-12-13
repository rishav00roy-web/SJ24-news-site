import Link from "next/link";
import { SiteShell } from "./site";
import { ShareBar } from "./client/share-bar";
import { SITE } from "@/lib/sj24/agents";
import { href, t, ui, type Lang } from "@/lib/sj24/i18n";
import { longDate } from "@/lib/sj24/format";
import { dayAsDate, shiftDay, todayIst } from "@/lib/sj24/rashifal";
import { SPECIAL_NAME, specialFor, type SpecialDay } from "@/lib/sj24/special";

/** Today's Special page: the day's title and text, with share buttons and a day pager. */
export function SpecialView({ lang, day, data }: { lang: Lang; day: string; data: SpecialDay | null }) {
  const as = lang === "as";
  const today = todayIst();
  const prev = shiftDay(day, -1);
  const next = shiftDay(day, 1);
  const piece = data ? specialFor(data, lang) : null;
  const path = day === today ? "/today" : `/today?day=${day}`;
  const dayLink = (d: string) => href(d === today ? "/today" : `/today?day=${d}`, lang);
  const share = piece ? (
    <ShareBar
      url={`${SITE}/today?day=${day}${as ? "&lang=as" : ""}`}
      title={`${piece.title} | ${t(SPECIAL_NAME, lang)}`}
      labels={{
        share: t(ui.share, lang),
        copy: t(ui.copyLink, lang),
        copied: t(ui.copied, lang),
        more: t(ui.moreShare, lang),
      }}
    />
  ) : null;

  return (
    <SiteShell lang={lang} path={path} active="today">
      <div className="sj-wrap sj-special">
        <p className="sj-special-kicker">{t(SPECIAL_NAME, lang)}</p>
        <div className="sj-rashi-day">
          <p className="sj-rashi-date">
            <time dateTime={day}>{longDate(dayAsDate(day), lang)}</time>
          </p>
          <nav className="sj-rashi-pager" aria-label={as ? "আন দিন" : "Other days"}>
            <Link href={dayLink(prev)} rel="prev">
              ← {as ? "আগৰ দিন" : "Previous day"}
            </Link>
            {next <= today && (
              <Link href={dayLink(next)} rel="next">
                {as ? "পিছৰ দিন" : "Next day"} →
              </Link>
            )}
          </nav>
        </div>
        {!piece ? (
          <>
            <h1 className="sj-page-title">{t(SPECIAL_NAME, lang)}</h1>
            <p className="sj-empty">
              {as ? "এই দিনৰ বিশেষ লেখা এতিয়াও প্ৰকাশ হোৱা নাই।" : "Nothing has been published for this day yet."}
            </p>
          </>
        ) : (
          <article lang={piece.textLang}>
            <h1 className="sj-special-title">{piece.title}</h1>
            <div className="sj-rashi-share">{share}</div>
            <div className="sj-special-body">
              {piece.paras.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="sj-rashi-share sj-rashi-share-end">{share}</div>
          </article>
        )}
      </div>
    </SiteShell>
  );
}
