import { redirect } from "next/navigation";
import { Pending } from "@/components/Pending";
import { StoryEditor } from "@/components/StoryEditor";
import { TopBar } from "@/components/TopBar";
import { getSession } from "@/lib/session";
import { isStaff } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function NewStoryPage() {
  const { profile } = await getSession();
  if (!profile.approved) return <Pending profile={profile} />;
  if (!isStaff(profile.role)) redirect("/newsroom");
  return (
    <>
      <TopBar profile={profile} current="stories" />
      <StoryEditor story={null} role={profile.role} userId={profile.id} userName={profile.full_name} />
    </>
  );
}
