import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  FILE_RECORD_COLUMNS,
  toFileRecord,
  type FileRecordRow,
} from "@/lib/account/types";
import { getViewerById } from "@/config/viewerRegistry";

export const dynamic = "force-dynamic";

/** Filenames can be long and are user-controlled; keep them bounded. */
const MAX_FILENAME_LENGTH = 255;

function sanitizeFilename(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  // Strip control characters and any path component a crafted name may carry.
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/^.*[\/]/, "")
    .trim();
  if (!cleaned) return null;
  return cleaned.slice(0, MAX_FILENAME_LENGTH);
}

/**
 * GET /api/history?scope=recent|saved&limit=50
 * Lists the caller's own file records.
 */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ records: [] });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const scope = searchParams.get("scope") === "saved" ? "saved" : "recent";
  const limit = Math.min(
    Math.max(Number(searchParams.get("limit")) || 50, 1),
    200,
  );

  let query = supabase
    .from("file_records")
    .select(FILE_RECORD_COLUMNS)
    .eq("user_id", user.id)
    .order("viewed_at", { ascending: false })
    .limit(limit);

  if (scope === "saved") query = query.eq("is_saved", true);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    records: ((data ?? []) as unknown as FileRecordRow[]).map(toFileRecord),
  });
}

/**
 * POST /api/history
 * Records that the caller opened a file. Metadata only — no file contents
 * are accepted by this endpoint. Honours the user's keep_history setting.
 */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ record: null });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const filename = sanitizeFilename(body.filename);
  if (!filename) {
    return NextResponse.json({ error: "filename is required" }, { status: 400 });
  }

  // The viewer must exist in the registry — this is what the account page
  // links back to, so an arbitrary string would produce a dead link.
  const viewerId = typeof body.viewerId === "string" ? body.viewerId : "";
  const viewer = getViewerById(viewerId);
  if (!viewer) {
    return NextResponse.json({ error: "Unknown viewer" }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("keep_history")
    .eq("id", user.id)
    .maybeSingle();

  // Opted out of history: acknowledge without writing anything.
  if (profile && profile.keep_history === false) {
    return NextResponse.json({ record: null, skipped: "history-disabled" });
  }

  const sizeBytes = Number(body.sizeBytes);
  const extension =
    typeof body.extension === "string"
      ? body.extension.replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase()
      : (filename.split(".").pop() || "").toLowerCase().slice(0, 12);

  const { data, error } = await supabase
    .from("file_records")
    .insert({
      user_id: user.id,
      filename,
      extension: extension || null,
      mime_type:
        typeof body.mimeType === "string" ? body.mimeType.slice(0, 128) : null,
      size_bytes: Number.isFinite(sizeBytes) && sizeBytes >= 0 ? sizeBytes : 0,
      viewer_id: viewer.id,
      viewer_slug: viewer.slug,
    })
    .select(FILE_RECORD_COLUMNS)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    record: toFileRecord(data as unknown as FileRecordRow),
  });
}

/**
 * DELETE /api/history — clears the caller's entire history.
 * Saved files are kept unless `?includeSaved=1` is passed.
 */
export async function DELETE(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: true });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const includeSaved = request.nextUrl.searchParams.get("includeSaved") === "1";

  let query = supabase.from("file_records").delete().eq("user_id", user.id);
  if (!includeSaved) query = query.eq("is_saved", false);

  const { error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
