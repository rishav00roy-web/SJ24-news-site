"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SIGNS, isDay, istTime, parseRashifal, signLine } from "@/lib/sj24/rashifal";
import { translateTexts } from "@/lib/translate";

/** Saves (or replaces) one day's Rashifal. Editors and admins only; the database checks too. */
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
  const bodyEn =
    String(formData.get("bodyEn") ?? "")
      .replace(/\r/g, "")
      .trim()
      .slice(0, 20000) || null;

  const { data: role } = await supabase.rpc("staff_role");
  if (role !== "admin" && role !== "editor") redirect(`/newsroom/rashifal?day=${day}&error=role`);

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
 * English draft of a pasted Rashifal, line by line so the layout survives.
 * Sign lines keep a clean "1. Aries:" start so the site can still find them.
 * Editors and admins only; the editor checks it before saving.
 */
export async function translateRashifal(
  body: string,
): Promise<{ text: string; error?: undefined } | { error: string }> {
  const supabase = await createClient();
  const { data: role } = await supabase.rpc("staff_role");
  if (role !== "admin" && role !== "editor") return { error: "Only editors and admins can translate the Rashifal." };
  const lines = body
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim());
  if (!lines.some(Boolean)) return { error: "Paste the Assamese Rashifal first." };
  if (body.length > 20000) return { error: "This is too long to translate in one go." };

  const parts = lines.map((l) => {
    const sign = signLine(l);
    return { sign, text: sign ? sign.text : l };
  });
  const todo = parts.filter((p) => p.text);
  const res = await translateTexts(
    todo.map((p) => p.text),
    "as",
    "en",
  );
  if ("error" in res) return { error: res.error };
  let k = 0;
  const out = parts.map((p) => {
    if (!p.text) return "";
    const t = (res.texts[k++] ?? "").trim();
    return p.sign ? `${p.sign.index + 1}. ${SIGNS[p.sign.index].name.en}: ${t}` : t;
  });
  return { text: out.join("\n") };
}
