import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

/** Paths that need a Supabase session resolved before rendering. */
const AUTH_PATHS = ["/account", "/login", "/signup"];

function needsSession(pathname: string): boolean {
  return AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/**
 * Refresh the Supabase session and guard /account.
 *
 * Deliberately scoped to the handful of account paths: this makes a network
 * call to Supabase, and running it on every viewer and blog page would put
 * that latency on the critical path of pages that have no notion of a user.
 */
async function withSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Responses that set auth cookies must never be cached by a CDN or
        // reverse proxy, or one visitor's session could be served to another.
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  // Must run before the response is produced so a refreshed token is written.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  if (!user && pathname.startsWith("/account")) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (pathname === "/login" || pathname === "/signup")) {
    return NextResponse.redirect(new URL("/account", request.url));
  }

  return response;
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get("host") || "";
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const { pathname, search } = request.nextUrl;

  const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
  const isWww = host.startsWith("www.");
  const isHttp = proto === "http" && !isLocal;

  // Canonical host and scheme first — a 301 here costs nothing and must
  // apply to every path.
  if (isWww || isHttp) {
    const cleanHost = isWww ? host.replace(/^www\./, "") : host;
    const url = `https://${cleanHost}${pathname}${search}`;
    return NextResponse.redirect(url, 301);
  }

  if (isSupabaseConfigured() && needsSession(pathname)) {
    return withSession(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, icon.svg, robots.txt, sitemap.xml
     */
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)",
  ],
};
