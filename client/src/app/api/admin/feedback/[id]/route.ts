import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import { recordAudit } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";

const STATUSES = ["new", "reviewing", "planned", "done", "declined"];

/** PATCH /api/admin/feedback/:id — triage a backlog item. */
export async function PATCH(
  request: NextRequest,
  routeContext: { params: Promise<{ id: string }> },
) {
  const { id } = await routeContext.params;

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

  const { data: existing } = await context.admin
    .from("feedback")
    .select("id, status")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.status === "string") {
    if (!STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    updates.status = body.status;
  }
  if (typeof body.adminNote === "string") {
    updates.admin_note = body.adminNote.slice(0, 4000);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const { error } = await context.admin
    .from("feedback")
    .update(updates)
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (updates.status) {
    await recordAudit(context, "feedback_status", {
      targetType: "feedback",
      targetId: id,
      detail: { from: existing.status, to: updates.status },
    });
  }
  if (updates.admin_note !== undefined) {
    await recordAudit(context, "feedback_note", {
      targetType: "feedback",
      targetId: id,
    });
  }

  return NextResponse.json({ ok: true });
}
