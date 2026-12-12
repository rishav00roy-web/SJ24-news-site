import type { Metadata } from "next";
import { RashifalView } from "@/components/sj24/rashifal-view";
import { getLang } from "@/lib/sj24/i18n";
import { getRashifal, isDay, todayIst } from "@/lib/sj24/rashifal";

type Props = { searchParams: Promise<{ lang?: string; day?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const as = getLang((await searchParams).lang) === "as";
  return {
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
