import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

/** GET /api/admin/audit — who did what. */
export async function GET(request: NextRequest) {
  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const limit = Math.min(
    Math.max(Number(request.nextUrl.searchParams.get("limit")) || 100, 1),
    500,
  );

  const { data, error } = await context.admin
    .from("admin_audit_log")
    .select("id, admin_email, action, target_type, target_id, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ entries: [], migrationPending: true });
  }

  return NextResponse.json({ entries: data ?? [] });
}
