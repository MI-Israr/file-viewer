import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/support/rateLimit";
import {
  MAX_EVENTS_PER_REQUEST,
  clampRoute,
  clampString,
  normalizeEvent,
  parseUserAgent,
} from "@/lib/analytics/ingest";

export const dynamic = "force-dynamic";

/**
 * POST /api/events — the ingest endpoint for FileViewerHub's own telemetry.
 *
 * Every field is validated and clamped here rather than trusted, because
 * this is a public endpoint that writes to a table. An unknown event name is
 * dropped, not stored: without that the table becomes whatever any caller
 * feels like putting in it.
 *
 * The response is always 200, even when everything was rejected. Telemetry
 * is fire-and-forget and the client must never show an error for it.
 */

export async function POST(request: NextRequest) {
  // A person browsing generates a handful of batches a minute.
  const limit = rateLimit(`events:${clientIp(request)}`, 60_000, 30);
  if (!limit.ok) return NextResponse.json({ ok: true, dropped: "rate" });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: true });
  }

  const incoming = Array.isArray(body.events) ? body.events : [];
  if (incoming.length === 0) return NextResponse.json({ ok: true });

  const admin = getSupabaseAdminClient();
  if (!admin) return NextResponse.json({ ok: true });

  const sessionId = clampString(body.sessionId, 64);
  // Pathname only; a query string can carry anything.
  const route = clampRoute(body.route);
  const { browser, os, device } = parseUserAgent(
    request.headers.get("user-agent") ?? "",
  );

  /*
   * Attach the user only when a session cookie is present.
   *
   * This is what lets the funnel see a signup, and it is not new exposure:
   * a signed-in user's file history is already recorded and disclosed.
   * Anonymous visitors stay anonymous.
   */
  let userId: string | null = null;
  try {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id ?? null;
    }
  } catch {
    // An auth failure must not lose the events.
  }

  const rows = incoming
    .slice(0, MAX_EVENTS_PER_REQUEST)
    .map((entry) => {
      const normalized = normalizeEvent(entry);
      if (!normalized) return null;
      return {
        ...normalized,
        session_id: sessionId,
        user_id: userId,
        route,
        browser,
        os,
        device,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (rows.length === 0) return NextResponse.json({ ok: true, accepted: 0 });

  // Failures are swallowed: a telemetry write must never affect the visitor.
  await admin
    .from("events")
    .insert(rows)
    .then(
      () => undefined,
      () => undefined,
    );

  return NextResponse.json({ ok: true, accepted: rows.length });
}
