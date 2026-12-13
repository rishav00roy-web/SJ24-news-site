"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SIGNS, isDay, istTime, latinDigits, luckyBits, parseRashifal, signLine } from "@/lib/sj24/rashifal";
import { translateTexts } from "@/lib/translate";

/** Saves (or replaces) one day's Rashifal, with its English translation. Editors and admins only; the database checks too. */
export async function saveRashifal(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const day = String(formData.get("day") ?? "");
  if (!isDay(day)) redirect("/newsroom/rashifal?error=day");
  const time = String(formData.get("time") ?? "00:00");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) redirect(`/newsroom/rashifal?day=${day}&error=time`);
  const body = String(formData.get("body") ?? "")
    .replace(/\r/g, "")
    .trim()
    .slice(0, 20000);
  if (!body) redirect(`/newsroom/rashifal?day=${day}&error=empty`);
  const { signs } = parseRashifal(body);

  const { data: role } = await supabase.rpc("staff_role");
  if (role !== "admin" && role !== "editor") redirect(`/newsroom/rashifal?day=${day}&error=role`);

  // English readers get a machine translation, made on every save.
  const bodyEn = await englishOf(body);

  const { error } = await supabase.from("rashifal").upsert(
    {
      day,
      signs,
      body,
      body_en: bodyEn,
      live_at: formData.get("now") ? new Date().toISOString() : istTime(day, time),
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "day" },
  );
  if (error) redirect(`/newsroom/rashifal?day=${day}&error=save`);

  // The public page caches for a minute under this tag (lib/sj24/rashifal.ts).
  revalidateTag("rashifal");
  revalidatePath("/rashifal");
  redirect(`/newsroom/rashifal?day=${day}&saved=1`);
}

/**
 * English version of a pasted Rashifal, translated line by line so the layout survives.
 * Sign lines get a clean "1. Aries:" start so the site can still find them.
 * Returns null when the translator is unavailable: the page then shows the Assamese.
 */
async function englishOf(body: string): Promise<string | null> {
  // Lucky colour and number are kept out of the sentence (translators drop the number);
  // the colour is translated on its own and the number just changes digits.
  const parts = body.split("\n").map((l) => {
    const line = l.trim();
    const sign = signLine(line);
    if (!sign) return { sign, text: line, colour: undefined, number: undefined };
    const { rest, colour, number } = luckyBits(sign.text);
    return { sign, text: rest, colour, number };
  });
  const texts = parts.flatMap((p) => [p.text, p.colour ?? ""]).filter(Boolean);
  if (!texts.length) return null;
  try {
    const res = await translateTexts(texts, "as", "en");
    if ("error" in res) return null;
    let k = 0;
    const next = () => (res.texts[k++] ?? "").trim();
    return parts
      .map((p) => {
        const text = p.text ? next() : "";
        if (!p.sign) return text;
        const colour = p.colour ? next() : "";
        const lucky = [
          colour && `Lucky colour: ${colour}`,
          p.number && `lucky number: ${latinDigits(p.number)}`,
        ].filter(Boolean);
        const tail = lucky.length ? ` ${lucky.join(", ")}` : "";
        return `${p.sign.index + 1}. ${SIGNS[p.sign.index].name.en}: ${text}${tail}`;
      })
      .join("\n");
  } catch {
    return null;
  }
}
