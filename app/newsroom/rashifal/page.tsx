import Link from "next/link";
import { redirect } from "next/navigation";
import { Pending } from "@/components/Pending";
import { TopBar } from "@/components/TopBar";
import { saveRashifal } from "@/app/rashifal-actions";
import { getSession } from "@/lib/session";
import { SIGNS, isDay, istClock, shiftDay, todayIst } from "@/lib/sj24/rashifal";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  day: "That date isn't valid. Pick a date and try again.",
  empty: "Nothing to publish: write the Rashifal for at least one sign.",
  role: "Only editors and admins can publish the Rashifal.",
  time: "That time isn't valid. Pick a time and try again.",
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
  const { data } = await supabase.from("rashifal").select("signs, live_at, updated_at").eq("day", day).maybeSingle<{ signs: string[]; live_at: string; updated_at: string }>();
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
          Write each sign&apos;s Rashifal in Assamese, pick the day and the time it goes live, and save. You can fill
          several days ahead and come back to change any of them.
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
            Saved. <Link href={publicLink}>See it on the site</Link>.
          </p>
        )}
        {params.error && ERRORS[params.error] && (
          <p className="error" role="alert">
            {ERRORS[params.error]}
          </p>
        )}
        <p className="desk-status">
          {!data
            ? "Not published yet for this day."
            : new Date(data.live_at).getTime() > Date.now()
              ? `Scheduled: goes live ${new Date(data.live_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}.`
              : `Live on the site. Last saved ${new Date(data.updated_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}.`}
        </p>

        <form action={saveRashifal} className="desk-form">
          <input type="hidden" name="day" value={day} />
          <div className="field rashi-time">
            <label htmlFor="rashi-time">Go live at (India time)</label>
            <input
              id="rashi-time"
              name="time"
              type="time"
              className="input"
              required
              defaultValue={data ? istClock(data.live_at) : "06:00"}
              key={`t-${day}`}
            />
            <p className="desk-help">Until then the site keeps showing the last Rashifal that went live.</p>
          </div>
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
              Save and schedule
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
