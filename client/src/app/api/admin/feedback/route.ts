import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

/** GET /api/admin/feedback?status=new&kind=bug — the feedback backlog. */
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
  const kind = searchParams.get("kind");

  let query = context.admin
    .from("feedback")
    .select(
      "id, kind, message, email, user_id, page_url, user_agent, extension, status, admin_note, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (status && status !== "all") {
    if (status === "outstanding") query = query.in("status", ["new", "reviewing"]);
    else query = query.eq("status", status);
  }
  if (kind && kind !== "all") query = query.eq("kind", kind);

  const [items, summary] = await Promise.all([
    query,
    context.admin.rpc("admin_feedback_summary"),
  ]);

  if (items.error) {
    return NextResponse.json({ error: items.error.message }, { status: 500 });
  }

  return NextResponse.json({
    items: (items.data ?? []).map((row) => ({
      id: row.id,
      kind: row.kind,
      message: row.message,
      email: row.email,
      signedIn: Boolean(row.user_id),
      pageUrl: row.page_url,
      userAgent: row.user_agent,
      extension: row.extension,
      status: row.status,
      adminNote: row.admin_note,
      createdAt: row.created_at,
    })),
    summary: summary.error ? null : summary.data,
    migrationPending: Boolean(items.error || summary.error),
  });
}
