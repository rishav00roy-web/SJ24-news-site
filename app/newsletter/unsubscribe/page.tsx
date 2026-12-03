import type { Metadata } from "next";
import { BriefingPage } from "@/components/sj24/briefing-page";
import { getLang } from "@/lib/sj24/i18n";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ t?: string; r?: string; lang?: string }> };

export default async function Page({ searchParams }: Props) {
  const { t = "", r, lang } = await searchParams;
  const result = r === "done" || r === "unknown" || r === "unavailable" ? r : undefined;
  return <BriefingPage kind="unsubscribe" token={t} lang={getLang(lang)} result={result} />;
}
