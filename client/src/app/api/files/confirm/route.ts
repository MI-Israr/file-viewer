import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { SAVED_FILES_BUCKET } from "@/lib/supabase/config";
import {
  FILE_RECORD_COLUMNS,
  toFileRecord,
  type FileRecordRow,
} from "@/lib/account/types";

export const dynamic = "force-dynamic";

/**
 * POST /api/files/confirm  { recordId }
 *
 * Called after the browser finishes writing to the signed upload URL. The
 * object is verified to exist before the record is marked as uploaded, so a
 * failed or abandoned upload never shows up as "saved to your account".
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
  const path = typeof body.path === "string" ? body.path : "";
  if (!recordId || !path) {
    return NextResponse.json(
      { error: "recordId and path are required" },
      { status: 400 },
    );
  }

  // The client supplies the path, so re-derive the owner from it and refuse
  // anything that does not sit under this user's prefix.
  if (!path.startsWith(`${user.id}/${recordId}/`)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const lastSlash = path.lastIndexOf("/");
  const { data: listed, error: listError } = await supabase.storage
    .from(SAVED_FILES_BUCKET)
    .list(path.slice(0, lastSlash), { search: path.slice(lastSlash + 1) });

  if (listError || !listed || listed.length === 0) {
    return NextResponse.json(
      { error: "The upload did not complete. Nothing was saved." },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("file_records")
    .update({
      storage_path: path,
      uploaded_at: new Date().toISOString(),
      is_saved: true,
    })
    .eq("id", recordId)
    .eq("user_id", user.id)
    .select(FILE_RECORD_COLUMNS)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    record: toFileRecord(data as unknown as FileRecordRow),
  });
}
