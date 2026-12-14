import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { SAVED_FILES_BUCKET } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

/**
 * GET /api/files/:id/download
 * Returns a short-lived signed URL so the owner can re-open a file they
 * uploaded. Files that only exist in the browser have no storage_path and
 * are re-opened from IndexedDB on the device that saved them.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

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

  const { data: record } = await supabase
    .from("file_records")
    .select("id, filename, storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!record.storage_path) {
    return NextResponse.json(
      {
        error:
          "This file was kept on your device only. Open it on the device where you saved it.",
      },
      { status: 409 },
    );
  }

  const { data, error } = await supabase.storage
    .from(SAVED_FILES_BUCKET)
    .createSignedUrl(record.storage_path, 300, { download: record.filename });

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: error?.message ?? "Could not open the file." },
      { status: 500 },
    );
  }

  return NextResponse.json({ url: data.signedUrl, filename: record.filename });
}
