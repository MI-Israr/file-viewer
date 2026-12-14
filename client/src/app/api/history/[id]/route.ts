import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { SAVED_FILES_BUCKET } from "@/lib/supabase/config";
import {
  FILE_RECORD_COLUMNS,
  toFileRecord,
  type FileRecordRow,
  type ShareVisibility,
} from "@/lib/account/types";
import {
  generateShareToken,
  hashSharePassword,
} from "@/lib/account/shareTokens";

export const dynamic = "force-dynamic";

const VISIBILITIES: ShareVisibility[] = ["private", "unlisted", "public"];

/**
 * PATCH /api/history/:id
 * Updates save state and share/embed settings for one of the caller's
 * records. RLS restricts every statement to the caller's own rows; the
 * explicit user_id filter is a second layer, not the only one.
 */
export async function PATCH(
  request: NextRequest,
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

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from("file_records")
    .select("id, share_token, storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.isSaved === "boolean") updates.is_saved = body.isSaved;
  if (typeof body.localKey === "string" || body.localKey === null) {
    updates.local_key = body.localKey;
  }

  if (typeof body.shareVisibility === "string") {
    const visibility = body.shareVisibility as ShareVisibility;
    if (!VISIBILITIES.includes(visibility)) {
      return NextResponse.json(
        { error: "Invalid share visibility" },
        { status: 400 },
      );
    }
    updates.share_visibility = visibility;
    // A link can only be handed out once a token exists; mint it lazily so
    // private files never carry a guessable-but-live URL.
    if (visibility !== "private" && !existing.share_token) {
      updates.share_token = generateShareToken();
    }
    if (visibility === "private") {
      updates.embed_enabled = false;
    }
  }

  if (typeof body.embedEnabled === "boolean") {
    updates.embed_enabled = body.embedEnabled;
    if (body.embedEnabled && !existing.share_token && !updates.share_token) {
      updates.share_token = generateShareToken();
    }
  }

  if (body.password === null) {
    updates.share_password_hash = null;
  } else if (typeof body.password === "string" && body.password.length > 0) {
    if (body.password.length < 4) {
      return NextResponse.json(
        { error: "Share password must be at least 4 characters" },
        { status: 400 },
      );
    }
    updates.share_password_hash = await hashSharePassword(body.password);
  }

  if (body.shareExpiresAt === null) {
    updates.share_expires_at = null;
  } else if (typeof body.shareExpiresAt === "string") {
    const parsed = Date.parse(body.shareExpiresAt);
    if (Number.isNaN(parsed)) {
      return NextResponse.json({ error: "Invalid expiry" }, { status: 400 });
    }
    updates.share_expires_at = new Date(parsed).toISOString();
  }

  // Rotating the link invalidates every previously shared URL.
  if (body.rotateToken === true) {
    updates.share_token = generateShareToken();
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("file_records")
    .update(updates)
    .eq("id", id)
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

/**
 * DELETE /api/history/:id
 * Removes the record and, when the file was uploaded, its stored object.
 * The object is removed first so a failure can never orphan bytes that the
 * user believes they deleted.
 */
export async function DELETE(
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

  const { data: existing } = await supabase
    .from("file_records")
    .select("id, storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (existing.storage_path) {
    const { error: storageError } = await supabase.storage
      .from(SAVED_FILES_BUCKET)
      .remove([existing.storage_path]);
    if (storageError) {
      return NextResponse.json(
        { error: "Could not delete the stored file. Nothing was removed." },
        { status: 500 },
      );
    }
  }

  const { error } = await supabase
    .from("file_records")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
