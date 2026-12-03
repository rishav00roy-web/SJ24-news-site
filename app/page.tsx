import { HomeView } from "@/components/sj24/views";
import { getStories } from "@/lib/sj24/content";
import { siteJsonLd } from "@/lib/sj24/agents";
import { getLang } from "@/lib/sj24/i18n";

type Props = { searchParams: Promise<{ lang?: string }> };

export default async function Home({ searchParams }: Props) {
  const { lang } = await searchParams;
  const stories = await getStories();
  return (
    <>
      <script
        type="application/ld+json"
        // Who SJ24 is, the site and its search, and the latest stories.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd(stories)).replace(/</g, "\\u003c") }}
      />
      <HomeView lang={getLang(lang)} stories={stories} />
    </>
  );
}
