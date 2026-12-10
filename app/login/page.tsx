import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = { title: "Team sign-in", robots: { index: false } };

type Props = { searchParams: Promise<{ link?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  // The email-link callback sends people here with ?link=expired when a link failed.
  const { link } = await searchParams;
  return <LoginForm linkExpired={link === "expired"} />;
}
