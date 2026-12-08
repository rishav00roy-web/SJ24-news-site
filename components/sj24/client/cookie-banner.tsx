"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/sj24/i18n";

const KEY = "sj24-cookies-ok";

const text = {
  en: {
    body: "SJ24 uses a few cookies and browser storage to remember your language and theme, keep you signed in, and count how many times each story is read. No advertising or tracking.",
    policy: "Privacy policy",
    ok: "OK",
  },
  as: {
    body: "আপোনাৰ ভাষা আৰু ধৰণ মনত ৰাখিবলৈ, ছাইন ইন কৰি ৰাখিবলৈ আৰু প্ৰতিটো বাতৰি কিমানবাৰ পঢ়া হ'ল গণনা কৰিবলৈ SJ24-এ কেইটামান কুকি আৰু ব্ৰাউজাৰ ষ্ট'ৰেজ ব্যৱহাৰ কৰে। কোনো বিজ্ঞাপন বা অনুসৰণ নাই।",
    policy: "গোপনীয়তা নীতি",
    ok: "ঠিক আছে",
  },
};

/** A one-time notice about cookies on the public site. Shown until the reader presses OK. */
export function CookieBanner({ lang }: { lang: Lang }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(!localStorage.getItem(KEY));
    } catch {}
  }, []);
  if (!show) return null;
  const s = text[lang];
  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setShow(false);
  };
  return (
    <div className="sj-cookie" role="region" aria-label={lang === "as" ? "কুকি জাননী" : "Cookie notice"}>
      <p>
        {s.body}{" "}
        <Link href={lang === "as" ? "/p/privacy?lang=as" : "/p/privacy"}>{s.policy}</Link>
      </p>
      <button type="button" className="sj-btn" onClick={close}>
        {s.ok}
      </button>
    </div>
  );
}
