/**
 * Central Supabase environment access.
 *
 * FileViewerHub runs entirely without Supabase when the environment is not
 * configured: every account feature degrades to a no-op and the public,
 * privacy-first viewers keep working exactly as before. Nothing in this
 * module may throw at import time — it is pulled into the root layout tree.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

/**
 * The client-side key.
 *
 * Supabase replaced the legacy `anon` JWT with a publishable key
 * (`sb_publishable_...`); the two are interchangeable at the client, and the
 * legacy keys are deprecated at the end of 2026. Both variable names are
 * accepted so an existing deployment keeps working after the key is swapped.
 *
 * These references must stay as full literal `process.env.X` expressions —
 * Next.js inlines NEXT_PUBLIC_ vars into the browser bundle by textual
 * substitution, so a computed lookup would resolve to undefined at runtime.
 */
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

/** Bucket that holds opt-in uploaded files. Private; access is via RLS. */
export const SAVED_FILES_BUCKET = "saved-files";

/**
 * Per-file cap for opt-in uploads (25MB). Deliberately small: the product is
 * a local-first viewer, and uploads exist only as a convenience.
 */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/** Total storage a single account may consume across all uploads (250MB). */
export const MAX_ACCOUNT_STORAGE_BYTES = 250 * 1024 * 1024;

/** True when both public Supabase variables are present and non-empty. */
export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}
