import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getViewerByRoutingExtension } from "@/config/viewerRegistry";
import { clientIp, rateLimit } from "@/lib/support/rateLimit";

export const dynamic = "force-dynamic";

/**
 * POST /api/format-requests
 *
 * Records that someone tried to open a format FileViewerHub cannot handle.
 *
 * This is the one piece of anonymous telemetry worth having before a general
 * events pipeline exists, because it answers a question nothing else can:
 * which viewer to build next. A visitor dropping a .ods file is a feature
 * request nobody had to write down.
 *
 * What is stored: the extension, a coarse size bucket, and where they hit the
 * wall. Explicitly NOT stored: the filename, the user id, the IP, or anything
 * session-shaped. The IP is used for rate limiting and then discarded. The
 * aggregate is just as useful for deciding what to build, and this way the
 * privacy policy's guarantee to anonymous visitors holds without an asterisk.
 */

const SOURCES = new Set(["chat", "dropzone", "nav", "unknown"]);

/** Coarse enough that it can never help identify a particular file. */
function sizeBucket(bytes: unknown): string {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return "unknown";
  if (size < 1024 * 1024) return "under 1MB";
  if (size < 10 * 1024 * 1024) return "1-10MB";
  if (size < 100 * 1024 * 1024) return "10-100MB";
  return "over 100MB";
}

export async function POST(request: NextRequest) {
  // Generous for a person, useless as a way to flood the table.
  const limit = rateLimit(`formats:${clientIp(request)}`, 60_000, 20);
  if (!limit.ok) {
    // Silently accepted rather than a 429: this is fire-and-forget
    // telemetry, and the client must never surface an error for it.
    return NextResponse.json({ ok: true });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: true });
  }

  const raw = typeof body.extension === "string" ? body.extension : "";
  const extension = raw
    .replace(/^\./, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase()
    .slice(0, 12);

  // No extension means nothing actionable to aggregate.
  if (!extension) return NextResponse.json({ ok: true });

  /*
   * Drop anything already supported.
   *
   * Without this the table fills with formats that work fine — a visitor
   * whose .csv failed for some other reason, or a race against a viewer
   * added since the page loaded — and the top of the list stops meaning
   * "build this next".
   */
  if (getViewerByRoutingExtension(extension)) {
    return NextResponse.json({ ok: true, skipped: "already-supported" });
  }

  const source =
    typeof body.source === "string" && SOURCES.has(body.source)
      ? body.source
      : "unknown";

  const admin = getSupabaseAdminClient();
  if (!admin) return NextResponse.json({ ok: true });

  // Failures are swallowed: a telemetry write must never affect the visitor.
  await admin
    .from("format_requests")
    .insert({ extension, size_bucket: sizeBucket(body.sizeBytes), source })
    .then(
      () => undefined,
      () => undefined,
    );

  return NextResponse.json({ ok: true });
}
