import Link from "next/link";
import { redirect } from "next/navigation";
import { Pending } from "@/components/Pending";
import { TopBar } from "@/components/TopBar";
import { RashifalDatePick } from "@/components/RashifalForm";
import { SpecialForm } from "@/components/SpecialForm";
import { getSession } from "@/lib/session";
import { isDay, istClock, shiftDay, todayIst } from "@/lib/sj24/rashifal";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  day: "That date isn't valid. Pick a date and try again.",
  empty: "Nothing to publish: write a title and the text.",
  role: "Only editors and admins can publish Today's Special.",
  time: "That time isn't valid. Pick a time and try again.",
  save: "Couldn't save. Check your connection and press Publish again.",
};

const ist = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...opts });
const weekday = (d: string) => ist({ weekday: "short" }).format(new Date(`${d}T12:00:00+05:30`));
const shortDate = (d: string) => ist({ day: "numeric", month: "short" }).format(new Date(`${d}T12:00:00+05:30`));
const when = (iso: string) =>
  ist({
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

export default async function SpecialDesk({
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
  const { data } = await supabase.from("today_special").select("body, live_at, updated_at").eq("day", day).maybeSingle<{
    body: string | null;
    live_at: string;
    updated_at: string;
  }>();
  const strip = Array.from({ length: 9 }, (_, i) => shiftDay(today, i - 1));
  if (!strip.includes(day)) strip.push(day);
  const { data: rows } = await supabase.from("today_special").select("day, live_at").in("day", strip);
  const status = new Map((rows ?? []).map((r: { day: string; live_at: string }) => [r.day, r.live_at]));
  const publicLink = day === today ? "/today" : `/today?day=${day}`;

  return (
    <>
      <a href="#special" className="skip-link">
        Skip to Today&apos;s Special
      </a>
      <TopBar profile={profile} current="today" />
      <main className="feed desk" id="special">
        <div className="feed-head">
          <h1>Today&apos;s Special</h1>
          <Link href={publicLink} className="btn btn-ghost btn-sm" target="_blank" rel="noopener">
            View on site
          </Link>
        </div>
        <p className="desk-lead">
          Pick a day, choose when it goes live, write what is special about it, then save. You can fill days ahead.
        </p>

        <nav className="rashi-days" aria-label="Choose a day">
          {strip.map((d) => {
            const st = status.get(d);
            const state = !st ? "empty" : new Date(st).getTime() > Date.now() ? "scheduled" : "live";
            return (
              <Link
                key={d}
                href={`/newsroom/today?day=${d}`}
                className="rashi-day"
                aria-current={d === day ? "page" : undefined}
                data-state={state}
              >
                <span className="rashi-day-name">
                  {d === today
                    ? "Today"
                    : d === shiftDay(today, 1)
                      ? "Tomorrow"
                      : d === shiftDay(today, -1)
                        ? "Yesterday"
                        : weekday(d)}
                </span>
                <span className="rashi-day-date">{shortDate(d)}</span>
                <span className="rashi-day-state">
                  {state === "live" ? "● Live" : state === "scheduled" ? "◷ Scheduled" : "○ Empty"}
                </span>
              </Link>
            );
          })}
          <RashifalDatePick day={day} base="/newsroom/today" />
        </nav>

        {params.saved && (
          <p className="note" role="status">
            Saved.{" "}
            {data && new Date(data.live_at).getTime() > Date.now() ? (
              <>It goes live {when(data.live_at)}.</>
            ) : (
              <Link href={publicLink}>See it on the site</Link>
            )}
          </p>
        )}
        {params.error && ERRORS[params.error] && (
          <p className="error" role="alert">
            {ERRORS[params.error]}
          </p>
        )}
        {data && !params.saved && (
          <p className="desk-status">
            {new Date(data.live_at).getTime() > Date.now()
              ? `Scheduled: goes live ${when(data.live_at)}. Edit below and save to change it.`
              : `Live on the site. Edit below and save to change it.`}
          </p>
        )}

        <SpecialForm
          key={day}
          day={day}
          dayLabel={`${weekday(day)} ${shortDate(day)}`}
          body={data?.body ?? ""}
          time={data ? istClock(data.live_at) : "06:00"}
          startNow={!data && day <= today}
        />
      </main>
    </>
  );
}
