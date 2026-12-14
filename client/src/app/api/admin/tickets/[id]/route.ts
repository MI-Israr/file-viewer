import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

const STATUSES = ["open", "in_progress", "waiting", "resolved"];

/**
 * PATCH /api/admin/tickets/:id
 *
 * Reply, change status, or leave an internal note.
 *
 * A reply sets unread_for_customer so the widget shows a badge the next time
 * the visitor opens it. That counter is the only mechanism by which an
 * anonymous visitor learns they got an answer, since no email is sent.
 */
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

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { data: ticket } = await context.admin
    .from("support_tickets")
    .select("id, replies, unread_for_customer, status")
    .eq("id", id)
    .maybeSingle();

  if (!ticket) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.status === "string") {
    if (!STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    updates.status = body.status;
  }

  if (typeof body.internalNote === "string") {
    updates.internal_note = body.internalNote.slice(0, 4000);
  }

  if (typeof body.reply === "string" && body.reply.trim()) {
    const reply = body.reply.trim().slice(0, 4000);
    updates.replies = [
      ...((ticket.replies as unknown[]) ?? []),
      {
        from: "admin",
        content: reply,
        at: new Date().toISOString(),
        by: context.user.email ?? "admin",
      },
    ];
    updates.unread_for_customer = (ticket.unread_for_customer ?? 0) + 1;
    // Replying to an open ticket means it is being handled.
    if (!updates.status && ticket.status === "open") {
      updates.status = "in_progress";
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const { error } = await context.admin
    .from("support_tickets")
    .update(updates)
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
