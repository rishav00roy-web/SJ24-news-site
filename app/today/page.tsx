import type { Metadata } from "next";
import { SpecialView } from "@/components/sj24/special-view";
import { getLang } from "@/lib/sj24/i18n";
import { isDay, todayIst } from "@/lib/sj24/rashifal";
import { getSpecial, specialFor } from "@/lib/sj24/special";

type Props = { searchParams: Promise<{ lang?: string; day?: string }> };

const pickDay = (d?: string) => (isDay(d) && d <= todayIst() ? d : todayIst());

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const lang = getLang(params.lang);
  const day = pickDay(params.day);
  const data = await getSpecial(day);
  const piece = data ? specialFor(data, lang) : null;
  const title = piece?.title || (lang === "as" ? "আজিৰ বিশেষ" : "Today's Special");
  const description = piece?.paras[0]?.slice(0, 160) || "SATYAMEV JAYATE 24";
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/today?day=${day}`,
      type: "article",
      siteName: "SATYAMEV JAYATE 24",
      images: [{ url: "/brand/sj24-share-v2.jpg", width: 1200, height: 630, alt: "SATYAMEV JAYATE 24" }],
    },
    twitter: { card: "summary_large_image", title, images: ["/brand/sj24-share-v2.jpg"] },
  };
}

export default async function TodayPage({ searchParams }: Props) {
  const params = await searchParams;
  const lang = getLang(params.lang);
  const day = pickDay(params.day);
  return <SpecialView lang={lang} day={day} data={await getSpecial(day)} />;
}
