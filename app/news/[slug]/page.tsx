import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/sj24/views";
import { getLang, t } from "@/lib/sj24/i18n";
import { getStories, getStory, youtubeThumb } from "@/lib/sj24/content";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const story = await getStory((await params).slug);
  if (!story) return {};
  const lang = getLang((await searchParams).lang);
  const title = t(story.headline, lang);
  const description = t(story.subheadline, lang);
  return {
    title,
    description,
    alternates: { canonical: `/news/${story.slug}`, languages: { en: `/news/${story.slug}`, as: `/news/${story.slug}?lang=as` } },
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: story.publishedAt,
      siteName: "SATYAMEV JAYATE 24",
      ...(story.youtube
        ? { images: [youtubeThumb(story.youtube.id)] }
        : story.photo
          ? { images: [{ url: story.photo.src, alt: t(story.photo.alt, lang) }] }
          : {}),
    },
  };
}

export default async function Article({ params, searchParams }: Props) {
  const story = await getStory((await params).slug);
  if (!story) notFound();
  return <ArticleView story={story} stories={await getStories()} lang={getLang((await searchParams).lang)} />;
}
