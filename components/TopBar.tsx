import Link from "next/link";
import { signOut } from "@/app/actions";
import { initials } from "@/lib/format";
import { LogOut, Newspaper, Pencil, Sparkles, Users } from "./icons";
import { isStaff } from "@/lib/stories";
import type { Profile } from "@/lib/types";

/** The Feed button is hidden for now; the page still works at /newsroom. Set to true to bring it back. */
const SHOW_FEED = false;

export function TopBar({
  profile,
  current,
  pendingCount = 0,
}: {
  profile: Profile;
  current?: "feed" | "stories" | "rashifal" | "today" | "members" | "profile";
  pendingCount?: number;
}) {
  const isAdmin = profile.role === "admin";
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href={isStaff(profile.role) ? "/newsroom/stories" : "/newsroom"} className="brand" aria-label="SJ24 newsroom home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sj24-icon-96.png" alt="" width={32} height={32} />
          <span className="brand-name">SJ24 Newsroom</span>
        </Link>
        {profile.approved && (
          <nav className="topnav" aria-label="Main">
            {isStaff(profile.role) && (
              <Link href="/newsroom/stories" aria-current={current === "stories" ? "page" : undefined}>
                <Pencil /> Stories
              </Link>
            )}
            {(profile.role === "admin" || profile.role === "editor") && (
              <Link href="/newsroom/rashifal" aria-current={current === "rashifal" ? "page" : undefined}>
                <Sparkles /> Rashifal
              </Link>
            )}
            {(profile.role === "admin" || profile.role === "editor") && (
              <Link href="/newsroom/today" aria-current={current === "today" ? "page" : undefined}>
                <Sparkles /> Today
              </Link>
            )}
            {SHOW_FEED && (
              <Link href="/newsroom" aria-current={current === "feed" ? "page" : undefined}>
                <Newspaper /> Feed
              </Link>
            )}
            {isAdmin && (
              <Link href="/members" aria-current={current === "members" ? "page" : undefined}>
                <Users /> Members
                {pendingCount > 0 && (
                  <span className="badge" aria-label={`${pendingCount} waiting for approval`}>
                    {pendingCount}
                  </span>
                )}
              </Link>
            )}
          </nav>
        )}
        <Link
          href="/profile"
          className="who"
          aria-current={current === "profile" ? "page" : undefined}
          aria-label="Your profile"
        >
          <span className="avatar avatar-sm" aria-hidden="true">
            {initials(profile.full_name)}
          </span>
          <span className="name">{profile.full_name}</span>
        </Link>
        <form action={signOut}>
          <button type="submit" className="btn btn-ghost btn-sm" aria-label="Sign out">
            <LogOut /> <span className="signout-label">Sign out</span>
          </button>
        </form>
      </div>
    </header>
  );
}
