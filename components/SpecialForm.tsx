"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { saveSpecial } from "@/app/special-actions";
import { PRESETS } from "@/components/RashifalForm";
import { splitSpecial } from "@/lib/sj24/special";

function SaveButton({ ready, now }: { ready: boolean; now: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-cta" disabled={pending || !ready} aria-busy={pending}>
      {pending ? "Saving…" : now ? "Post now" : "Save and schedule"}
    </button>
  );
}

/** Today's Special desk form: when it goes live, and one box (first line = title). */
export function SpecialForm({
  day,
  dayLabel,
  body: initial,
  time,
  startNow,
}: {
  day: string;
  dayLabel: string;
  body: string;
  time: string;
  startNow: boolean;
}) {
  const [now, setNow] = useState(startNow);
  const [body, setBody] = useState(initial);
  const [liveAt, setLiveAt] = useState(time);
  const { title, paras } = splitSpecial(body);
  const clock = new Date(`2000-01-01T${liveAt}:00`).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

  return (
    <form action={saveSpecial} className="rashi-form">
      <input type="hidden" name="day" value={day} />

      <section className="card rashi-step" aria-labelledby="sp-when">
        <h2 id="sp-when" className="rashi-step-title">
          <span className="rashi-num">1</span> When should it appear on the site?
        </h2>
        <div className="rashi-chips" role="group" aria-label="Quick times">
          <button type="button" className="rashi-chip rashi-chip-now" aria-pressed={now} onClick={() => setNow(true)}>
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
              Goes live <strong>as soon as you save</strong> (for {dayLabel}).
            </>
          ) : (
            <>
              Goes live on <strong>{dayLabel}</strong> at <strong>{clock}</strong> (India time).
            </>
          )}
        </p>
      </section>

      <section className="card rashi-step" aria-labelledby="sp-what">
        <h2 id="sp-what" className="rashi-step-title">
          <span className="rashi-num">2</span> Write what is special about the day
        </h2>
        <label htmlFor="sp-body" className="visually-hidden">
          Today&apos;s Special text
        </label>
        <textarea
          id="sp-body"
          name="body"
          className="textarea rashi-body"
          lang="as"
          rows={12}
          maxLength={20000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={"শিৰোনাম (প্ৰথম শাৰী)\n\nআজিৰ দিনটোৰ বিশেষত্ব: ইতিহাসত আজি, দিৱস, উৎসৱ…"}
        />
        <p className="desk-help">
          First line is the title. Leave a blank line between paragraphs. English readers get an automatic translation.
        </p>
        {title && (
          <p className="desk-help">
            Title: <strong lang="as">{title}</strong> · {paras.length} paragraph{paras.length === 1 ? "" : "s"}
          </p>
        )}
      </section>

      <div className="rashi-save">
        <span className="rashi-save-note">{title ? "Ready to save." : "Write a title on the first line."}</span>
        <SaveButton ready={!!title} now={now} />
      </div>
    </form>
  );
}
