import { notFound } from "next/navigation";
import { InfoView } from "@/components/sj24/views";
import { infoPages } from "@/components/sj24/site";
import { getLang } from "@/lib/sj24/i18n";
import { titlesAs } from "@/lib/sj24/pages";
import type { Metadata } from "next";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = infoPages.find(([s]) => s === slug);
  if (!entry) return {};
  const as = getLang((await searchParams).lang) === "as";
  return { title: as ? (titlesAs[slug] ?? entry[1]) : entry[1] };
}

export default async function InfoPage({ params, searchParams }: Props) {
  const { slug } = await params;
  if (!infoPages.some(([s]) => s === slug)) notFound();
  return <InfoView lang={getLang((await searchParams).lang)} slug={slug} />;
}
