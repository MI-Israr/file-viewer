import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CHAT_RETENTION_DAYS } from "@/lib/support/config";

export const dynamic = "force-dynamic";

/**
 * POST /api/support/purge
 *
 * Deletes stored conversations older than the retention window. Called by a
 * cron job on the VPS rather than pg_cron, so retention is visible in this
 * repository instead of hidden in database settings:
 *
 *   0 4 * * *  curl -fsS -X POST -H "x-cron-secret: $CRON_SECRET" \
 *                https://fileviewerhub.com/api/support/purge
 *
 * Protected by a shared secret because it destroys data. With CRON_SECRET
 * unset the route refuses outright rather than defaulting to open.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET ?? "";
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503 },
    );
  }
  if (request.headers.get("x-cron-secret") !== secret) {
    return NextResponse.json({ error: "Not found" }, { status: 403 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const { data, error } = await admin.rpc("purge_old_support_chats", {
    p_days: CHAT_RETENTION_DAYS,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, deleted: data ?? 0, days: CHAT_RETENTION_DAYS });
}
