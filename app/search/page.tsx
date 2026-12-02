import { ListView } from "@/components/sj24/views";
import { getLang, t, ui } from "@/lib/sj24/i18n";
import { getStories } from "@/lib/sj24/content";

type Props = { searchParams: Promise<{ lang?: string; q?: string }> };

export default async function Search({ searchParams }: Props) {
  const sp = await searchParams;
  const lang = getLang(sp.lang);
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 100);
  const items = q
    ? (await getStories()).filter((s) =>
        [s.headline.en, s.headline.as, s.subheadline.en, s.subheadline.as, ...s.body.flatMap((p) => [p.en, p.as])].some(
          (x) => x.toLowerCase().includes(q),
        ),
      )
    : [];
  return <ListView lang={lang} title={q ? `${t(ui.results, lang)}: “${(sp.q ?? "").trim()}”` : t(ui.search, lang)} path="/search" items={items} />;
}
