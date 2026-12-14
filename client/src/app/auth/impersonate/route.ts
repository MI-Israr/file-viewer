import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getRequestOrigin } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

/** Name of the cookie that marks a session as impersonated. */
export const IMPERSONATION_COOKIE = "fvh_impersonating";

/**
 * Where the impersonation magic link lands.
 *
 * By the time the browser arrives here the session cookie already belongs to
 * the impersonated user: the link went through /auth/callback first. This
 * route's only job is to mark the session so the banner shows, then get out
 * of the way.
 *
 * The cookie is NOT httpOnly on purpose — the banner is a client component
 * and needs to read it. That is safe because it carries no authority: it is
 * a label, not a credential. Removing it does not grant anything; it only
 * hides a warning the admin put there for themselves.
 */
export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return NextResponse.redirect(new URL("/", origin));

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // No session means the link was already used or has expired. Magic links
  // are single-use, so this is the common case for a second click.
  if (!user) {
    const url = new URL("/login", origin);
    url.searchParams.set(
      "error",
      "That impersonation link has already been used or has expired.",
    );
    return NextResponse.redirect(url);
  }

  const response = NextResponse.redirect(new URL("/account", origin));
  response.cookies.set(IMPERSONATION_COOKIE, user.email ?? user.id, {
    path: "/",
    sameSite: "lax",
    // Matches a typical session; the marker should not outlive the session
    // it describes.
    maxAge: 60 * 60 * 12,
    secure: origin.startsWith("https://"),
  });
  return response;
}
