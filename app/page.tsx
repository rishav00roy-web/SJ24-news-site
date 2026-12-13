import { HomeView } from "@/components/sj24/views";
import { getStories } from "@/lib/sj24/content";
import { siteJsonLd } from "@/lib/sj24/agents";
import { getLang } from "@/lib/sj24/i18n";
import { getSpecial, specialFor } from "@/lib/sj24/special";
import { SIGNS, getRashifal, readingsFor, todayIst } from "@/lib/sj24/rashifal";

type Props = { searchParams: Promise<{ lang?: string }> };

export default async function Home({ searchParams }: Props) {
  const { lang } = await searchParams;
  const [stories, rashifal, special] = await Promise.all([getStories(), getRashifal(), getSpecial()]);
  const language = getLang(lang);
  // Only today's, once it has gone live.
  const today = rashifal && rashifal.day === todayIst() ? readingsFor(rashifal, language) : null;
  const signs = today?.map((r, i) => ({ ...r, slug: SIGNS[i].slug, symbol: SIGNS[i].symbol, name: SIGNS[i].name.as }));
  return (
    <>
      <script
        type="application/ld+json"
        // Who SJ24 is, the site and its search, and the latest stories.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd(stories)).replace(/</g, "\\u003c") }}
      />
      <HomeView lang={language} stories={stories} rashifal={signs} todaySpecial={special ? specialFor(special, language) : null} />
    </>
  );
}
