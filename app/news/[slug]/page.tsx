import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ArticleView } from "@/components/sj24/views";
import { getLang, t } from "@/lib/sj24/i18n";
import { getMovedStory, getStories, getStory, youtubeThumb } from "@/lib/sj24/content";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const story = await getStory((await params).slug);
  if (!story) return {};
  const lang = getLang((await searchParams).lang);
  const title = t(story.headline, lang);
  const description = t(story.subheadline, lang);
  const path = lang === "as" ? `/news/${story.slug}?lang=as` : `/news/${story.slug}`;
  // Link previews (WhatsApp, Facebook, X) use the story's own picture, else the SJ24 card.
  const image = story.youtube
    ? { url: youtubeThumb(story.youtube.id), alt: title }
    : story.photo
      ? { url: story.photo.src, alt: t(story.photo.alt, lang) }
      : { url: "/brand/sj24-share-v2.jpg", width: 1200, height: 630, alt: "SATYAMEV JAYATE 24" };
  return {
    title,
    description,
    alternates: { canonical: `/news/${story.slug}`, languages: { en: `/news/${story.slug}`, as: `/news/${story.slug}?lang=as` } },
    openGraph: {
      type: "article",
      title,
      description,
      url: path,
      publishedTime: story.publishedAt,
      ...(story.updatedAt ? { modifiedTime: story.updatedAt } : {}),
      siteName: "SATYAMEV JAYATE 24",
      locale: lang === "as" ? "as_IN" : "en_IN",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function Article({ params, searchParams }: Props) {
  const slug = (await params).slug;
  const lang = getLang((await searchParams).lang);
  const story = await getStory(slug);
  if (!story) {
    // An old address of a story that has moved: send readers (and search engines) to the new one.
    const moved = await getMovedStory(slug);
    if (moved) permanentRedirect(`/news/${moved.slug}${lang === "as" ? "?lang=as" : ""}`);
    notFound();
  }
  return <ArticleView story={story} stories={await getStories()} lang={lang} />;
}
