/**
 * Who counts as an admin.
 *
 * Two mechanisms, deliberately:
 *
 *  1. `profiles.role = 'admin'` — the normal path. Auditable, changeable from
 *     the Supabase dashboard without a deploy, and enforced by RLS for any
 *     direct table access from the browser.
 *  2. `ADMIN_EMAILS` — a server-side allowlist, as a bootstrap and
 *     break-glass path. A brand-new database has no admin, so without this
 *     there would be no way to promote the first one from inside the app; and
 *     if a role is ever removed by accident it avoids being locked out.
 *
 * The database cannot see the allowlist, so admin API routes verify the
 * caller here and then read through the service-role client. That is why
 * `requireAdmin` returns the client to use rather than leaving the caller to
 * pick one.
 */

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** Emails always treated as admin, regardless of their profile row. */
function allowlistedEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowlistedAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  return allowlistedEmails().includes(email.toLowerCase());
}

export interface AdminContext {
  user: User;
  /** How this caller qualified, for the audit log. */
  via: "role" | "allowlist";
  /**
   * Service-role client, for reading across all users' rows.
   * Null when SUPABASE_SECRET_KEY is not configured, in which case
   * aggregate admin screens cannot work.
   */
  admin: SupabaseClient | null;
}

/**
 * Resolve the current request's admin context, or null when the caller is
 * not an admin. Never throws.
 */
export async function getAdminContext(): Promise<AdminContext | null> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  if (isAllowlistedAdmin(user.email)) {
    return { user, via: "allowlist", admin: getSupabaseAdminClient() };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "admin") {
    return { user, via: "role", admin: getSupabaseAdminClient() };
  }

  return null;
}

/** True when at least one admin mechanism is configured at all. */
export function isAdminConfigured(): boolean {
  return allowlistedEmails().length > 0 || Boolean(process.env.SUPABASE_SECRET_KEY);
}

/** 403 for a non-admin caller, with no hint about what exists. */
export function forbidden() {
  return new Response(JSON.stringify({ error: "Not found" }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  });
}
