import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";

/** The newsroom sign-in at a short address the team can bookmark or add to their home screen. */
export const metadata: Metadata = { title: "Team sign-in", robots: { index: false } };

export default function TeamSignInPage() {
  return <LoginForm />;
}
