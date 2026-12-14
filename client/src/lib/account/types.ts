/** Shared shapes for account history, saved files and sharing. */

export type ShareVisibility = "private" | "unlisted" | "public";

/** A file the user opened, as stored in public.file_records. */
export interface FileRecord {
  id: string;
  filename: string;
  extension: string | null;
  mimeType: string | null;
  sizeBytes: number;
  viewerId: string;
  viewerSlug: string;
  isSaved: boolean;
  /** IndexedDB key when a browser-local copy exists on some device. */
  localKey: string | null;
  /** Non-null only when the user opted in to uploading the bytes. */
  storagePath: string | null;
  uploadedAt: string | null;
  shareToken: string | null;
  shareVisibility: ShareVisibility;
  hasSharePassword: boolean;
  embedEnabled: boolean;
  shareExpiresAt: string | null;
  viewCount: number;
  viewedAt: string;
  createdAt: string;
}

/** The user's profile row. */
export interface AccountProfile {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  keepHistory: boolean;
  createdAt: string;
}

/** Payload sent when recording that a file was opened. */
export interface RecordViewInput {
  filename: string;
  sizeBytes: number;
  viewerId: string;
  viewerSlug: string;
  extension?: string | null;
  mimeType?: string | null;
}

/** Payload for updating share/embed settings on a record. */
export interface ShareSettingsInput {
  shareVisibility?: ShareVisibility;
  embedEnabled?: boolean;
  /** null clears the password; undefined leaves it unchanged. */
  password?: string | null;
  /** ISO string, or null to clear the expiry. */
  shareExpiresAt?: string | null;
}

/** Storage quota snapshot shown on the account page. */
export interface StorageUsage {
  usedBytes: number;
  limitBytes: number;
}

/** Raw database row shape (snake_case) as returned by PostgREST. */
export interface FileRecordRow {
  id: string;
  filename: string;
  extension: string | null;
  mime_type: string | null;
  size_bytes: number | string;
  viewer_id: string;
  viewer_slug: string;
  is_saved: boolean;
  local_key: string | null;
  storage_path: string | null;
  uploaded_at: string | null;
  share_token: string | null;
  share_visibility: ShareVisibility;
  share_password_hash: string | null;
  embed_enabled: boolean;
  share_expires_at: string | null;
  view_count: number;
  viewed_at: string;
  created_at: string;
}

/** Map a database row to the client-facing shape (never leaks the hash). */
export function toFileRecord(row: FileRecordRow): FileRecord {
  return {
    id: row.id,
    filename: row.filename,
    extension: row.extension,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes) || 0,
    viewerId: row.viewer_id,
    viewerSlug: row.viewer_slug,
    isSaved: row.is_saved,
    localKey: row.local_key,
    storagePath: row.storage_path,
    uploadedAt: row.uploaded_at,
    shareToken: row.share_token,
    shareVisibility: row.share_visibility,
    hasSharePassword: Boolean(row.share_password_hash),
    embedEnabled: row.embed_enabled,
    shareExpiresAt: row.share_expires_at,
    viewCount: row.view_count,
    viewedAt: row.viewed_at,
    createdAt: row.created_at,
  };
}

/**
 * Columns selected server-side. share_password_hash is included so the API
 * can derive hasSharePassword, and is stripped by toFileRecord before the
 * record is ever serialized to the browser. The browser never queries
 * file_records directly - all access goes through the /api/history routes.
 */
export const FILE_RECORD_COLUMNS =
  "id, filename, extension, mime_type, size_bytes, viewer_id, viewer_slug, is_saved, local_key, storage_path, uploaded_at, share_token, share_visibility, share_password_hash, embed_enabled, share_expires_at, view_count, viewed_at, created_at";
