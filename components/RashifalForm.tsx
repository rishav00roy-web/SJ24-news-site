"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { saveRashifal } from "@/app/rashifal-actions";
import { SIGNS } from "@/lib/sj24/rashifal";

const PRESETS = [
  { value: "00:00", label: "Midnight" },
  { value: "06:00", label: "6 AM" },
  { value: "07:00", label: "7 AM" },
  { value: "08:00", label: "8 AM" },
];

/** Jumps to another day as soon as a date is picked: no extra button. */
export function RashifalDatePick({ day }: { day: string }) {
  const router = useRouter();
  return (
    <label className="rashi-other">
      <span>Other date</span>
      <input
        type="date"
        className="input"
        defaultValue={day}
        onChange={(e) =>
          e.target.value &&
          router.push(`/newsroom/rashifal?day=${e.target.value}`)
        }
      />
    </label>
  );
}

function SaveButton({ filled, now }: { filled: number; now: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="btn btn-cta"
      disabled={pending || filled === 0}
      aria-busy={pending}
    >
      {pending ? "Saving…" : now ? "Post now" : "Save and schedule"}
    </button>
  );
}

export function RashifalForm({
  day,
  dayLabel,
  signs,
  time,
  startNow,
}: {
  day: string;
  dayLabel: string;
  signs: string[];
  time: string;
  /** Start on "Post now" (today, nothing saved yet). */
  startNow: boolean;
}) {
  const [now, setNow] = useState(startNow);
  const [texts, setTexts] = useState<string[]>(() =>
    SIGNS.map((_, i) => signs[i] ?? ""),
  );
  const [liveAt, setLiveAt] = useState(time);
  const filled = texts.filter((t) => t.trim()).length;
  const clock = new Date(`2000-01-01T${liveAt}:00`).toLocaleTimeString(
    "en-IN",
    { hour: "numeric", minute: "2-digit" },
  );

  return (
    <form action={saveRashifal} className="rashi-form">
      <input type="hidden" name="day" value={day} />

      <section className="card rashi-step" aria-labelledby="rashi-when">
        <h2 id="rashi-when" className="rashi-step-title">
          <span className="rashi-num">1</span> When should it appear on the
          site?
        </h2>
        <div className="rashi-chips" role="group" aria-label="Quick times">
          <button
            type="button"
            className="rashi-chip rashi-chip-now"
            aria-pressed={now}
            onClick={() => setNow(true)}
          >
            Post now
          </button>
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              className="rashi-chip"
              aria-pressed={!now && liveAt === p.value}
              onClick={() => {
                setNow(false);
                setLiveAt(p.value);
              }}
            >
              {p.label}
            </button>
          ))}
          <label className="rashi-time">
            <span className="visually-hidden">Exact time</span>
            <input
              type="time"
              name="time"
              className="input"
              required
              value={liveAt}
              onChange={(e) => {
                setNow(false);
                setLiveAt(e.target.value);
              }}
            />
          </label>
        </div>
        {now && <input type="hidden" name="now" value="1" />}
        <p className="desk-help">
          {now ? (
            <>
              Goes live <strong>as soon as you save</strong>
              {dayLabel ? <> (for {dayLabel})</> : null}.
            </>
          ) : (
            <>
              Goes live on <strong>{dayLabel}</strong> at{" "}
              <strong>{clock}</strong> (India time). Before that, readers see
              the previous day&apos;s.
            </>
          )}
        </p>
      </section>

      <section className="card rashi-step" aria-labelledby="rashi-what">
        <h2 id="rashi-what" className="rashi-step-title">
          <span className="rashi-num">2</span> Write each sign in Assamese
          <span className="rashi-count" aria-live="polite">
            {filled} of 12 done
          </span>
        </h2>
        <div className="rashi-bar" aria-hidden="true">
          <span style={{ width: `${(filled / 12) * 100}%` }} />
        </div>
        <div className="rashi-signs">
          {SIGNS.map((s, i) => (
            <div
              className="rashi-sign"
              key={s.slug}
              data-done={texts[i].trim() ? "" : undefined}
            >
              <label htmlFor={`r-${s.slug}`} className="rashi-sign-label">
                <span className="rashi-sym" aria-hidden="true">
                  {s.symbol}
                </span>
                <span>
                  <span lang="as" className="rashi-as">
                    {s.name.as}
                  </span>{" "}
                  <span className="rashi-en">{s.name.en}</span>
                </span>
                {texts[i].trim() && (
                  <span className="rashi-tick" aria-label="written">
                    ✓
                  </span>
                )}
              </label>
              <textarea
                id={`r-${s.slug}`}
                name={s.slug}
                className="textarea"
                lang="as"
                rows={3}
                maxLength={2000}
                value={texts[i]}
                onChange={(e) =>
                  setTexts((all) =>
                    all.map((t, j) => (j === i ? e.target.value : t)),
                  )
                }
                placeholder={`${s.name.as} ৰাশিৰ ৰাশিফল লিখক…`}
              />
            </div>
          ))}
        </div>
      </section>

      <div className="rashi-save">
        <span className="rashi-save-note">
          {filled === 12
            ? "All 12 signs written."
            : filled === 0
              ? "Write at least one sign to save."
              : `${12 - filled} sign${12 - filled === 1 ? "" : "s"} still empty.`}
        </span>
        <SaveButton filled={filled} now={now} />
      </div>
    </form>
  );
}
