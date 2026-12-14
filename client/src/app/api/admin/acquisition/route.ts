import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import {
  fetchSearchConsole,
  fetchTrafficSources,
  googleStatus,
} from "@/lib/admin/google";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/acquisition?days=30
 *
 * Traffic sources (GA4) and search performance (Search Console).
 *
 * Both come from Google rather than from our own events, deliberately:
 * referrer and campaign attribution is a hard problem GA has already solved,
 * and Search Console data does not exist anywhere else at all. Reconstructing
 * either badly would produce numbers nobody should trust.
 */
export async function GET(request: NextRequest) {
  const context = await getAdminContext();
  if (!context) return forbidden();

  const days = Math.min(
    Math.max(Number(request.nextUrl.searchParams.get("days")) || 30, 1),
    365,
  );

  const [traffic, seo] = await Promise.all([
    fetchTrafficSources(days),
    // Search Console's own window is 28 days by convention.
    fetchSearchConsole(Math.min(days, 90)),
  ]);

  return NextResponse.json({
    days,
    status: googleStatus(),
    traffic: traffic.ok ? traffic.data : null,
    trafficError: traffic.ok ? null : traffic.reason,
    trafficDetail: traffic.ok ? null : (traffic.detail ?? null),
    seo: seo.ok ? seo.data : null,
    seoError: seo.ok ? null : seo.reason,
    seoDetail: seo.ok ? null : (seo.detail ?? null),
  });
}
