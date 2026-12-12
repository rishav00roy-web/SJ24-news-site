"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDay, istTime, parseRashifal } from "@/lib/sj24/rashifal";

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
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    redirect(`/newsroom/rashifal?day=${day}&error=time`);
  const body = String(formData.get("body") ?? "")
    .replace(/\r/g, "")
    .trim()
    .slice(0, 20000);
  if (!body) redirect(`/newsroom/rashifal?day=${day}&error=empty`);
  const { signs } = parseRashifal(body);

  const { data: role } = await supabase.rpc("staff_role");
  if (role !== "admin" && role !== "editor")
    redirect(`/newsroom/rashifal?day=${day}&error=role`);

  const { error } = await supabase
    .from("rashifal")
    .upsert(
      {
        day,
        signs,
        body,
        live_at: formData.get("now")
          ? new Date().toISOString()
          : istTime(day, time),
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
