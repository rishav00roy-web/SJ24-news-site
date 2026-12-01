import Link from "next/link";
import { JoinNewsroom } from "./JoinNewsroom";
import { TopBar } from "./TopBar";
import type { Profile } from "@/lib/types";

export function Pending({ profile }: { profile: Profile }) {
  return (
    <>
      <TopBar profile={profile} />
      <main className="feed">
        <div className="card empty">
          {profile.role === "reader" && !profile.newsroom_request ? (
            <>
              <h1 className="empty-title">This is a reader account</h1>
              <p>
                You can read every story on <Link href="/">SJ24</Link>. The newsroom is where SJ24&apos;s reporters and
                editors write the news. If you report for SJ24, ask to join and an admin will let you in.
              </p>
              <JoinNewsroom />
            </>
          ) : (
            <>
              <h1 className="empty-title">Waiting for approval</h1>
              <p>
                Thanks for joining, {profile.full_name}. An SJ24 admin will look at your request and give you a role,
                usually Reporter. Check back soon.
              </p>
            </>
          )}
        </div>
      </main>
    </>
  );
}
