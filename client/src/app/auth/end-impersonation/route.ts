import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getRequestOrigin } from "@/lib/siteUrl";
import { IMPERSONATION_COOKIE } from "../impersonate/route";

export const dynamic = "force-dynamic";

/**
 * POST /auth/end-impersonation
 *
 * Ends an impersonated session: signs out of the impersonated account and
 * clears the marker. The admin has to sign in again, which is the honest
 * consequence of a real session swap — there is no stored copy of their own
 * session to restore, and keeping one would be a worse idea than making them
 * log in.
 *
 * POST-only so a link prefetch cannot end the session by accident.
 */
export async function POST(request: NextRequest) {
  const origin = getRequestOrigin(request);

  const supabase = await getSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();

  const response = NextResponse.redirect(new URL("/login?next=/admin", origin), {
    status: 303,
  });
  response.cookies.delete(IMPERSONATION_COOKIE);
  return response;
}
