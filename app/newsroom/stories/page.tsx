import Link from "next/link";
import { redirect } from "next/navigation";
import { Pending } from "@/components/Pending";
import { TopBar } from "@/components/TopBar";
import { categoryOf, districtOf } from "@/lib/sj24/catalog";
import { waitingCount } from "@/lib/applications";
import { getSession } from "@/lib/session";
import { LIST_COLUMNS, unchecked, STAGE_LABELS, isEditor, isStaff, istLabel, type Stage, type StoryRow } from "@/lib/stories";

export const dynamic = "force-dynamic";

type Row = Pick<
  StoryRow,
  | "id"
  | "slug"
  | "status"
  | "stage"
  | "kind"
  | "category"
  | "district"
  | "headline_en"
  | "headline_as"
  | "lead"
  | "lead_next"
  | "en_origin"
  | "as_origin"
  | "editor_note"
  | "author_id"
  | "published_at"
  | "status_changed_at"
  | "author"
>;

type View = { key: string; label: string; stages: Stage[]; mine?: boolean; empty: string };

const EDITOR_VIEWS: View[] = [
  { key: "review", label: "Needs review", stages: ["review"], empty: "Nothing is waiting for review." },
  { key: "drafts", label: "Drafts", stages: ["draft", "sent_back"], empty: "No drafts." },
  { key: "scheduled", label: "Scheduled", stages: ["scheduled"], empty: "Nothing is scheduled." },
  { key: "live", label: "Live", stages: ["live"], empty: "No live stories." },
  { key: "archived", label: "Archived", stages: ["archived"], empty: "Nothing is archived." },
  {
    key: "mine",
    label: "Mine",
    stages: ["draft", "sent_back", "review", "scheduled", "live", "archived"],
    mine: true,
    empty: "You haven't written any stories yet.",
  },
];

const REPORTER_VIEWS: View[] = [
  { key: "working", label: "Working on", stages: ["draft", "sent_back"], mine: true, empty: "No drafts. Start a new story." },
  { key: "review", label: "Sent for review", stages: ["review"], mine: true, empty: "Nothing is waiting for an editor." },
  { key: "live", label: "Published", stages: ["scheduled", "live"], mine: true, empty: "None of your stories is live yet." },
  { key: "archived", label: "Archived", stages: ["archived"], mine: true, empty: "Nothing is archived." },
];

export default async function StoriesDashboard({ searchParams }: { searchParams: Promise<{ view?: string; q?: string; sort?: string; page?: string }> }) {
  const { supabase, profile } = await getSession();
  if (!profile.approved) return <Pending profile={profile} />;
  if (!isStaff(profile.role)) redirect("/newsroom");

  const editor = isEditor(profile.role);
  const views = editor ? EDITOR_VIEWS : REPORTER_VIEWS;
  const params = await searchParams;
  const q = (params.q ?? "").trim();

  let query = supabase.from("stories").select(LIST_COLUMNS).order("status_changed_at", { ascending: false }).limit(500);
  // Reporters also see everyone's live stories (row security lets readers read them); the dashboard shows their own.
  if (!editor) query = query.eq("author_id", profile.id);
  type ViewStat = { story_id: string; total: number; today: number; week: number };
  const [{ data, error }, pendingRes, statsRes] = await Promise.all([
    query.returns<Row[]>(),
    profile.role === "admin"
      ? waitingCount(supabase).then((count) => ({ count }))
      : Promise.resolve({ count: 0 }),
    // Read counts: editors and admins only (the database returns nothing to anyone else).
    editor
      ? supabase.rpc("story_view_stats").then((r) => ({ data: (r.data ?? []) as ViewStat[] }))
      : Promise.resolve({ data: [] as ViewStat[] }),
  ]);
  const rows = data ?? [];
  const stats = new Map(statsRes.data.map((v) => [v.story_id, { ...v, total: Number(v.total), today: Number(v.today), week: Number(v.week) }]));
  const byViews = editor && params.sort === "views";

  const inView = (v: View) => rows.filter((r) => v.stages.includes(r.stage) && (!v.mine || r.author_id === profile.id));
  const counts = Object.fromEntries(views.map((v) => [v.key, inView(v).length]));
  // Editors open on the review queue when something waits there, else on drafts.
  const fallback = editor ? (counts.review ? "review" : "drafts") : counts.working || !counts.review ? "working" : "review";
  const view = views.find((v) => v.key === params.view) ?? views.find((v) => v.key === fallback)!;

  const needle = q.toLowerCase();
  const found = q
    ? rows.filter((r) => `${r.headline_en} ${r.headline_as} ${r.slug}`.toLowerCase().includes(needle))
    : inView(view);
  const list = byViews ? [...found].sort((a, b) => (stats.get(b.id)?.total ?? 0) - (stats.get(a.id)?.total ?? 0)) : found;
  const showViews = (r: Row) => editor && (r.stage === "live" || r.stage === "archived" || stats.has(r.id));
  const pageSize = 25;
  const pages = Math.ceil(list.length / pageSize);
  const page = Math.max(1, Math.min(pages, Math.trunc(Number(params.page)) || 1));
  const start = (page - 1) * pageSize;
  const sortHref = (sort?: string, targetPage = 1) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    else p.set("view", view.key);
    if (targetPage > 1) p.set("page", String(targetPage));
    if (sort) p.set("sort", sort);
    return `/newsroom/stories?${p}`;
  };
  // The homepage shows a waiting lead once its story is live, else the chosen lead.
  const lead = rows.find((r) => r.lead_next && r.stage === "live") ?? rows.find((r) => r.lead);
  const nextLead = rows.find((r) => r.lead_next && r.stage === "scheduled");

  return (
    <>
      <a href="#stories" className="skip-link">
        Skip to stories
      </a>
      <TopBar profile={profile} current="stories" pendingCount={pendingRes.count ?? 0} />
      <main className="feed desk" id="stories">
        <div className="feed-head">
          <h1>Stories</h1>
          <Link href="/newsroom/stories/new" className="btn btn-cta">
            New story
          </Link>
        </div>

        {editor && (
          <p className="desk-lead">
            {lead ? (
              <>
                Homepage lead: <Link href={`/newsroom/stories/${lead.id}`}>{lead.headline_en || lead.headline_as}</Link>
              </>
            ) : (
              "No story is set as the homepage lead. Open a live story and choose “Main spot” under Publishing."
            )}
            {nextLead && (
              <>
                {" "}
                · Next: <Link href={`/newsroom/stories/${nextLead.id}`}>{nextLead.headline_en || nextLead.headline_as}</Link>, when it
                goes live
              </>
            )}
          </p>
        )}

        {error && (
          <p className="error" role="alert">
            Couldn&apos;t load stories: {error.message}. Refresh the page to try again.
          </p>
        )}

        <form className="desk-search" action="/newsroom/stories" role="search">
          <label htmlFor="desk-q" className="visually-hidden">
            Search stories
          </label>
          <input id="desk-q" name="q" type="search" className="input" placeholder="Search headlines" defaultValue={q} />
          {q && (
            <Link href="/newsroom/stories" className="btn btn-ghost btn-sm">
              Clear
            </Link>
          )}
        </form>

        {!q && (
          <nav className="desk-tabs" aria-label="Story stages">
            {views.map((v) => (
              <a
                key={v.key}
                href={`/newsroom/stories?view=${v.key}${byViews ? "&sort=views" : ""}`}
                aria-current={v.key === view.key ? "page" : undefined}
              >
                {v.label}
                <span className="desk-count">{counts[v.key]}</span>
              </a>
            ))}
          </nav>
        )}

        {editor && (
          <p className="desk-sort">
            Sort:{" "}
            <a href={sortHref()} aria-current={!byViews ? "page" : undefined}>
              Latest
            </a>{" "}
            ·{" "}
            <a href={sortHref("views")} aria-current={byViews ? "page" : undefined}>
              Most read
            </a>
          </p>
        )}

        <section className="card desk-list" aria-label={q ? `Stories matching ${q}` : view.label}>
          {list.length === 0 ? (
            <div className="desk-empty">
              <p>{q ? `No story matches “${q}”.` : view.empty}</p>
              {!q && (view.key === "working" || view.key === "drafts" || view.key === "mine") && (
                <Link href="/newsroom/stories/new" className="btn btn-primary">
                  Write a story
                </Link>
              )}
            </div>
          ) : (
            <ul>
              {list.slice(start, start + pageSize).map((r) => (
                <li key={r.id} className="desk-row">
                  <Link href={`/newsroom/stories/${r.id}`}>
                    <span className="desk-title">{r.headline_en || r.headline_as || "Untitled story"}</span>
                    <span className="desk-meta">
                      <span className={`stage stage-${r.stage}`}>{STAGE_LABELS[r.stage]}</span>
                      {(r.lead || (r.lead_next && r.stage === "live")) && <span className="pin-tag">Lead</span>}
                      {r.lead_next && r.stage === "scheduled" && <span className="pin-tag">Lead when live</span>}
                      {unchecked(r) && <span className="pin-tag pin-tag-warn">Translation not checked</span>}
                      {r.kind !== "story" && <span>{r.kind === "video" ? "Video" : "Photo"}</span>}
                      <span>{categoryOf(r.category)?.name.en ?? r.category}</span>
                      {r.district && <span>{districtOf(r.district)?.name.en ?? r.district}</span>}
                      {editor && <span>{r.author?.full_name ?? "SJ24 Desk"}</span>}
                      {showViews(r) && <ViewCount stat={stats.get(r.id)} />}
                      <span>
                        {r.stage === "scheduled" && r.published_at
                          ? `Goes live ${istLabel(r.published_at)}`
                          : r.stage === "live" && r.published_at
                            ? `Live since ${istLabel(r.published_at)}`
                            : `Changed ${istLabel(r.status_changed_at)}`}
                      </span>
                    </span>
                    {r.stage === "sent_back" && r.editor_note && <span className="desk-note">Editor: {r.editor_note}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        {pages > 1 && (
          <nav className="desk-tabs" aria-label="Story pages">
            {page > 1 && <a href={sortHref(byViews ? "views" : undefined, page - 1)}>Previous</a>}
            <span>Page {page} of {pages}</span>
            {page < pages && <a href={sortHref(byViews ? "views" : undefined, page + 1)}>Next</a>}
          </nav>
        )}
      </main>
    </>
  );
}

function ViewCount({ stat }: { stat?: { total: number; today: number; week: number } }) {
  const n = (x: number) => x.toLocaleString("en-IN");
  const total = stat?.total ?? 0;
  return (
    <span className="desk-views" title={stat ? `${n(stat.today)} today · ${n(stat.week)} in the last 7 days` : "No reads yet"}>
      {n(total)} {total === 1 ? "read" : "reads"}
      {stat && stat.today > 0 && <> · {n(stat.today)} today</>}
    </span>
  );
}
