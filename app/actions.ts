"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { RECOVERY_COOKIE } from "@/lib/recovery";
import { createClient } from "@/lib/supabase/server";
import type { ReactionKind, Role } from "@/lib/types";
import { MIN_PASSWORD } from "@/lib/passwords";
import { checkDetails, cleanPhone, type NewsroomDetails } from "@/lib/newsroom-details";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createPost(input: {
  body: string;
  linkUrl: string | null;
  mediaPath: string | null;
  mediaType: "image" | "video" | null;
}) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("posts").insert({
    author_id: user.id,
    body: input.body.trim(),
    link_url: input.linkUrl,
    media_path: input.mediaPath,
    media_type: input.mediaType,
  });
  if (error) return { error: error.message };
  revalidatePath("/newsroom");
  return { error: null };
}

export async function deletePost(postId: string, mediaPath: string | null) {
  const { supabase } = await requireUser();
  // Ask for the deleted row back: when the database refuses (or the post is
  // already gone) it deletes nothing and reports no error.
  const { data, error } = await supabase.from("posts").delete().eq("id", postId).select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "This post was already deleted, or you can't delete it." };
  if (mediaPath) {
    const { error: mediaError } = await supabase.storage.from("post-media").remove([mediaPath]);
    // The post is gone either way; a leftover file only needs tidying.
    if (mediaError) console.error(`Post ${postId} deleted but its file ${mediaPath} wasn't:`, mediaError.message);
  }
  revalidatePath("/newsroom");
  return { error: null };
}

export async function addComment(postId: string, body: string) {
  const { supabase, user } = await requireUser();
  const text = body.trim();
  if (!text) return { error: "Write something first." };
  const { error } = await supabase
    .from("comments")
    .insert({ post_id: postId, author_id: user.id, body: text });
  if (error) return { error: error.message };
  revalidatePath("/newsroom");
  return { error: null };
}

export async function deleteComment(commentId: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("comments").delete().eq("id", commentId);
  if (error) return { error: error.message };
  revalidatePath("/newsroom");
  return { error: null };
}

export async function setReaction(postId: string, kind: ReactionKind | null) {
  const { supabase, user } = await requireUser();
  const { error } = kind
    ? await supabase
        .from("reactions")
        .upsert({ post_id: postId, user_id: user.id, kind }, { onConflict: "post_id,user_id" })
    : await supabase.from("reactions").delete().match({ post_id: postId, user_id: user.id });
  if (error) return { error: error.message };
  revalidatePath("/newsroom");
  return { error: null };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updatePost(postId: string, body: string, linkUrl: string | null) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("posts")
    .update({ body: body.trim(), link_url: linkUrl })
    .eq("id", postId);
  if (error) return { error: error.message };
  revalidatePath("/newsroom");
  return { error: null };
}

export async function setPinned(postId: string, pinned: boolean) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("posts").update({ pinned }).eq("id", postId);
  if (error) return { error: error.message };
  revalidatePath("/newsroom");
  return { error: null };
}

export async function setMember(target: string, role: Role, approved: boolean) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("admin_set_member", {
    target,
    new_role: role,
    new_approved: approved,
  });
  if (error) return { error: error.message };
  revalidatePath("/members");
  revalidatePath("/newsroom");
  return { error: null };
}

export async function updateName(fullName: string) {
  const { supabase, user } = await requireUser();
  const name = fullName.trim();
  if (name.length < 2) return { error: "Enter your full name." };
  const { error } = await supabase.from("profiles").update({ full_name: name }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { error: null };
}

/**
 * Set a new password from the reset-email link. Only works within the window
 * the sign-in callback opened for that link (see lib/recovery.ts).
 */
export async function resetPassword(password: string) {
  const { supabase } = await requireUser();
  const store = await cookies();
  if (!store.get(RECOVERY_COOKIE)) {
    return { error: "This reset link has expired. Ask for a new one from the sign-in page." };
  }
  if (password.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters.` };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  store.delete(RECOVERY_COOKIE);
  return { error: null };
}

/** A reader asks to join the newsroom; an admin approves them on Members. */
/** Save newsroom details (and ask to join, if not in the newsroom yet). */
export async function submitNewsroomDetails(d: NewsroomDetails) {
  const problem = checkDetails(d);
  if (problem) return { error: problem };
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("submit_newsroom_details", {
    p_phone: cleanPhone(d.phone),
    p_address_line: d.addressLine,
    p_city: d.city,
    p_district: d.district,
    p_pincode: d.pincode,
    p_requested_role: d.requestedRole,
    p_beat: d.beat,
  });
  if (error) return { error: "Couldn't save your details. Check them and try again." };
  revalidatePath("/newsroom");
  revalidatePath("/members");
  return { error: null };
}

export async function requestNewsroom() {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("request_newsroom");
  if (error) return { error: "Couldn't send your request. Try again in a moment." };
  revalidatePath("/newsroom");
  revalidatePath("/members");
  return { error: null };
}
