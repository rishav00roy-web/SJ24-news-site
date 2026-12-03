import { redirect } from "next/navigation";
import { setBriefing } from "@/app/newsletter-actions";
import { SiteShell } from "@/components/sj24/site";
import type { Lang } from "@/lib/sj24/i18n";

type Kind = "confirm" | "unsubscribe";
type Result = "done" | "unknown" | "unavailable";

const words = {
  en: {
    confirm: {
      title: "Confirm your morning briefing",
      ask: "Press the button to start getting SJ24's morning briefing at this address.",
      button: "Yes, send me the briefing",
      done: "Done. Your address is confirmed and the briefing will come to your inbox.",
    },
    unsubscribe: {
      title: "Stop the morning briefing",
      ask: "Press the button and we'll stop sending the briefing to this address.",
      button: "Unsubscribe",
      done: "Done. You won't get the briefing any more. You can sign up again on the homepage at any time.",
    },
    unknown: "This link doesn't match an address on our list. It may be old, or copied incompletely.",
    unavailable: "We couldn't do that just now. Try the link again in a few minutes.",
  },
  as: {
    confirm: {
      title: "পুৱাৰ বাতৰি-পত্ৰ নিশ্চিত কৰক",
      ask: "এই ঠিকনাত SJ24ৰ পুৱাৰ বাতৰি-পত্ৰ পাবলৈ তলৰ বুটামটো টিপক।",
      button: "হয়, মোক বাতৰি-পত্ৰ পঠিয়াওক",
      done: "হ'ল। আপোনাৰ ঠিকনা নিশ্চিত কৰা হ'ল আৰু বাতৰি-পত্ৰ আপোনাৰ ইনবক্সলৈ আহিব।",
    },
    unsubscribe: {
      title: "পুৱাৰ বাতৰি-পত্ৰ বন্ধ কৰক",
      ask: "বুটামটো টিপিলে এই ঠিকনালৈ বাতৰি-পত্ৰ পঠোৱা বন্ধ হ'ব।",
      button: "বন্ধ কৰক",
      done: "হ'ল। আপুনি আৰু বাতৰি-পত্ৰ নাপাব। যিকোনো সময়তে মূল পৃষ্ঠাত পুনৰ ছাইন আপ কৰিব পাৰে।",
    },
    unknown: "এই লিংকটো আমাৰ তালিকাৰ কোনো ঠিকনাৰ সৈতে নিমিলে। ই পুৰণি হ'ব পাৰে বা সম্পূৰ্ণকৈ কপি কৰা হোৱা নাই।",
    unavailable: "এই মুহূৰ্তত কৰিব পৰা নগ'ল। কেইমিনিটমানৰ পিছত আকৌ চেষ্টা কৰক।",
  },
};

/**
 * Confirm or unsubscribe from a link in an email. Nothing changes until the
 * reader presses the button, so mail scanners that open links don't act for them.
 */
export function BriefingPage({ kind, token, lang, result }: { kind: Kind; token: string; lang: Lang; result?: Result }) {
  const w = words[lang];
  const path = `/newsletter/${kind}`;

  async function act(form: FormData) {
    "use server";
    const t = String(form.get("t") ?? "");
    const l = form.get("lang") === "as" ? "as" : "en";
    const r = await setBriefing(t, kind);
    redirect(`${path}?t=${encodeURIComponent(t)}&r=${r}${l === "as" ? "&lang=as" : ""}`);
  }

  return (
    <SiteShell lang={lang} path={path}>
      <article className="sj-wrap sj-info" id="main">
        <h1 className="sj-page-title">{w[kind].title}</h1>
        {result === "done" ? (
          <p role="status">{w[kind].done}</p>
        ) : result === "unknown" || !token ? (
          <p role="alert">{w.unknown}</p>
        ) : (
          <form action={act}>
            {result === "unavailable" && <p role="alert">{w.unavailable}</p>}
            <p>{w[kind].ask}</p>
            <input type="hidden" name="t" value={token} />
            <input type="hidden" name="lang" value={lang} />
            <button type="submit" className="sj-gate-submit">
              {w[kind].button}
            </button>
          </form>
        )}
      </article>
    </SiteShell>
  );
}
