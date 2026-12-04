import Link from "next/link";
import { JoinNewsroom } from "./JoinNewsroom";
import { TopBar } from "./TopBar";
import type { Application } from "@/lib/applications";
import type { Profile } from "@/lib/types";

function day(iso: string | null | undefined) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** Before 0015 there's no application column; work it out from the older flags. */
function stageOf(profile: Profile): Application {
  if (profile.application) return profile.application;
  if (profile.approved) return "approved";
  return profile.newsroom_request ? "applied" : "none";
}

/** The newsroom for anyone not (or no longer) in it: one screen per application stage. */
export function Pending({ profile }: { profile: Profile }) {
  const stage = stageOf(profile);
  const when = day(profile.application_changed_at);

  return (
    <>
      <TopBar profile={profile} />
      <main className="feed">
        <div className="card empty">
          {stage === "applied" ? (
            <>
              <h1 className="empty-title">Waiting for approval</h1>
              <p>
                Thanks for applying, {profile.full_name}. An SJ24 admin will look at your request and give you a role,
                usually Reporter. Check back soon.
              </p>
            </>
          ) : stage === "needs_details" ? (
            <>
              <h1 className="empty-title">Finish your application</h1>
              <p>
                We have your request to join the newsroom, but not your contact details yet. Add them below and an admin
                will look at your application.
              </p>
              <JoinNewsroom label="Send my application" />
            </>
          ) : stage === "declined" ? (
            <>
              <h1 className="empty-title">Your application wasn&apos;t accepted</h1>
              <p>
                An SJ24 admin looked at your request{when ? ` on ${when}` : ""} and didn&apos;t add you to the newsroom.
                The phone and address you gave have been deleted. You can still read every story on{" "}
                <Link href="/">SJ24</Link>.
              </p>
              <p>If something has changed, for example you&apos;ve started reporting for SJ24, you can apply again.</p>
              <JoinNewsroom label="Apply again" />
            </>
          ) : stage === "removed" ? (
            <>
              <h1 className="empty-title">Your newsroom access has ended</h1>
              <p>
                An admin removed your newsroom access{when ? ` on ${when}` : ""}, and the phone and address you gave have
                been deleted. Your account is a reader account now: you can read every story on <Link href="/">SJ24</Link>.
                If this is a mistake, apply again or contact an SJ24 editor.
              </p>
              <JoinNewsroom label="Apply again" />
            </>
          ) : (
            <>
              <h1 className="empty-title">This is a reader account</h1>
              <p>
                You can read every story on <Link href="/">SJ24</Link>. The newsroom is where SJ24&apos;s reporters and
                editors write the news. If you report for SJ24, ask to join and an admin will let you in.
              </p>
              <JoinNewsroom />
            </>
          )}
        </div>
      </main>
    </>
  );
}
