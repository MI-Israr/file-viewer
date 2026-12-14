import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  MAX_ACCOUNT_STORAGE_BYTES,
  MAX_UPLOAD_BYTES,
  SAVED_FILES_BUCKET,
} from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

/**
 * Reduce a filename to something safe to use as a storage object segment.
 * The display name always comes from the database row, so mangling here
 * costs the user nothing.
 */
function toStorageSafeName(filename: string): string {
  const cleaned = filename
    .replace(/^.*[\/]/, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 120);
  return cleaned || "file";
}

/**
 * POST /api/files/upload-url  { recordId }
 *
 * Issues a short-lived signed upload URL for an opt-in upload. Going through
 * the server (rather than letting the browser write to storage directly) is
 * what makes the per-file and per-account quotas enforceable.
 */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Accounts unavailable" }, { status: 503 });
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

  const recordId = typeof body.recordId === "string" ? body.recordId : "";
  if (!recordId) {
    return NextResponse.json({ error: "recordId is required" }, { status: 400 });
  }

  const { data: record } = await supabase
    .from("file_records")
    .select("id, filename, size_bytes, storage_path")
    .eq("id", recordId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (record.storage_path) {
    return NextResponse.json(
      { error: "This file is already saved to your account." },
      { status: 409 },
    );
  }

  const sizeBytes = Number(record.size_bytes) || 0;
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        error: `Files up to ${Math.floor(MAX_UPLOAD_BYTES / 1024 / 1024)}MB can be saved to your account. This file stays on your device.`,
      },
      { status: 413 },
    );
  }

  const { data: usedBytes } = await supabase.rpc("account_storage_used", {
    p_user: user.id,
  });
  const used = Number(usedBytes) || 0;

  if (used + sizeBytes > MAX_ACCOUNT_STORAGE_BYTES) {
    return NextResponse.json(
      {
        error:
          "Your account storage is full. Remove a saved file to upload another.",
        usedBytes: used,
        limitBytes: MAX_ACCOUNT_STORAGE_BYTES,
      },
      { status: 507 },
    );
  }

  // First path segment must be the user id — the storage RLS policies key
  // ownership off it.
  const path = `${user.id}/${record.id}/${toStorageSafeName(record.filename)}`;

  const { data, error } = await supabase.storage
    .from(SAVED_FILES_BUCKET)
    .createSignedUploadUrl(path, { upsert: true });

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Could not start the upload." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    path: data.path,
    token: data.token,
    bucket: SAVED_FILES_BUCKET,
  });
}
