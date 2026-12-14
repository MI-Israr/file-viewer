"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MdCheckCircle,
  MdWarningAmber,
  MdErrorOutline,
  MdRemoveCircleOutline,
  MdRefresh,
} from "react-icons/md";

/**
 * System health.
 *
 * Reports what actually happened when each dependency was used, not what is
 * configured. During an incident "Supabase: configured" tells you nothing;
 * "query failed after 8s" tells you everything.
 */

type Status = "ok" | "degraded" | "down" | "not-configured";

interface Check {
  name: string;
  status: Status;
  latencyMs: number | null;
  detail: string;
}

interface Health {
  overall: Status;
  checkedAt: string;
  version: string | null;
  nodeVersion: string;
  checks: Check[];
}

const ICON: Record<Status, React.ReactNode> = {
  ok: <MdCheckCircle className="text-lg text-primary" />,
  degraded: <MdWarningAmber className="text-lg text-tertiary" />,
  down: <MdErrorOutline className="text-lg text-error" />,
  "not-configured": (
    <MdRemoveCircleOutline className="text-lg text-on-surface-variant" />
  ),
};

const LABEL: Record<Status, string> = {
  ok: "Healthy",
  degraded: "Degraded",
  down: "Down",
  "not-configured": "Not configured",
};

export default function SystemHealth() {
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/health", { cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body.error === "string" ? body.error : "Could not load.");
        return;
      }
      setHealth(body);
    } catch {
      setError("Could not reach the server.");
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
          System health
        </h2>
        <div className="flex items-center gap-2">
          {health && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              {ICON[health.overall]}
              {LABEL[health.overall]}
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

      {error && (
        <p className="px-4 py-3 rounded-xl bg-error-container text-sm" role="alert">
          {error}
        </p>
      )}

      {loading && !health ? (
        <p className="text-sm text-on-surface-variant">Checking...</p>
      ) : health ? (
        <>
          <ul className="space-y-2 list-none p-0 m-0">
            {health.checks.map((check) => (
              <li
                key={check.name}
                className="flex items-start gap-2 p-3 rounded-xl border border-outline-variant/30 bg-surface-container-low"
              >
                <span className="shrink-0 mt-0.5">{ICON[check.status]}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-on-surface">
                    {check.name}
                    {check.latencyMs !== null && (
                      <span className="ml-2 font-mono text-xs text-on-surface-variant">
                        {check.latencyMs}ms
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-on-surface-variant break-words">
                    {check.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-on-surface-variant">
            Checked {new Date(health.checkedAt).toLocaleTimeString()} · Node{" "}
            {health.nodeVersion}
            {health.version ? ` · ${health.version.slice(0, 8)}` : ""}
          </p>
        </>
      ) : null}
    </section>
  );
}
