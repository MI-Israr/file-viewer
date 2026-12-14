"use client";

import { useCallback, useEffect, useState } from "react";
import { MdRefresh } from "react-icons/md";

/**
 * Who did what.
 *
 * Read-only, and the table grants nobody UPDATE or DELETE: an audit log that
 * can be edited is not an audit log. `via` records whether the admin
 * qualified through their role or the break-glass env allowlist, which is
 * worth knowing after the fact.
 */

interface Entry {
  id: number;
  admin_email: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  detail: Record<string, unknown> | null;
  created_at: string;
}

const ACTION_LABEL: Record<string, string> = {
  ticket_reply: "replied to a ticket",
  ticket_status: "changed a ticket status",
  ticket_note: "left a ticket note",
  feedback_status: "changed feedback status",
  feedback_note: "left a feedback note",
  user_role_change: "changed a user role",
  user_suspend: "suspended or restored an account",
  user_delete: "deleted an account",
  user_impersonate: "signed in as a user",
  alert_resolve: "marked an alert handled",
  export: "exported data",
};

export default function AuditLog() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/audit", { cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      setPending(Boolean(body.migrationPending));
      setEntries(body.entries ?? []);
    } catch {
      // Panel stays empty.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
          Admin activity
        </h2>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-container cursor-pointer bg-transparent"
        >
          <MdRefresh className="text-sm" />
          Refresh
        </button>
      </div>

      {pending ? (
        <p className="text-sm text-on-surface-variant">
          Run <span className="font-mono">supabase/schema-admin.sql</span> to
          enable the audit log.
        </p>
      ) : loading && entries.length === 0 ? (
        <p className="text-sm text-on-surface-variant">Loading...</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-on-surface-variant">
          Nothing recorded yet. Entries appear as admins act.
        </p>
      ) : (
        <ul className="space-y-1 list-none p-0 m-0 max-h-96 overflow-y-auto custom-scrollbar">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-baseline gap-x-2 text-xs py-1 border-b border-outline-variant/15"
            >
              <span className="text-on-surface-variant whitespace-nowrap">
                {new Date(entry.created_at).toLocaleString()}
              </span>
              <span className="font-semibold text-on-surface">
                {entry.admin_email ?? "unknown"}
              </span>
              <span className="text-on-surface-variant">
                {ACTION_LABEL[entry.action] ?? entry.action}
              </span>
              {entry.target_id && (
                <span className="font-mono text-on-surface-variant">
                  {entry.target_type}:{String(entry.target_id).slice(0, 8)}
                </span>
              )}
              {entry.detail?.via === "allowlist" && (
                <span className="px-1.5 py-0.5 rounded-full bg-tertiary/15 text-[10px] font-bold">
                  via ADMIN_EMAILS
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
