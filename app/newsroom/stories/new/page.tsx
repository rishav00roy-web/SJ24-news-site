import { redirect } from "next/navigation";
import { Pending } from "@/components/Pending";
import { StoryEditor, type StoryPrefill } from "@/components/StoryEditor";
import { TopBar } from "@/components/TopBar";
import { districtOf } from "@/lib/sj24/catalog";
import { getSession } from "@/lib/session";
import { isStaff } from "@/lib/stories";

export const dynamic = "force-dynamic";

/** A lead picked on the morning desk arrives as ?src=<link>&srcname=<outlet>&district=<slug>. */
function prefillFrom(params: { src?: string; srcname?: string; district?: string }): StoryPrefill {
  const prefill: StoryPrefill = {};
  if (districtOf(params.district)) prefill.district = params.district;
  try {
    const url = new URL(params.src ?? "");
    if (url.protocol === "https:" || url.protocol === "http:") {
      const name = (params.srcname ?? "").replace(/[|\n\r]/g, " ").trim().slice(0, 80) || url.hostname;
      prefill.sources = `${name} | ${url.toString()}`;
    }
  } catch {
    // No link, or not a link: start empty.
  }
  return prefill;
}

export default async function NewStoryPage({
  searchParams,
}: {
  searchParams: Promise<{ src?: string; srcname?: string; district?: string }>;
}) {
  const { profile } = await getSession();
  if (!profile.approved) return <Pending profile={profile} />;
  if (!isStaff(profile.role)) redirect("/newsroom");
  return (
    <>
      <TopBar profile={profile} current="stories" />
      <StoryEditor
        story={null}
        role={profile.role}
        userId={profile.id}
        userName={profile.full_name}
        prefill={prefillFrom(await searchParams)}
      />
    </>
  );
}
