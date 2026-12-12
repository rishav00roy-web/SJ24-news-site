import Link from "next/link";
import { redirect } from "next/navigation";
import { Pending } from "@/components/Pending";
import { TopBar } from "@/components/TopBar";
import { saveRashifal } from "@/app/rashifal-actions";
import { getSession } from "@/lib/session";
import { SIGNS, isDay, shiftDay, todayIst } from "@/lib/sj24/rashifal";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  day: "That date isn't valid. Pick a date and try again.",
  empty: "Nothing to publish: write the Rashifal for at least one sign.",
  role: "Only editors and admins can publish the Rashifal.",
  save: "Couldn't save. Check your connection and press Publish again.",
};

export default async function RashifalDesk({
  searchParams,
}: {
  searchParams: Promise<{ day?: string; saved?: string; error?: string }>;
}) {
  const { supabase, profile } = await getSession();
  if (!profile.approved) return <Pending profile={profile} />;
  if (profile.role !== "admin" && profile.role !== "editor") redirect("/newsroom/stories");

  const params = await searchParams;
  const today = todayIst();
  const day = isDay(params.day) ? params.day : today;
  const { data } = await supabase.from("rashifal").select("signs, updated_at").eq("day", day).maybeSingle<{ signs: string[]; updated_at: string }>();
  const signs = data?.signs ?? [];
  const publicLink = day === today ? "/rashifal" : `/rashifal?day=${day}`;

  return (
    <>
      <a href="#rashifal" className="skip-link">
        Skip to Rashifal
      </a>
      <TopBar profile={profile} current="rashifal" />
      <main className="feed desk" id="rashifal">
        <div className="feed-head">
          <h1>Rashifal</h1>
          <Link href={publicLink} className="btn btn-ghost btn-sm" target="_blank">
            View on site
          </Link>
        </div>
        <p className="desk-lead">
          Write each sign&apos;s Rashifal in Assamese. Publishing goes live on sj24.in/rashifal within a minute. You can
          come back and change it any time.
        </p>

        <form method="get" className="rashi-pick">
          <label htmlFor="rashi-day">Day</label>
          <input id="rashi-day" name="day" type="date" className="input" defaultValue={day} />
          <button type="submit" className="btn btn-ghost btn-sm">
            Open
          </button>
          <Link href={`/newsroom/rashifal?day=${shiftDay(today, 1)}`} className="btn btn-ghost btn-sm">
            Tomorrow
          </Link>
        </form>

        {params.saved && (
          <p className="note" role="status">
            Published. <Link href={publicLink}>See it on the site</Link>.
          </p>
        )}
        {params.error && ERRORS[params.error] && (
          <p className="error" role="alert">
            {ERRORS[params.error]}
          </p>
        )}
        <p className="desk-status">
          {data ? `This day is published. Last saved ${new Date(data.updated_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.` : "Not published yet for this day."}
          {day > today && " It shows on the site from that day."}
        </p>

        <form action={saveRashifal} className="desk-form">
          <input type="hidden" name="day" value={day} />
          <section className="card desk-card rashi-fields" aria-label="Twelve signs">
            {SIGNS.map((s, i) => (
              <div className="field" key={`${day}-${s.slug}`}>
                <label htmlFor={`r-${s.slug}`}>
                  <span aria-hidden="true">{s.symbol}</span> <span lang="as">{s.name.as}</span> · {s.name.en}
                </label>
                <textarea
                  id={`r-${s.slug}`}
                  name={s.slug}
                  className="textarea"
                  lang="as"
                  rows={3}
                  maxLength={2000}
                  defaultValue={signs[i] ?? ""}
                  placeholder="অসমীয়াত লিখক"
                />
              </div>
            ))}
          </section>
          <div>
            <button type="submit" className="btn btn-primary">
              Publish Rashifal
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
