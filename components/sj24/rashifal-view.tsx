import Link from "next/link";
import { SiteShell } from "./site";
import { ShareBar } from "./client/share-bar";
import { SITE } from "@/lib/sj24/agents";
import { href, t, ui, type Lang } from "@/lib/sj24/i18n";
import { longDate } from "@/lib/sj24/format";
import {
  SIGNS,
  dayAsDate,
  latinDigits,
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

/**
 * One sign: symbol, name, the day's text, and lucky colour/number as chips.
 * A lucky number the translation lost comes from the Assamese text.
 */
function SignCard({
  index,
  text,
  assamese,
  lang,
  textLang,
}: {
  index: number;
  text: string;
  assamese?: string;
  lang: Lang;
  textLang: Lang;
}) {
  const s = SIGNS[index];
  const en = textLang === "en";
  const own = luckyBits(text.trim() || "—");
  const backup = en && assamese ? luckyBits(assamese) : null;
  const { colour, rest } = own;
  const number = own.number ?? (backup?.number ? latinDigits(backup.number) : undefined);
  return (
    <li id={s.slug} className="sj-rashi-card">
      <div className="sj-rashi-head">
        <span className="sj-rashi-symbol" aria-hidden="true">
          {s.symbol}
        </span>
        <div>
          <h2 className="sj-rashi-name">
            <span lang="as">{s.name.as}</span>
            {lang === "en" && <span className="sj-rashi-en"> · {s.name.en}</span>}
          </h2>
        </div>
      </div>
      <p className="sj-rashi-text" lang={textLang}>
        {rest}
      </p>
      {(colour || number) && (
        <p className="sj-rashi-lucky" lang={textLang}>
          {colour && (
            <span>
              {en ? "Lucky colour" : "শুভ ৰং"}: {colour}
            </span>
          )}
          {number && (
            <span>
              {en ? "Lucky number" : "শুভ সংখ্যা"}: {number}
            </span>
          )}
        </p>
      )}
    </li>
  );
}

/** The daily Rashifal: the desk's text split into an intro, twelve sign cards and a closing note. */
export function RashifalView({ lang, day, data }: { lang: Lang; day: string; data: RashifalDay | null }) {
  const as = lang === "as";
  const today = todayIst();
  const shown = data?.day ?? day;
  const prev = shiftDay(shown, -1);
  const next = shiftDay(shown, 1);

  // English readers get the English version when the desk wrote one; otherwise the Assamese.
  const textLang: Lang = !as && data?.bodyEn ? "en" : "as";
  const source = textLang === "en" ? data?.bodyEn : data?.body;
  const parsed = source ? parseRashifal(source) : null;
  const signs = parsed?.found ? parsed.signs : (data?.signs ?? []);
  // A sign missing from the English falls back to its Assamese text.
  const asSigns = textLang === "en" && data?.body ? parseRashifal(data.body).signs : null;

  const shareUrl = `${SITE}/rashifal?day=${shown}${as ? "&lang=as" : ""}`;
  const shareTitle = as
    ? `ৰাশিফল, ${longDate(dayAsDate(shown), "as")} | সত্যমেৱ জয়তে ২৪`
    : `Rashifal, ${longDate(dayAsDate(shown), "en")} | SATYAMEV JAYATE 24`;
  const shareLabels = {
    share: t(ui.share, lang),
    copy: t(ui.copyLink, lang),
    copied: t(ui.copied, lang),
    more: t(ui.moreShare, lang),
  };
  const share = <ShareBar url={shareUrl} title={shareTitle} labels={shareLabels} />;
  const dayLink = (d: string) => href(d === today ? "/rashifal" : `/rashifal?day=${d}`, lang);

  return (
    <SiteShell lang={lang} path={shown === today ? "/rashifal" : `/rashifal?day=${shown}`} active="rashifal">
      <div className="sj-wrap">
        <h1 className="sj-page-title">{as ? "আজিৰ ৰাশিফল" : "Daily Rashifal"}</h1>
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

        {!data ? (
          <p className="sj-empty">
            {as ? "এই দিনৰ ৰাশিফল এতিয়াও প্ৰকাশ হোৱা নাই।" : "The Rashifal for this day has not been published yet."}
          </p>
        ) : (
          <>
            <div className="sj-rashi-share">{share}</div>
            {!!parsed?.header.length && (
              <div className="sj-rashi-intro" lang={textLang}>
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
            {parsed && !parsed.found && !data.signs.some(Boolean) ? (
              <p className="sj-rashi-text sj-rashi-plain" lang={textLang}>
                {source}
              </p>
            ) : (
              <ol className="sj-rashi-grid">
                {SIGNS.map((s, i) => (
                  <SignCard
                    key={s.slug}
                    index={i}
                    text={signs[i] || asSigns?.[i] || ""}
                    assamese={asSigns?.[i]}
                    lang={lang}
                    textLang={signs[i] || !asSigns ? textLang : "as"}
                  />
                ))}
              </ol>
            )}
            <p className="sj-rashi-note" lang={parsed?.footer.length ? textLang : lang}>
              {parsed?.footer.length
                ? parsed.footer.map((l, i) => (
                    <span key={i}>
                      <Line text={l} />{" "}
                    </span>
                  ))
                : as
                  ? "ৰাশিফল কেৱল মনোৰঞ্জনৰ বাবে। সিদ্ধান্ত লোৱাৰ আগতে নিজৰ বিবেচনা ব্যৱহাৰ কৰক।"
                  : "Rashifal is for entertainment only. Use your own judgement before making decisions."}
            </p>
            <div className="sj-rashi-share sj-rashi-share-end">{share}</div>
          </>
        )}
      </div>
    </SiteShell>
  );
}
