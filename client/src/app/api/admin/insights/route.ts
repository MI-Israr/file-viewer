import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/insights?days=30
 *
 * Everything that comes from the events pipeline. One endpoint rather than
 * seven, because the dashboard shows them on one screen and seven sequential
 * round trips to Supabase would dominate the page load.
 *
 * Each aggregate fails independently: `pending` tells the UI which ones need
 * schema-events.sql applying, so a partly migrated deployment shows a clear
 * instruction instead of an empty table that reads as "no activity".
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

  const days = Math.min(
    Math.max(Number(request.nextUrl.searchParams.get("days")) || 30, 1),
    365,
  );

  const [viewers, errors, clicks, searches, blogs, browsers, funnel] =
    await Promise.all([
      context.admin.rpc("admin_viewer_stats", { p_days: days, p_limit: 40 }),
      context.admin.rpc("admin_error_log", { p_days: days, p_limit: 60 }),
      context.admin.rpc("admin_click_stats", { p_days: days }),
      context.admin.rpc("admin_search_stats", { p_days: days }),
      context.admin.rpc("admin_blog_stats", { p_days: days }),
      context.admin.rpc("admin_browser_stats", { p_days: days }),
      context.admin.rpc("admin_funnel", { p_days: days }),
    ]);

  const anyMissing = [viewers, errors, clicks, searches, blogs, browsers, funnel]
    .some((result) => Boolean(result.error));

  return NextResponse.json({
    days,
    viewers: viewers.data ?? [],
    errors: errors.data ?? [],
    clicks: clicks.data ?? [],
    searches: searches.data ?? [],
    blogs: blogs.data ?? [],
    browsers: browsers.data ?? [],
    funnel: funnel.error ? null : funnel.data,
    // Surfaced so the UI can tell "migration not applied" from "no data".
    migrationPending: anyMissing,
  });
}
