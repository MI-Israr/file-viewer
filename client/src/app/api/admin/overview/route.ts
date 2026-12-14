import { NextResponse } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/overview
 *
 * Aggregates for the dashboard. Everything here comes from tables this app
 * already owns; the counters that need an events pipeline (anonymous viewer
 * opens, clicks, searches, blog reads) are deliberately absent rather than
 * reported as zero, which would read as "nobody uses it".
 */
export async function GET() {
  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json(
      { error: "SUPABASE_SECRET_KEY is not configured, so aggregates cannot be read." },
      { status: 503 },
    );
  }

  const [overview, topViewers] = await Promise.all([
    context.admin.rpc("admin_overview"),
    context.admin.rpc("admin_top_viewers", { p_limit: 15 }),
  ]);

  if (overview.error) {
    return NextResponse.json({ error: overview.error.message }, { status: 500 });
  }

  return NextResponse.json({
    overview: overview.data,
    topViewers: topViewers.data ?? [],
    viaAllowlist: context.via === "allowlist",
  });
}
