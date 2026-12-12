import type { Metadata } from "next";
import { RashifalView } from "@/components/sj24/rashifal-view";
import { getLang } from "@/lib/sj24/i18n";
import { dayAsDate, getRashifal, isDay, todayIst } from "@/lib/sj24/rashifal";
import { longDate } from "@/lib/sj24/format";

type Props = { searchParams: Promise<{ lang?: string; day?: string }> };

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const params = await searchParams;
  const as = getLang(params.lang) === "as";
  const day = isDay(params.day) ? params.day : todayIst();
  const ogTitle = `ৰাশিফল, ${longDate(dayAsDate(day), "as")}`;
  return {
    openGraph: {
      title: ogTitle,
      description:
        "বাৰটা ৰাশিৰ দৈনিক ৰাশিফল, অসমীয়া পঞ্জিকা অনুসৰি। সত্যমেৱ জয়তে ২৪",
      url: `/rashifal?day=${day}`,
      type: "article",
      siteName: "SATYAMEV JAYATE 24",
      images: [{ url: "/brand/sj24-share.jpg", width: 1200, height: 630, alt: "SATYAMEV JAYATE 24" }],
    },
    twitter: { card: "summary_large_image", title: ogTitle, images: ["/brand/sj24-share.jpg"] },
    title: as ? "আজিৰ ৰাশিফল" : "Daily Rashifal (horoscope) in Assamese",
    description: as
      ? "বাৰটা ৰাশিৰ দৈনিক ৰাশিফল, অসমীয়াত।"
      : "Today's horoscope for all twelve signs, in Assamese, from SATYAMEV JAYATE 24.",
  };
}

export default async function RashifalPage({ searchParams }: Props) {
  const params = await searchParams;
  const lang = getLang(params.lang);
  const today = todayIst();
  const day = isDay(params.day) && params.day <= today ? params.day : undefined;
  const data = await getRashifal(day);
  return <RashifalView lang={lang} day={day ?? today} data={data} />;
}
