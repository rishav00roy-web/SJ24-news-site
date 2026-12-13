import type { MetadataRoute } from "next";
import { getStories } from "@/lib/sj24/content";
import { INFO_PAGES, SITE } from "@/lib/sj24/agents";
import { categories, districts } from "@/lib/sj24/catalog";

export const revalidate = 300;

/** Every public page, with its Assamese version. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const stories = await getStories();
  const entry = (path: string, lastModified?: string, priority = 0.5): MetadataRoute.Sitemap[number] => ({
    url: `${SITE}${path}`,
    ...(lastModified ? { lastModified } : {}),
    priority,
    alternates: { languages: { en: `${SITE}${path}`, as: `${SITE}${path}?lang=as` } },
  });
  return [
    entry("/", stories[0]?.publishedAt, 1),
    ...stories.map((s) => entry(`/news/${s.slug}`, s.updatedAt ?? s.publishedAt, 0.8)),
    ...categories.map((c) => entry(`/category/${c.slug}`, undefined, 0.6)),
    entry("/rashifal", undefined, 0.7),
    entry("/today", undefined, 0.7),
    entry("/districts", undefined, 0.5),
    ...districts.map((d) => entry(`/district/${d.slug}`, undefined, 0.4)),
    ...INFO_PAGES.map(([slug]) => entry(`/p/${slug}`, undefined, 0.3)),
  ];
}
