import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/tickets?status=open&limit=50
 *
 * The support queue. Read through the service role because a ticket may
 * belong to an anonymous visitor with no user_id for RLS to match on.
 */
export async function GET(request: NextRequest) {
  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json(
      { error: "SUPABASE_SECRET_KEY is not configured." },
      { status: 503 },
    );
  }

  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status");
  const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 50, 1), 200);

  let query = context.admin
    .from("support_tickets")
    .select(
      "id, user_id, email, name, subject, message, transcript, page_url, account_summary, user_agent, status, replies, internal_note, unread_for_customer, created_at, updated_at",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (status && status !== "all") {
    if (status === "unresolved") query = query.neq("status", "resolved");
    else query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    tickets: (data ?? []).map((row) => ({
      id: row.id,
      email: row.email,
      name: row.name,
      subject: row.subject,
      message: row.message,
      transcript: row.transcript ?? [],
      pageUrl: row.page_url,
      accountSummary: row.account_summary,
      userAgent: row.user_agent,
      status: row.status,
      replies: row.replies ?? [],
      internalNote: row.internal_note,
      unreadForCustomer: row.unread_for_customer,
      signedIn: Boolean(row.user_id),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
  });
}
