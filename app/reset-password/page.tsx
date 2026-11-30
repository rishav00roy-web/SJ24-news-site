import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { RECOVERY_COOKIE } from "@/lib/recovery";

export const metadata: Metadata = { title: "Choose a new password" };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  // Only straight from a reset email (the sign-in callback marks the visit).
  // Signed-in people who want a new password change it on their profile.
  if (!(await cookies()).get(RECOVERY_COOKIE)) redirect("/profile");
  return <ResetPasswordForm />;
}
