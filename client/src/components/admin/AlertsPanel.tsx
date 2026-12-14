"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MdNotificationsActive,
  MdCheckCircle,
  MdErrorOutline,
  MdWarningAmber,
  MdInfoOutline,
  MdRefresh,
} from "react-icons/md";

/**
 * Open alerts.
 *
 * Conditions are evaluated whenever this loads, so what is shown is current
 * rather than whatever the last cron run found. The cron job exists only to
 * notify when nobody is looking at the dashboard.
 */

interface Alert {
  id: number;
  rule: string;
  severity: "info" | "warning" | "critical";
  message: string;
  fired_at: string;
  notified: boolean;
}

interface Resolved {
  id: number;
  rule: string;
  severity: string;
  message: string;
  fired_at: string;
  resolved_at: string;
}

const ICON: Record<string, React.ReactNode> = {
  critical: <MdErrorOutline className="text-lg text-error" />,
  warning: <MdWarningAmber className="text-lg text-tertiary" />,
  info: <MdInfoOutline className="text-lg text-on-surface-variant" />,
};

function since(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const hours = Math.round((Date.now() - then) / 3_600_000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function AlertsPanel() {
  const [open, setOpen] = useState<Alert[]>([]);
  const [resolved, setResolved] = useState<Resolved[]>([]);
  const [channel, setChannel] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/alerts", { cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (body.migrationPending) {
        setPending(true);
        return;
      }
      setOpen(body.open ?? []);
      setResolved(body.recentlyResolved ?? []);
      setChannel(Boolean(body.channelConfigured));
      setPending(false);
    } catch {
      // The panel simply stays empty.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dismiss = async (id: number) => {
    await fetch("/api/admin/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    void load();
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
          Alerts
        </h2>
        <div className="flex items-center gap-2">
          {!channel && !pending && (
            <span className="text-[11px] text-on-surface-variant">
              Set ALERT_WEBHOOK_URL to get these in Slack or Discord
            </span>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-container cursor-pointer bg-transparent"
          >
            <MdRefresh className="text-sm" />
            Re-check
          </button>
        </div>
      </div>

      {pending ? (
        <p className="text-sm text-on-surface-variant">
          Run <span className="font-mono">supabase/schema-admin.sql</span> to
          enable alerts.
        </p>
      ) : loading && open.length === 0 ? (
        <p className="text-sm text-on-surface-variant">Checking...</p>
      ) : open.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-on-surface">
          <MdCheckCircle className="text-lg text-primary" />
          Nothing firing.
        </p>
      ) : (
        <ul className="space-y-2 list-none p-0 m-0">
          {open.map((alert) => (
            <li
              key={alert.id}
              className="flex items-start gap-2 p-3 rounded-xl border border-outline-variant/30 bg-surface-container-low"
            >
              <span className="shrink-0 mt-0.5">{ICON[alert.severity]}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-on-surface">{alert.message}</p>
                <p className="text-[11px] text-on-surface-variant">
                  {alert.rule} · fired {since(alert.fired_at)}
                  {alert.notified ? " · notified" : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void dismiss(alert.id)}
                title="Mark as handled. It will fire again if the condition is still true."
                className="shrink-0 text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 cursor-pointer p-0"
              >
                Handled
              </button>
            </li>
          ))}
        </ul>
      )}

      {resolved.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer text-on-surface-variant font-semibold">
            Recently resolved ({resolved.length})
          </summary>
          <ul className="mt-2 space-y-1 list-none p-0">
            {resolved.map((entry) => (
              <li key={entry.id} className="text-on-surface-variant">
                <MdNotificationsActive className="inline text-xs mr-1" />
                {entry.message} &mdash; cleared {since(entry.resolved_at)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
