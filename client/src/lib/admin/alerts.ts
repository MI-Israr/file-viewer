import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Turning alert conditions into alerts.
 *
 * The conditions themselves are SQL (`admin_alert_conditions`), because each
 * is an aggregate over a window. This module does the part SQL should not:
 * decide what is new, record it once, and notify.
 *
 * Deduplication is the whole point. A viewer that has been broken for two
 * days is one alert, not one per check — otherwise the channel becomes noise
 * and gets muted, which is worse than having no alerts. Each condition
 * carries a fingerprint; an open row with that fingerprint means it has
 * already been announced.
 *
 * Conditions that have stopped firing are resolved, so the dashboard shows
 * what is wrong now rather than everything that was ever wrong.
 */

export type Severity = "info" | "warning" | "critical";

export interface AlertCondition {
  rule: string;
  severity: Severity;
  fingerprint: string;
  message: string;
  detail: Record<string, unknown>;
}

export interface AlertSyncResult {
  fired: AlertCondition[];
  resolved: number;
  open: number;
  notified: number;
}

/** Where to POST new alerts. Slack and Discord both accept this shape. */
function webhookUrl(): string {
  return process.env.ALERT_WEBHOOK_URL ?? "";
}

/**
 * Send one batch to the webhook.
 *
 * Deliberately best-effort and never awaited into a failure: an unreachable
 * webhook must not stop alerts being recorded, or the dashboard would lose
 * the one copy that does not depend on a third party.
 */
async function notify(conditions: AlertCondition[]): Promise<boolean> {
  const url = webhookUrl();
  if (!url || conditions.length === 0) return false;

  const lines = conditions.map((c) => {
    const icon =
      c.severity === "critical" ? "[CRITICAL]" : c.severity === "warning" ? "[WARNING]" : "[INFO]";
    return `${icon} ${c.message}`;
  });

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // `text` is what both Slack and Discord read, so one payload serves
      // either without the operator choosing a format.
      body: JSON.stringify({
        text: [`FileViewerHub: ${conditions.length} new alert(s)`, ...lines].join(
          "\n",
        ),
      }),
      signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Evaluate conditions, record what is new, resolve what has stopped.
 *
 * @param admin Service-role client. The caller must already have verified
 *              that it is acting for an admin, or be the cron endpoint.
 */
export async function syncAlerts(
  admin: SupabaseClient,
  options: { notify?: boolean } = {},
): Promise<AlertSyncResult> {
  const { data, error } = await admin.rpc("admin_alert_conditions", {});
  if (error) throw new Error(error.message);

  const conditions = (data ?? []) as AlertCondition[];
  const activeFingerprints = new Set(conditions.map((c) => c.fingerprint));

  const { data: openRows } = await admin
    .from("alert_events")
    .select("id, fingerprint")
    .is("resolved_at", null);

  const open = openRows ?? [];
  const openFingerprints = new Set(open.map((row) => row.fingerprint));

  // New conditions: not already announced.
  const fresh = conditions.filter((c) => !openFingerprints.has(c.fingerprint));

  if (fresh.length > 0) {
    await admin.from("alert_events").insert(
      fresh.map((c) => ({
        rule: c.rule,
        severity: c.severity,
        message: c.message,
        detail: c.detail ?? {},
        fingerprint: c.fingerprint,
      })),
    );
  }

  // Anything open that is no longer a condition has fixed itself.
  const staleIds = open
    .filter((row) => !activeFingerprints.has(row.fingerprint))
    .map((row) => row.id);

  if (staleIds.length > 0) {
    await admin
      .from("alert_events")
      .update({ resolved_at: new Date().toISOString() })
      .in("id", staleIds);
  }

  let notified = 0;
  if (options.notify !== false && fresh.length > 0) {
    const sent = await notify(fresh);
    if (sent) {
      notified = fresh.length;
      await admin
        .from("alert_events")
        .update({ notified: true })
        .in(
          "fingerprint",
          fresh.map((c) => c.fingerprint),
        )
        .is("resolved_at", null);
    }
  }

  return {
    fired: fresh,
    resolved: staleIds.length,
    open: conditions.length,
    notified,
  };
}

/** True when a notification channel is configured at all. */
export function isAlertChannelConfigured(): boolean {
  return Boolean(webhookUrl());
}
