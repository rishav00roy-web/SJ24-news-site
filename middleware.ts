import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PRIVATE = ["/newsroom", "/members", "/profile", "/reset-password"];
/** Public addresses that aren't news pages: no language memory there. */
const NOT_NEWS = ["/login", "/team", "/auth", "/newsletter", "/api", "/robots.txt", "/sitemap.xml", "/llms.txt", "/humans.txt", "/.well-known"];

/** An agent asking for Markdown (Accept: text/markdown) rather than a browser asking for HTML. */
function wantsMarkdown(accept: string | null) {
  if (!accept) return false;
  const q = (type: string) => {
    const part = accept.split(",").find((p) => p.trim().toLowerCase().startsWith(type));
    if (!part) return -1;
    const m = part.match(/;\s*q=([\d.]+)/);
    return m ? Number(m[1]) : 1;
  };
  return q("text/markdown") > 0 && q("text/markdown") >= q("text/html");
}
const LANG_COOKIE = "sj24-lang";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // The news site is public; only the newsroom tools and sign-in need the session.
  // /team is the newsroom sign-in page staff bookmark; /login is the same page.
  const isLogin = path.startsWith("/login") || path === "/team";
  const isPrivate = PRIVATE.some((p) => path === p || path.startsWith(`${p}/`));
  const isNews = !isPrivate && !NOT_NEWS.some((p) => path === p || path.startsWith(`${p}/`));

  // The site opens in English. A reader who picks Assamese gets it again on later visits
  // (remembered in a cookie); picking English (?lang=en) forgets it.
  const asked = request.nextUrl.searchParams.get("lang");

  // Agents that ask for Markdown get the page as Markdown, same address.
  if (isNews && request.method === "GET" && wantsMarkdown(request.headers.get("accept"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/api/markdown";
    url.search = "";
    url.searchParams.set("path", path);
    if (asked === "as") url.searchParams.set("lang", "as");
    return NextResponse.rewrite(url);
  }

  if (isNews && request.method === "GET") {
    if (asked === "en") {
      const url = request.nextUrl.clone();
      url.searchParams.delete("lang");
      const res = NextResponse.redirect(url);
      res.cookies.delete(LANG_COOKIE);
      return res;
    }
    if (!asked && request.cookies.get(LANG_COOKIE)?.value === "as") {
      const url = request.nextUrl.clone();
      url.searchParams.set("lang", "as");
      return NextResponse.redirect(url);
    }
  }
  // Tell the root layout which language the page is in, for <html lang>.
  const lang = asked === "as" ? "as" : "en";
  const withLang = () => {
    const h = new Headers(request.headers);
    h.set("x-sj-lang", lang);
    return h;
  };
  if (!isPrivate && !isLogin) {
    const res = NextResponse.next({ request: { headers: withLang() } });
    // The same address can answer in HTML or Markdown: caches must keep them apart.
    if (isNews) res.headers.set("vary", "Accept");
    if (isNews && asked === "as") {
      res.cookies.set(LANG_COOKIE, "as", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    }
    return res;
  }

  let response = NextResponse.next({ request: { headers: withLang() } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          // Rebuilt after the cookie update so the page sees the refreshed session.
          response = NextResponse.next({ request: { headers: withLang() } });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isPrivate) {
    const url = request.nextUrl.clone();
    url.pathname = "/team";
    return NextResponse.redirect(url);
  }
  if (user && isLogin) {
    const url = request.nextUrl.clone();
    // Reporters and editors land on their stories; everyone else is sent on to the feed.
    url.pathname = "/newsroom/stories";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|.*\\.(?:png|jpg|jpeg|svg|webp)$).*)"],
};
