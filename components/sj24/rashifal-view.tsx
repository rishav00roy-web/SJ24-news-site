import Link from "next/link";
import { SiteShell } from "./site";
import { href, t, type Lang } from "@/lib/sj24/i18n";
import { longDate } from "@/lib/sj24/format";
import { RASHIFAL_NAME, SIGNS, dayAsDate, shiftDay, todayIst, type RashifalDay } from "@/lib/sj24/rashifal";

/** The daily Rashifal: twelve sign cards, written in Assamese by the desk. */
export function RashifalView({ lang, day, data }: { lang: Lang; day: string; data: RashifalDay | null }) {
  const as = lang === "as";
  const today = todayIst();
  const shown = data?.day ?? day;
  const prev = shiftDay(shown, -1);
  const next = shiftDay(shown, 1);
  const dayLink = (d: string) => href(d === today ? "/rashifal" : `/rashifal?day=${d}`, lang);
  return (
    <SiteShell lang={lang} path={shown === today ? "/rashifal" : `/rashifal?day=${shown}`} active="rashifal">
      <div className="sj-wrap">
        <h1 className="sj-page-title">
          {as ? "আজিৰ ৰাশিফল" : "Daily Rashifal"}
        </h1>
        <div className="sj-rashi-day">
          <p className="sj-rashi-date">
            <time dateTime={shown}>{longDate(dayAsDate(shown), lang)}</time>
          </p>
          <nav className="sj-rashi-pager" aria-label={as ? "আন দিনৰ ৰাশিফল" : "Other days"}>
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
        {data ? (
          <ol className="sj-rashi-grid">
            {SIGNS.map((s, i) => (
              <li key={s.slug} id={s.slug} className="sj-rashi-card">
                <div className="sj-rashi-head">
                  <span className="sj-rashi-symbol" aria-hidden="true">
                    {s.symbol}
                  </span>
                  <div>
                    <h2 className="sj-rashi-name">
                      <span lang="as">{s.name.as}</span>
                      {!as && <span className="sj-rashi-en"> · {s.name.en}</span>}
                    </h2>
                    <p className="sj-rashi-dates">{t(s.dates, lang)}</p>
                  </div>
                </div>
                <p className="sj-rashi-text" lang="as">
                  {data.signs[i]?.trim() || "—"}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="sj-empty">
            {as ? "এই দিনৰ ৰাশিফল এতিয়াও প্ৰকাশ হোৱা নাই।" : "The Rashifal for this day has not been published yet."}
          </p>
        )}
        <p className="sj-rashi-note">
          {as
            ? `${t(RASHIFAL_NAME, lang)} কেৱল মনোৰঞ্জনৰ বাবে। সিদ্ধান্ত লোৱাৰ আগতে নিজৰ বিবেচনা ব্যৱহাৰ কৰক।`
            : "Rashifal is for entertainment only. Use your own judgement before making decisions."}
        </p>
      </div>
    </SiteShell>
  );
}
