import Link from "next/link";
import { redirect } from "next/navigation";
import { Pending } from "@/components/Pending";
import { TopBar } from "@/components/TopBar";
import { ago, fetchLeads, withoutSeen, type Lead } from "@/lib/leads";
import { categoryOf, districtOf, districts } from "@/lib/sj24/catalog";
import { getSession } from "@/lib/session";
import { LIST_COLUMNS, STAGE_LABELS, isEditor, isStaff, istLabel, type StoryRow } from "@/lib/stories";

export const dynamic = "force-dynamic";

type Row = Pick<
  StoryRow,
  "id" | "slug" | "stage" | "category" | "district" | "headline_en" | "headline_as" | "editor_note" | "author_id" | "published_at" | "status_changed_at" | "author"
>;

const DAY_MS = 24 * 60 * 60 * 1000;

function greeting(now: Date) {
  const hour = Number(now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", hour12: false }));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function storyLink(lead: Lead, district: string | null) {
  const p = new URLSearchParams({ src: lead.url, srcname: lead.source });
  if (district) p.set("district", district);
  return `/newsroom/stories/new?${p}`;
}

function LeadList({ leads, district, empty }: { leads: Lead[] | null; district: string | null; empty: string }) {
  if (leads === null)
    return (
      <div className="desk-empty">
        <p>Couldn&apos;t reach Google News just now. Refresh in a few minutes.</p>
      </div>
    );
  if (leads.length === 0)
    return (
      <div className="desk-empty">
        <p>{empty}</p>
      </div>
    );
  return (
    <ul>
      {leads.map((lead) => (
        <li key={lead.url} className="desk-row lead-row">
          <a href={lead.url} target="_blank" rel="noopener noreferrer">
            <span className="desk-title">{lead.title}</span>
            <span className="desk-meta">
              <span>{lead.source}</span>
              {lead.publishedAt && <time dateTime={lead.publishedAt}>{ago(lead.publishedAt)}</time>}
            </span>
          </a>
          <Link href={storyLink(lead, district)} className="btn btn-outline btn-sm lead-start">
            Start story
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function MorningDesk({ searchParams }: { searchParams: Promise<{ district?: string }> }) {
  const { supabase, profile } = await getSession();
  if (!profile.approved) return <Pending profile={profile} />;
  if (!isStaff(profile.role)) redirect("/newsroom");

  const editor = isEditor(profile.role);
  const now = new Date();
  const since = new Date(now.getTime() - DAY_MS).toISOString();
  const params = await searchParams;

  const [detailsRes, mineRes, publishedRes, reviewRes, pendingRes] = await Promise.all([
    supabase.from("newsroom_details").select("district").eq("user_id", profile.id).maybeSingle<{ district: string }>(),
    supabase
      .from("stories")
      .select(LIST_COLUMNS)
      .eq("author_id", profile.id)
      .in("status", ["draft", "review"])
      .order("status_changed_at", { ascending: false })
      .limit(50)
      .returns<Row[]>(),
    supabase
      .from("stories")
      .select(LIST_COLUMNS)
      .eq("status", "published")
      .gte("published_at", since)
      .lte("published_at", now.toISOString())
      .order("published_at", { ascending: false })
      .limit(30)
      .returns<Row[]>(),
    editor
      ? supabase.from("stories").select("id", { count: "exact", head: true }).eq("status", "review")
      : Promise.resolve({ count: 0 }),
    profile.role === "admin"
      ? supabase.from("profiles").select("id", { count: "exact", head: true }).eq("newsroom_request", true)
      : Promise.resolve({ count: 0 }),
  ]);

  const ownDistrict = districtOf(detailsRes.data?.district ?? undefined);
  const district = districtOf(params.district) ?? ownDistrict;

  const [districtLeads, assamLeads] = await Promise.all([
    district ? fetchLeads(`"${district.name.en}" Assam`) : Promise.resolve([] as Lead[]),
    fetchLeads("Assam"),
  ]);
  const assamOnly = assamLeads && districtLeads ? withoutSeen(assamLeads, districtLeads) : assamLeads;

  const mine = mineRes.data ?? [];
  const sentBack = mine.filter((r) => r.stage === "sent_back");
  const inReview = mine.filter((r) => r.stage === "review");
  const drafts = mine.filter((r) => r.stage === "draft");
  const published = publishedRes.data ?? [];
  const reviewCount = reviewRes.count ?? 0;
  const firstName = profile.full_name.split(" ")[0] || profile.full_name;
  const today = now.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <a href="#morning" className="skip-link">
        Skip to the morning desk
      </a>
      <TopBar profile={profile} current="morning" pendingCount={pendingRes.count ?? 0} />
      <main className="feed desk" id="morning">
        <div className="feed-head">
          <h1>Morning desk</h1>
          <Link href="/newsroom/stories/new" className="btn btn-cta">
            New story
          </Link>
        </div>
        <p className="desk-lead">
          {greeting(now)}, {firstName}. {today}.
        </p>

        <section className="card desk-list" aria-labelledby="mw-title">
          <h2 className="morning-title" id="mw-title">
            Your desk
          </h2>
          {mineRes.error ? (
            <p className="error morning-pad" role="alert">
              Couldn&apos;t load your stories: {mineRes.error.message}.
            </p>
          ) : (
            <ul>
              {editor && (
                <li className="desk-row">
                  <Link href="/newsroom/stories?view=review">
                    <span className="desk-title">
                      {reviewCount === 0
                        ? "Nothing is waiting for review"
                        : `${reviewCount} ${reviewCount === 1 ? "story waits" : "stories wait"} for review`}
                    </span>
                  </Link>
                </li>
              )}
              {sentBack.map((r) => (
                <li key={r.id} className="desk-row">
                  <Link href={`/newsroom/stories/${r.id}`}>
                    <span className="desk-title">{r.headline_en || r.headline_as || "Untitled story"}</span>
                    <span className="desk-meta">
                      <span className="stage stage-sent_back">{STAGE_LABELS.sent_back}</span>
                      <span>Changed {istLabel(r.status_changed_at)}</span>
                    </span>
                    {r.editor_note && <span className="desk-note">Editor: {r.editor_note}</span>}
                  </Link>
                </li>
              ))}
              <li className="desk-row">
                <Link href="/newsroom/stories?view=working">
                  <span className="desk-title">
                    {drafts.length === 0 ? "No drafts" : `${drafts.length} ${drafts.length === 1 ? "draft" : "drafts"} to finish`}
                  </span>
                  {inReview.length > 0 && (
                    <span className="desk-meta">
                      <span>
                        {inReview.length} of yours {inReview.length === 1 ? "is" : "are"} with an editor
                      </span>
                    </span>
                  )}
                </Link>
              </li>
            </ul>
          )}
        </section>

        <section className="card desk-list" aria-labelledby="ml-title">
          <div className="morning-head">
            <h2 className="morning-title" id="ml-title">
              {district ? `Leads from ${district.name.en}` : "Leads from your district"}
            </h2>
            <form action="/newsroom/morning" className="morning-pick">
              <label htmlFor="morning-district" className="visually-hidden">
                District
              </label>
              <select id="morning-district" name="district" className="input" defaultValue={district?.slug ?? ""}>
                <option value="" disabled>
                  Choose a district
                </option>
                {districts.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name.en}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-outline btn-sm">
                Show
              </button>
            </form>
          </div>
          {district ? (
            <LeadList
              leads={districtLeads}
              district={district.slug}
              empty={`No news from ${district.name.en} in the last 24 hours. Try a nearby district.`}
            />
          ) : (
            <div className="desk-empty">
              <p>Choose a district above to see its news from the last 24 hours.</p>
            </div>
          )}
        </section>

        <section className="card desk-list" aria-labelledby="ma-title">
          <h2 className="morning-title" id="ma-title">
            Across Assam
          </h2>
          <LeadList leads={assamOnly} district={null} empty="No Assam news in the last 24 hours yet." />
        </section>

        <section className="card desk-list" aria-labelledby="mp-title">
          <h2 className="morning-title" id="mp-title">
            On SJ24 since yesterday
          </h2>
          {published.length === 0 ? (
            <div className="desk-empty">
              <p>Nothing published in the last 24 hours.</p>
            </div>
          ) : (
            <ul>
              {published.map((r) => (
                <li key={r.id} className="desk-row">
                  <a href={`/news/${r.slug}`} target="_blank" rel="noopener">
                    <span className="desk-title">{r.headline_en || r.headline_as}</span>
                    <span className="desk-meta">
                      <span>{categoryOf(r.category)?.name.en ?? r.category}</span>
                      {r.district && <span>{districtOf(r.district)?.name.en ?? r.district}</span>}
                      <span>{r.author?.full_name ?? "SJ24 Desk"}</span>
                      {r.published_at && <span>{istLabel(r.published_at)}</span>}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="desk-status">Leads come from Google News and refresh every 30 minutes. Check each one before you report it.</p>
      </main>
    </>
  );
}
