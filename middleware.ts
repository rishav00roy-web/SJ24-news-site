import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PRIVATE = ["/newsroom", "/members", "/profile", "/reset-password"];

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // The news site is public; only the newsroom tools and sign-in need the session.
  const isPrivate = PRIVATE.some((p) => path === p || path.startsWith(`${p}/`));
  // Tell the root layout which language the page is in, for <html lang>.
  const lang = request.nextUrl.searchParams.get("lang") === "as" ? "as" : "en";
  const withLang = () => {
    const h = new Headers(request.headers);
    h.set("x-sj-lang", lang);
    return h;
  };
  if (!isPrivate && !path.startsWith("/login")) return NextResponse.next({ request: { headers: withLang() } });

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
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  if (user && path.startsWith("/login")) {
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
