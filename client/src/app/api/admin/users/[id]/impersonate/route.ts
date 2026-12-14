import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import { recordAudit } from "@/lib/admin/audit";
import { isImpersonationEnabled, isTargetAdmin } from "@/lib/admin/userActions";
import { getRequestOrigin } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

/**
 * Sign in as another user, to reproduce what they are seeing.
 *
 * This is the most dangerous endpoint in the application and is written
 * accordingly. It hands an admin a real, full session as somebody else:
 * their saved files, their chat history, their account. On a product whose
 * entire promise is about file privacy, that deserves more than a button.
 *
 * What constrains it:
 *
 *  1. **Off unless `ALLOW_IMPERSONATION=true`.** The safe default is that
 *     this capability does not exist. A deployment that never needs it never
 *     carries the risk.
 *  2. **Never another admin, never yourself.** Impersonating an admin is a
 *     privilege-escalation chain; impersonating yourself is pointless.
 *  3. **Always audited, before the link is issued.** If the log write fails
 *     the admin still gets the link, but the entry is written first so a
 *     successful impersonation is never unrecorded because of ordering.
 *  4. **A single-use, short-lived link**, not a persistent session swap. The
 *     admin's own session is replaced when they use it, which is deliberate
 *     friction: they have to sign back in to return to /admin.
 *  5. **A cookie marks the session**, so every page shows a banner naming
 *     the account and offering a way out. An impersonated session that looks
 *     identical to a real one is how mistakes get made.
 *
 * What this does NOT do is hide itself. It is visible to the admin at all
 * times, recorded in the audit log, and disclosed in the privacy policy.
 */
export async function POST(
  request: NextRequest,
  routeContext: { params: Promise<{ id: string }> },
) {
  const { id } = await routeContext.params;

  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json(
      { error: "SUPABASE_SECRET_KEY is not configured." },
      { status: 503 },
    );
  }

  if (!isImpersonationEnabled()) {
    return NextResponse.json(
      {
        error:
          "Impersonation is switched off. Set ALLOW_IMPERSONATION=true to enable it.",
      },
      { status: 403 },
    );
  }

  if (id === context.user.id) {
    return NextResponse.json(
      { error: "You are already signed in as yourself." },
      { status: 400 },
    );
  }

  const { data: found, error: lookupError } =
    await context.admin.auth.admin.getUserById(id);
  const target = found?.user;
  if (lookupError || !target?.email) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (await isTargetAdmin(context.admin, target.id, target.email)) {
    return NextResponse.json(
      { error: "Another admin cannot be impersonated." },
      { status: 400 },
    );
  }

  // Typed confirmation, because this is not something to do by misclick.
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    // Handled by the check below.
  }
  const confirm = typeof body.confirm === "string" ? body.confirm : "";
  if (confirm.toLowerCase() !== target.email.toLowerCase()) {
    return NextResponse.json(
      { error: "Type the account's email address to confirm." },
      { status: 400 },
    );
  }

  const reason = typeof body.reason === "string" ? body.reason.slice(0, 300) : "";
  if (reason.trim().length < 5) {
    return NextResponse.json(
      { error: "Give a reason. It is recorded in the audit log." },
      { status: 400 },
    );
  }

  // Recorded before the link exists, so there is no window in which an
  // impersonation could happen without an entry.
  await recordAudit(context, "user_impersonate", {
    targetType: "user",
    targetId: target.id,
    detail: { email: target.email, reason },
  });

  const origin = getRequestOrigin(request);
  const redirectTo = new URL("/auth/impersonate", origin);
  redirectTo.searchParams.set("uid", target.id);

  const { data, error } = await context.admin.auth.admin.generateLink({
    type: "magiclink",
    email: target.email,
    options: { redirectTo: redirectTo.toString() },
  });

  if (error || !data?.properties?.action_link) {
    return NextResponse.json(
      { error: error?.message ?? "Could not create the sign-in link." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    url: data.properties.action_link,
    email: target.email,
    // Stated so the admin knows what they are about to lose.
    warning:
      "Opening this link replaces your admin session with theirs. You will need to sign in again afterwards.",
  });
}
