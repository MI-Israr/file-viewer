"use client";

import { useCallback, useEffect, useState } from "react";
import { MdRefresh, MdPerson, MdPublic, MdDownload } from "react-icons/md";

/**
 * The feedback backlog.
 *
 * Triage only: a status and a private note. Deliberately not a conversation
 * — feedback promises no reply, and adding a reply box here would create an
 * expectation the product does not meet.
 */

interface Item {
  id: string;
  kind: string;
  message: string;
  email: string | null;
  signedIn: boolean;
  pageUrl: string | null;
  extension: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

interface Summary {
  total: number;
  new: number;
  by_kind: Array<{ kind: string; items: number }>;
  top_requested_formats: Array<{ extension: string; requests: number }>;
}

const STATUSES = ["new", "reviewing", "planned", "done", "declined"];

const KIND_LABEL: Record<string, string> = {
  viewer_request: "Format request",
  bug: "Bug",
  feature: "Suggestion",
  praise: "Praise",
  other: "Other",
};

export default function FeedbackQueue() {
  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [status, setStatus] = useState("outstanding");
  const [kind, setKind] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/admin/feedback?status=${status}&kind=${kind}`,
        { cache: "no-store" },
      );
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body.error === "string" ? body.error : "Could not load.");
        return;
      }
      setItems(body.items ?? []);
      setSummary(body.summary ?? null);
      setPending(Boolean(body.migrationPending));
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }, [status, kind]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = async (id: string, patch: Record<string, unknown>) => {
    const response = await fetch(`/api/admin/feedback/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (response.ok) void load();
    else setError("That change did not save.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Feedback</h1>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value)}
            className="px-2 py-2 bg-surface-container border border-outline-variant rounded-xl text-sm cursor-pointer"
          >
            <option value="all">All kinds</option>
            <option value="viewer_request">Format requests</option>
            <option value="bug">Bugs</option>
            <option value="feature">Suggestions</option>
            <option value="praise">Praise</option>
            <option value="other">Other</option>
          </select>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="px-2 py-2 bg-surface-container border border-outline-variant rounded-xl text-sm cursor-pointer"
          >
            <option value="outstanding">Outstanding</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value="all">All</option>
          </select>
          <a
            href="/api/admin/export?dataset=feedback"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container no-underline text-on-surface"
          >
            <MdDownload className="text-base" />
            CSV
          </a>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container cursor-pointer bg-transparent"
          >
            <MdRefresh className="text-base" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <p className="px-4 py-3 rounded-xl bg-error-container text-sm" role="alert">
          {error}
        </p>
      )}

      {pending && (
        <p className="text-sm text-on-surface-variant">
          Run <span className="font-mono">supabase/schema-admin.sql</span> to
          enable feedback.
        </p>
      )}

      {summary && summary.top_requested_formats.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
            Most requested formats
          </h2>
          <div className="flex flex-wrap gap-2">
            {summary.top_requested_formats.map((entry) => (
              <span
                key={entry.extension}
                className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold font-mono"
              >
                .{entry.extension} &times; {entry.requests}
              </span>
            ))}
          </div>
          <p className="text-xs text-on-surface-variant">
            People who asked in words. The Overview tab also tracks formats
            people simply tried to open.
          </p>
        </section>
      )}

      {loading ? (
        <p className="text-sm text-on-surface-variant">Loading...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-on-surface-variant">Nothing here.</p>
      ) : (
        <ul className="space-y-2 list-none p-0 m-0">
          {items.map((item) => (
            <li
              key={item.id}
              className="p-3 rounded-xl border border-outline-variant/30 bg-surface-container-low space-y-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-[11px] font-bold">
                  {KIND_LABEL[item.kind] ?? item.kind}
                </span>
                {item.extension && (
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold font-mono">
                    .{item.extension}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
                  {item.signedIn ? (
                    <>
                      <MdPerson className="text-xs" /> account
                    </>
                  ) : (
                    <>
                      <MdPublic className="text-xs" /> anonymous
                    </>
                  )}
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  {new Date(item.createdAt).toLocaleDateString()}
                </span>
                {item.email && (
                  <span className="text-[11px] text-on-surface-variant">
                    {item.email}
                  </span>
                )}
              </div>

              <p className="text-sm whitespace-pre-wrap">{item.message}</p>

              {item.pageUrl && (
                <p className="text-[11px] text-on-surface-variant truncate">
                  From: {item.pageUrl}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={item.status}
                  onChange={(event) =>
                    void update(item.id, { status: event.target.value })
                  }
                  className="px-2 py-1.5 bg-surface-container border border-outline-variant rounded-lg text-xs cursor-pointer"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  defaultValue={item.adminNote ?? ""}
                  placeholder="Private note"
                  onBlur={(event) => {
                    if (event.target.value !== (item.adminNote ?? "")) {
                      void update(item.id, { adminNote: event.target.value });
                    }
                  }}
                  className="flex-1 min-w-40 px-2 py-1.5 bg-surface-container border border-outline-variant rounded-lg text-xs focus:outline-none focus:border-primary"
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
