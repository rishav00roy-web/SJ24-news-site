"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDay, istTime } from "@/lib/sj24/rashifal";
import { translateTexts } from "@/lib/translate";

const DESK = "/newsroom/today";

/** Saves (or replaces) one day's Today's Special, with its English translation. Editors and admins only; the database checks too. */
export async function saveSpecial(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const day = String(formData.get("day") ?? "");
  if (!isDay(day)) redirect(`${DESK}?error=day`);
  const time = String(formData.get("time") ?? "00:00");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) redirect(`${DESK}?day=${day}&error=time`);
  const body = String(formData.get("body") ?? "")
    .replace(/\r/g, "")
    .trim()
    .slice(0, 20000);
  if (!body) redirect(`${DESK}?day=${day}&error=empty`);

  const { data: role } = await supabase.rpc("staff_role");
  if (role !== "admin" && role !== "editor") redirect(`${DESK}?day=${day}&error=role`);

  const { error } = await supabase.from("today_special").upsert(
    {
      day,
      body,
      body_en: await englishOf(body),
      live_at: formData.get("now") ? new Date().toISOString() : istTime(day, time),
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "day" },
  );
  if (error) redirect(`${DESK}?day=${day}&error=save`);

  revalidateTag("special");
  revalidatePath("/today");
  revalidatePath("/");
  redirect(`${DESK}?day=${day}&saved=1`);
}

/** English version, translated line by line so the title and paragraphs keep their places. Null if the translator fails. */
async function englishOf(body: string): Promise<string | null> {
  const lines = body.split("\n").map((l) => l.trim());
  const texts = lines.filter(Boolean);
  if (!texts.length) return null;
  try {
    const res = await translateTexts(texts, "as", "en");
    if ("error" in res) return null;
    let k = 0;
    return lines.map((l) => (l ? (res.texts[k++] ?? "").trim() : "")).join("\n");
  } catch {
    return null;
  }
}
