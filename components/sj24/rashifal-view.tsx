import Link from "next/link";
import { SiteShell } from "./site";
import { ShareBar } from "./client/share-bar";
import { SITE } from "@/lib/sj24/agents";
import { ui } from "@/lib/sj24/i18n";
import { href, t, type Lang } from "@/lib/sj24/i18n";
import { longDate } from "@/lib/sj24/format";
import {
  RASHIFAL_NAME,
  SIGNS,
  dayAsDate,
  luckyBits,
  parseRashifal,
  shiftDay,
  todayIst,
  type RashifalDay,
} from "@/lib/sj24/rashifal";

/** A "label: value" line with the label in bold. */
function Line({ text }: { text: string }) {
  const m = text.match(/^([^:：]{1,24})[:：]\s*(.+)$/);
  return m ? (
    <>
      <strong>{m[1]}:</strong> {m[2]}
    </>
  ) : (
    <>{text}</>
  );
}

/** The daily Rashifal: twelve sign cards, written in Assamese by the desk. */
export function RashifalView({
  lang,
  day,
  data,
}: {
  lang: Lang;
  day: string;
  data: RashifalDay | null;
}) {
  const as = lang === "as";
  const today = todayIst();
  const shown = data?.day ?? day;
  const prev = shiftDay(shown, -1);
  const next = shiftDay(shown, 1);
  const parsed = data?.body ? parseRashifal(data.body) : null;
  const texts = parsed && parsed.found ? parsed.signs : (data?.signs ?? []);
  const shareUrl = `${SITE}/rashifal?day=${shown}${as ? "&lang=as" : ""}`;
  const shareTitle = `ৰাশিফল, ${longDate(dayAsDate(shown), "as")} | সত্যমেৱ জয়তে ২৪`;
  const shareLabels = {
    share: t(ui.share, lang),
    copy: t(ui.copyLink, lang),
    copied: t(ui.copied, lang),
    more: t(ui.moreShare, lang),
  };
  const dayLink = (d: string) =>
    href(d === today ? "/rashifal" : `/rashifal?day=${d}`, lang);
  return (
    <SiteShell
      lang={lang}
      path={shown === today ? "/rashifal" : `/rashifal?day=${shown}`}
      active="rashifal"
    >
      <div className="sj-wrap">
        <h1 className="sj-page-title">
          {as ? "আজিৰ ৰাশিফল" : "Daily Rashifal"}
        </h1>
        <div className="sj-rashi-day">
          <p className="sj-rashi-date">
            <time dateTime={shown}>{longDate(dayAsDate(shown), lang)}</time>
          </p>
          <nav
            className="sj-rashi-pager"
            aria-label={as ? "আন দিনৰ ৰাশিফল" : "Other days"}
          >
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
        {data && (
          <div className="sj-rashi-share">
            <ShareBar url={shareUrl} title={shareTitle} labels={shareLabels} />
          </div>
        )}
        {parsed && parsed.header.length > 0 && (
          <div className="sj-rashi-intro" lang="as">
            {parsed.header.map((l, i) =>
              l ? (
                <p key={i} className={i === 0 ? "sj-rashi-lead" : undefined}>
                  <Line text={l} />
                </p>
              ) : (
                <span key={i} className="sj-rashi-gap" />
              ),
            )}
          </div>
        )}
        {data && parsed && !parsed.found ? (
          <p className="sj-rashi-text sj-rashi-plain" lang="as">
            {data.body}
          </p>
        ) : data ? (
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
                      {!as && (
                        <span className="sj-rashi-en"> · {s.name.en}</span>
                      )}
                    </h2>
                    <p className="sj-rashi-dates">{t(s.dates, lang)}</p>
                  </div>
                </div>
                {(() => {
                  const { colour, number, rest } = luckyBits(
                    texts[i]?.trim() || "—",
                  );
                  return (
                    <>
                      <p className="sj-rashi-text" lang="as">
                        {rest}
                      </p>
                      {(colour || number) && (
                        <p className="sj-rashi-lucky" lang="as">
                          {colour && <span>শুভ ৰং: {colour}</span>}
                          {number && <span>শুভ সংখ্যা: {number}</span>}
                        </p>
                      )}
                    </>
                  );
                })()}
              </li>
            ))}
          </ol>
        ) : (
          <p className="sj-empty">
            {as
              ? "এই দিনৰ ৰাশিফল এতিয়াও প্ৰকাশ হোৱা নাই।"
              : "The Rashifal for this day has not been published yet."}
          </p>
        )}
        {parsed && parsed.footer.length > 0 ? (
          <p className="sj-rashi-note" lang="as">
            {parsed.footer.map((l, i) => (
              <span key={i}>
                <Line text={l} />{" "}
              </span>
            ))}
          </p>
        ) : (
          <p className="sj-rashi-note">
            {as
              ? `${t(RASHIFAL_NAME, lang)} কেৱল মনোৰঞ্জনৰ বাবে। সিদ্ধান্ত লোৱাৰ আগতে নিজৰ বিবেচনা ব্যৱহাৰ কৰক।`
              : "Rashifal is for entertainment only. Use your own judgement before making decisions."}
          </p>
        )}
        {data && (
          <div className="sj-rashi-share sj-rashi-share-end">
            <ShareBar url={shareUrl} title={shareTitle} labels={shareLabels} />
          </div>
        )}
      </div>
    </SiteShell>
  );
}
