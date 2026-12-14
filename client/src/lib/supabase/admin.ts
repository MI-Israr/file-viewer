import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/**
 * Service-role Supabase client. SERVER ONLY — never import from a Client
 * Component. Used exclusively to serve publicly shared / embedded files,
 * where the viewer has no session of their own but the share token has
 * already been validated by the caller.
 *
 * Returns null when the service-role key is not configured, in which case
 * public embeds of uploaded files are simply unavailable.
 */
let adminClient: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient | null {
  // Supabase's secret key (`sb_secret_...`) supersedes the legacy
  // service_role JWT; either works here.
  const serviceKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "";
  if (!SUPABASE_URL || !serviceKey) return null;
  if (!adminClient) {
    adminClient = createClient(SUPABASE_URL, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}
