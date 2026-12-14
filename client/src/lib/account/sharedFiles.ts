import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SAVED_FILES_BUCKET } from "@/lib/supabase/config";
import { verifySharePassword } from "@/lib/account/shareTokens";

/** How long a generated download/preview URL stays valid. */
const SIGNED_URL_TTL_SECONDS = 300;

export type SharedFileFailure =
  | "not-found"
  | "expired"
  | "password-required"
  | "wrong-password"
  | "embedding-disabled"
  | "unavailable";

export interface SharedFileMeta {
  id: string;
  filename: string;
  extension: string | null;
  mimeType: string | null;
  sizeBytes: number;
  viewerId: string;
  viewerSlug: string;
  requiresPassword: boolean;
  embedEnabled: boolean;
}

export type SharedFileResult =
  | { ok: true; meta: SharedFileMeta; url: string }
  | { ok: false; reason: SharedFileFailure; meta?: SharedFileMeta };

interface ResolveOptions {
  /** Password supplied by the visitor, when the share is protected. */
  password?: string | null;
  /** True when resolving for an <iframe> embed rather than a share page. */
  forEmbed?: boolean;
}

/**
 * SERVER ONLY. Never import this module from a Client Component - it uses
 * the service-role key.
 *
 * Resolve a share token to a short-lived signed URL for the stored file.
 *
 * Runs with the service role because the visitor has no session of their
 * own, so every gate — visibility, expiry, password, embed flag — is
 * enforced here explicitly. Callers must treat a non-ok result as a refusal
 * and must never fall back to serving the object another way.
 */
export async function resolveSharedFile(
  token: string,
  options: ResolveOptions = {},
): Promise<SharedFileResult> {
  const admin = getSupabaseAdminClient();
  if (!admin || !token) return { ok: false, reason: "unavailable" };

  const { data: row } = await admin
    .from("file_records")
    .select(
      "id, filename, extension, mime_type, size_bytes, viewer_id, viewer_slug, storage_path, share_token, share_visibility, share_password_hash, embed_enabled, share_expires_at",
    )
    .eq("share_token", token)
    .maybeSingle();

  if (!row || row.share_visibility === "private" || !row.storage_path) {
    return { ok: false, reason: "not-found" };
  }

  const meta: SharedFileMeta = {
    id: row.id,
    filename: row.filename,
    extension: row.extension,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes) || 0,
    viewerId: row.viewer_id,
    viewerSlug: row.viewer_slug,
    requiresPassword: Boolean(row.share_password_hash),
    embedEnabled: row.embed_enabled,
  };

  if (row.share_expires_at && Date.parse(row.share_expires_at) < Date.now()) {
    return { ok: false, reason: "expired", meta };
  }

  if (options.forEmbed && !row.embed_enabled) {
    return { ok: false, reason: "embedding-disabled", meta };
  }

  if (row.share_password_hash) {
    if (!options.password) {
      return { ok: false, reason: "password-required", meta };
    }
    const valid = await verifySharePassword(
      options.password,
      row.share_password_hash,
    );
    if (!valid) return { ok: false, reason: "wrong-password", meta };
  }

  const { data: signed, error } = await admin.storage
    .from(SAVED_FILES_BUCKET)
    .createSignedUrl(row.storage_path, SIGNED_URL_TTL_SECONDS);

  if (error || !signed?.signedUrl) {
    return { ok: false, reason: "unavailable", meta };
  }

  return { ok: true, meta, url: signed.signedUrl };
}

/** Increment the view counter for a shared file. Best effort. */
export async function bumpSharedFileViews(id: string): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  try {
    const { data } = await admin
      .from("file_records")
      .select("view_count")
      .eq("id", id)
      .maybeSingle();
    await admin
      .from("file_records")
      .update({ view_count: (Number(data?.view_count) || 0) + 1 })
      .eq("id", id);
  } catch {
    // Counting views is never worth failing a page render over.
  }
}
