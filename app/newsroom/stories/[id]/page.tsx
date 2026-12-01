import { notFound, redirect } from "next/navigation";
import { Pending } from "@/components/Pending";
import { StoryEditor } from "@/components/StoryEditor";
import { TopBar } from "@/components/TopBar";
import { getSession } from "@/lib/session";
import { STORY_COLUMNS, isStaff, type StoryRow } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function EditStoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, profile } = await getSession();
  if (!profile.approved) return <Pending profile={profile} />;
  if (!isStaff(profile.role)) redirect("/newsroom");

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: story } = await supabase.from("stories").select(STORY_COLUMNS).eq("id", id).maybeSingle<StoryRow>();
  // Reporters can read everyone's live stories, but only work on their own.
  if (!story || (profile.role === "reporter" && story.author_id !== profile.id)) notFound();

  return (
    <>
      <TopBar profile={profile} current="stories" />
      <StoryEditor key={`${story.status}-${story.status_changed_at}`} story={story} role={profile.role} userId={profile.id} userName={profile.full_name} />
    </>
  );
}
