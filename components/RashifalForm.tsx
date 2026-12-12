"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { saveRashifal, translateRashifal } from "@/app/rashifal-actions";
import { SIGNS, parseRashifal } from "@/lib/sj24/rashifal";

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
        onChange={(e) => e.target.value && router.push(`/newsroom/rashifal?day=${e.target.value}`)}
      />
    </label>
  );
}

function SaveButton({ ready, now }: { ready: boolean; now: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-cta" disabled={pending || !ready} aria-busy={pending}>
      {pending ? "Saving…" : now ? "Post now" : "Save and schedule"}
    </button>
  );
}

export function RashifalForm({
  day,
  dayLabel,
  body: initial,
  bodyEn: initialEn,
  time,
  startNow,
}: {
  day: string;
  dayLabel: string;
  body: string;
  bodyEn: string;
  time: string;
  /** Start on "Post now" (today, nothing saved yet). */
  startNow: boolean;
}) {
  const [now, setNow] = useState(startNow);
  const [body, setBody] = useState(initial);
  const [bodyEn, setBodyEn] = useState(initialEn);
  const [translating, startTranslate] = useTransition();
  const [translateError, setTranslateError] = useState<string | null>(null);
  const foundEn = parseRashifal(bodyEn).found;

  function translate() {
    if (bodyEn.trim() && !window.confirm("Replace the English text with a new machine translation?")) return;
    setTranslateError(null);
    startTranslate(async () => {
      try {
        const res = await translateRashifal(body);
        if (res.error !== undefined) setTranslateError(res.error);
        else setBodyEn(res.text);
      } catch {
        setTranslateError("Couldn't reach the translator. Try again in a moment.");
      }
    });
  }
  const [liveAt, setLiveAt] = useState(time);
  const parsed = parseRashifal(body);
  const filled = parsed.found;
  const clock = new Date(`2000-01-01T${liveAt}:00`).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

  return (
    <form action={saveRashifal} className="rashi-form">
      <input type="hidden" name="day" value={day} />

      <section className="card rashi-step" aria-labelledby="rashi-when">
        <h2 id="rashi-when" className="rashi-step-title">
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
              Goes live <strong>as soon as you save</strong>
              {dayLabel ? <> (for {dayLabel})</> : null}.
            </>
          ) : (
            <>
              Goes live on <strong>{dayLabel}</strong> at <strong>{clock}</strong> (India time). Before that, readers
              see the previous day&apos;s.
            </>
          )}
        </p>
      </section>

      <section className="card rashi-step" aria-labelledby="rashi-what">
        <h2 id="rashi-what" className="rashi-step-title">
          <span className="rashi-num">2</span> Paste the day&apos;s Rashifal
          <span className="rashi-count" aria-live="polite">
            {filled} of 12 signs found
          </span>
        </h2>
        <div className="rashi-bar" aria-hidden="true">
          <span style={{ width: `${(filled / 12) * 100}%` }} />
        </div>
        <label htmlFor="rashi-body" className="visually-hidden">
          Rashifal text
        </label>
        <textarea
          id="rashi-body"
          name="body"
          className="textarea rashi-body"
          lang="as"
          rows={18}
          maxLength={20000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={"আজি ১৩ ডিচেম্বৰ, ২০২৬\nতাৰিখ: …\n\n১. মেষ: …\n২. বৃষ: …\n…\n১২. মীন: …\n\nদ্ৰষ্টব্য: …"}
        />
        <p className="desk-help">
          Paste everything in one go: the date lines at the top, then one line per sign starting like{" "}
          <span lang="as">১. মেষ:</span>, then the note. Each sign becomes its own card on the site.
        </p>
        <ul className="rashi-found" aria-label="Signs found">
          {SIGNS.map((s, i) => (
            <li key={s.slug} data-done={parsed.signs[i] ? "" : undefined}>
              <span aria-hidden="true">{s.symbol}</span> <span lang="as">{s.name.as}</span>
              {parsed.signs[i] ? " ✓" : ""}
            </li>
          ))}
        </ul>
      </section>

      <section className="card rashi-step" aria-labelledby="rashi-en">
        <h2 id="rashi-en" className="rashi-step-title">
          <span className="rashi-num">3</span> English version <span className="optional">(optional)</span>
          {bodyEn.trim() && (
            <span className="rashi-count" aria-live="polite">
              {foundEn} of 12 signs found
            </span>
          )}
        </h2>
        <div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={translate}
            disabled={translating || !body.trim()}
            aria-busy={translating}
          >
            {translating ? "Translating…" : "Translate from Assamese"}
          </button>
        </div>
        {translateError && (
          <p className="error" role="alert">
            {translateError}
          </p>
        )}
        <label htmlFor="rashi-body-en" className="visually-hidden">
          English Rashifal
        </label>
        <textarea
          id="rashi-body-en"
          name="bodyEn"
          className="textarea rashi-body"
          rows={14}
          maxLength={20000}
          value={bodyEn}
          onChange={(e) => setBodyEn(e.target.value)}
          placeholder={"Press Translate, or type it here.\n\n1. Aries: …\n2. Taurus: …"}
        />
        <p className="desk-help">
          Machine translation is a first draft: read it and fix it before saving. Readers who choose English see this;
          if it&apos;s empty they see the Assamese.
        </p>
      </section>

      <div className="rashi-save">
        <span className="rashi-save-note">
          {filled === 12
            ? "All 12 signs written."
            : filled === 0
              ? "Write at least one sign to save."
              : `${12 - filled} sign${12 - filled === 1 ? "" : "s"} still empty.`}
        </span>
        <SaveButton ready={!!body.trim()} now={now} />
      </div>
    </form>
  );
}
