import Link from "next/link";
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
                You can read every story on <Link href="/">SJ24</Link>. The newsroom is for SJ24&apos;s team; to join it,
                ask an SJ24 admin.
              </p>
            </>
          ) : (
            <>
              <h1 className="empty-title">Waiting for approval</h1>
              <p>
                Thanks for joining, {profile.full_name}. An admin needs to approve your account before you can see
                posts. Check back soon.
              </p>
            </>
          )}
        </div>
      </main>
    </>
  );
}
