import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import { recordAudit } from "@/lib/admin/audit";
import {
  deleteUserAccount,
  isTargetAdmin,
  setRole,
  setSuspended,
} from "@/lib/admin/userActions";

export const dynamic = "force-dynamic";

/**
 * Suspend, restore, change role, or delete an account.
 *
 * Two guards run on every path, and they are the reason this is not just a
 * thin wrapper over the Supabase admin API:
 *
 *  - **Never act on yourself.** An admin suspending or deleting their own
 *    account, or demoting themselves, locks the door from the inside.
 *  - **Never act on another admin.** Not a trust statement — it stops one
 *    compromised admin account quietly removing every other admin. Demote
 *    first, deliberately, then act.
 */

async function loadTarget(
  admin: NonNullable<Awaited<ReturnType<typeof getAdminContext>>>["admin"],
  id: string,
) {
  if (!admin) return null;
  const { data, error } = await admin.auth.admin.getUserById(id);
  if (error || !data?.user) return null;
  return data.user;
}

export async function PATCH(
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

  if (id === context.user.id) {
    return NextResponse.json(
      { error: "You cannot change your own account from here." },
      { status: 400 },
    );
  }

  const target = await loadTarget(context.admin, id);
  if (!target) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  const targetIsAdmin = await isTargetAdmin(
    context.admin,
    target.id,
    target.email,
  );

  if (action === "suspend" || action === "restore") {
    if (targetIsAdmin && action === "suspend") {
      return NextResponse.json(
        { error: "Demote this admin before suspending them." },
        { status: 400 },
      );
    }

    const result = await setSuspended(
      context.admin,
      target.id,
      action === "suspend",
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.detail ?? "That did not work." },
        { status: 500 },
      );
    }

    await recordAudit(context, "user_suspend", {
      targetType: "user",
      targetId: target.id,
      detail: { email: target.email, action },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "set_role") {
    const role = body.role === "admin" ? "admin" : "user";
    const result = await setRole(context.admin, target.id, role);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.detail ?? "That did not work." },
        { status: 500 },
      );
    }

    await recordAudit(context, "user_role_change", {
      targetType: "user",
      targetId: target.id,
      detail: { email: target.email, to: role },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

/**
 * DELETE — remove the account and everything belonging to it.
 *
 * Requires `?confirm=<email>` matching the account. Not security (the caller
 * is already an admin) but a guard against the wrong row: this is
 * irreversible, and a misclick on a table of similar-looking rows is the
 * realistic failure mode.
 */
export async function DELETE(
  request: NextRequest,
  routeContext: { params: Promise<{ id: string }> },
) {
  const { id } = await routeContext.params;

  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  if (id === context.user.id) {
    return NextResponse.json(
      { error: "You cannot delete your own account from here." },
      { status: 400 },
    );
  }

  const target = await loadTarget(context.admin, id);
  if (!target) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (await isTargetAdmin(context.admin, target.id, target.email)) {
    return NextResponse.json(
      { error: "Demote this admin before deleting the account." },
      { status: 400 },
    );
  }

  const confirm = request.nextUrl.searchParams.get("confirm");
  if (!confirm || confirm.toLowerCase() !== (target.email ?? "").toLowerCase()) {
    return NextResponse.json(
      { error: "Confirmation did not match the account's email address." },
      { status: 400 },
    );
  }

  // Audited before the deletion, not after: if the delete succeeds and the
  // log write then fails, there would be no record of who did it.
  await recordAudit(context, "user_delete", {
    targetType: "user",
    targetId: target.id,
    detail: { email: target.email },
  });

  const result = await deleteUserAccount(context.admin, target.id);
  if (!result.ok) {
    return NextResponse.json(
      {
        error:
          result.reason === "storage-failed"
            ? `Their stored files could not be deleted, so nothing was removed: ${result.detail ?? "unknown error"}`
            : (result.detail ?? "That did not work."),
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    storageRemoved: result.data?.storageRemoved ?? 0,
  });
}
