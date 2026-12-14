import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import { recordAudit } from "@/lib/admin/audit";
import { isAlertChannelConfigured, syncAlerts } from "@/lib/admin/alerts";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/alerts
 *
 * Evaluates the conditions and returns what is currently open. Evaluating on
 * read means the dashboard is never stale, and the cron job exists only to
 * notify when nobody is looking at it.
 */
export async function GET() {
  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  try {
    // No notification on a dashboard load: opening the page must not post to
    // the team channel.
    await syncAlerts(context.admin, { notify: false });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Could not evaluate alerts.",
        migrationPending: true,
      },
      { status: 200 },
    );
  }

  const { data: open } = await context.admin
    .from("alert_events")
    .select("id, rule, severity, message, detail, fired_at, notified")
    .is("resolved_at", null)
    .order("fired_at", { ascending: false })
    .limit(100);

  const { data: recent } = await context.admin
    .from("alert_events")
    .select("id, rule, severity, message, fired_at, resolved_at")
    .not("resolved_at", "is", null)
    .order("resolved_at", { ascending: false })
    .limit(25);

  return NextResponse.json({
    open: open ?? [],
    recentlyResolved: recent ?? [],
    channelConfigured: isAlertChannelConfigured(),
  });
}

/** POST /api/admin/alerts — manually resolve one, when it is dealt with. */
export async function POST(request: NextRequest) {
  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const id = Number(body.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const { error } = await context.admin
    .from("alert_events")
    .update({ resolved_at: new Date().toISOString() })
    .eq("id", id)
    .is("resolved_at", null);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAudit(context, "alert_resolve", {
    targetType: "alert",
    targetId: String(id),
  });

  /*
   * Note the honest limitation: resolving by hand only holds until the next
   * evaluation. If the underlying condition is still true it will fire
   * again, which is correct — an alert you can permanently dismiss while the
   * problem persists is a way to lose the problem.
   */
  return NextResponse.json({ ok: true });
}
