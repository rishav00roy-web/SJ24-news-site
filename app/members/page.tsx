import { redirect } from "next/navigation";
import { MemberRow } from "@/components/MemberRow";
import { TopBar } from "@/components/TopBar";
import { getSession } from "@/lib/session";
import { isWaiting } from "@/lib/applications";
import type { Member, MemberDetails } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  const { supabase, profile } = await getSession();
  if (profile.role !== "admin") redirect("/newsroom");

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Member[]>();

  const members = data ?? [];
  // One definition of "waiting" (lib/applications.ts), shared with the badge.
  const waiting = (m: Member) => !m.approved && (m.application ? isWaiting(m.application) : m.newsroom_request);
  const waitingIds = members.filter(waiting).map((m) => m.id);
  // Their details (phone, address, role wanted). Only admins can read these.
  const { data: detailRows } = waitingIds.length
    ? await supabase
        .from("newsroom_details")
        .select("user_id, phone, address_line, city, district, pincode, requested_role, beat")
        .in("user_id", waitingIds)
        .returns<MemberDetails[]>()
    : { data: [] as MemberDetails[] };
  const detailsOf = new Map<string, MemberDetails>((detailRows ?? []).map((d: MemberDetails) => [d.user_id, d]));
  // Asked to join the newsroom. Everyone else not approved is a reader.
  const pending = members.filter(waiting);
  const active = members.filter((m) => m.approved);
  const readers = members.length - pending.length - active.length;

  return (
    <>
      <TopBar profile={profile} current="members" pendingCount={pending.length} />
      <main className="feed">
        <div className="feed-head">
          <h1>Members</h1>
          <p>
            {active.length} active · {readers} {readers === 1 ? "reader" : "readers"}
          </p>
        </div>

        {error && (
          <p className="error" role="alert">
            Couldn&apos;t load members: {error.message}
          </p>
        )}

        <section className="card member-list" aria-labelledby="pending-h">
          <h2 id="pending-h" className="section-title">
            Waiting for approval
          </h2>
          {pending.length === 0 ? (
            <p className="muted-line">
              Nobody is waiting. People who sign up on the newsroom sign-in page show up here; readers who sign up on
              stories don&apos;t.
            </p>
          ) : (
            <ul>
              {pending.map((m) => (
                <MemberRow key={m.id} member={m} isSelf={m.id === profile.id} details={detailsOf.get(m.id) ?? null} />
              ))}
            </ul>
          )}
        </section>

        <section className="card member-list" aria-labelledby="active-h">
          <h2 id="active-h" className="section-title">
            Active members
          </h2>
          <ul>
            {active.map((m) => (
              <MemberRow key={m.id} member={m} isSelf={m.id === profile.id} />
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
