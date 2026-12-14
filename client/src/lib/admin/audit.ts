import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminContext } from "./auth";

/**
 * Record what an admin did.
 *
 * Append-only, and written through the service role because the table grants
 * nobody INSERT from the browser — an audit log an admin can forge is not
 * one. The admin's email is denormalised alongside the id so the entry still
 * reads correctly after an account is deleted or an address changes.
 *
 * Failures are swallowed deliberately. An audit write that fails must not
 * roll back the action it was describing: losing the log entry is bad,
 * leaving the admin unable to reply to a ticket is worse. If that trade ever
 * needs reversing, it should be a considered change, not a surprise.
 */
export type AuditAction =
  | "ticket_reply"
  | "ticket_status"
  | "ticket_note"
  | "feedback_status"
  | "feedback_note"
  | "user_role_change"
  | "user_impersonate"
  | "user_suspend"
  | "user_delete"
  | "alert_resolve"
  | "export";

export async function recordAudit(
  context: AdminContext,
  action: AuditAction,
  options: {
    targetType?: string;
    targetId?: string;
    detail?: Record<string, unknown>;
  } = {},
): Promise<void> {
  const client: SupabaseClient | null = context.admin;
  if (!client) return;

  try {
    await client.from("admin_audit_log").insert({
      admin_id: context.user.id,
      admin_email: context.user.email ?? null,
      action,
      target_type: options.targetType ?? null,
      target_id: options.targetId ?? null,
      detail: {
        ...options.detail,
        // Worth knowing whether an action came from a real role or the
        // break-glass env allowlist.
        via: context.via,
      },
    });
  } catch {
    // See the note above: never let logging break the action.
  }
}
