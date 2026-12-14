"use client";

import { useCallback, useEffect, useState } from "react";
import { MdRefresh, MdInfoOutline } from "react-icons/md";

/**
 * Everything the events pipeline makes answerable.
 *
 * The figures here cover ALL visitors, not just signed-in ones, which is the
 * distinction that made the earlier dashboard misleading: file history only
 * exists for accounts, and on a site that needs no signup that is a small
 * minority of real usage.
 */

interface ViewerStat {
  viewer_id: string;
  opens: number;
  successes: number;
  failures: number;
  success_rate: number | null;
  avg_ms: number | null;
  p95_ms: number | null;
  sessions: number;
}

interface ErrorRow {
  viewer_id: string | null;
  error_code: string;
  phase: string;
  occurrences: number;
  sessions: number;
  browsers: string | null;
  extensions: string | null;
  first_seen: string;
  last_seen: string;
}

interface ClickRow {
  source: string;
  viewer_id: string | null;
  clicks: number;
}

interface SearchRow {
  term: string;
  searches: number;
  zero_results: number;
  last_seen: string;
}

interface BlogRow {
  slug: string;
  reads: number;
  sessions: number;
  viewer_clicks: number;
}

interface BrowserRow {
  browser: string;
  os: string;
  device: string;
  sessions: number;
  errors: number;
  error_rate: number | null;
}

interface Funnel {
  sessions: number;
  opened_viewer: number;
  parsed_ok: number;
  signed_in: number;
  saved_file: number;
  shared_file: number;
}

interface Insights {
  days: number;
  viewers: ViewerStat[];
  errors: ErrorRow[];
  clicks: ClickRow[];
  searches: SearchRow[];
  blogs: BlogRow[];
  browsers: BrowserRow[];
  funnel: Funnel | null;
  migrationPending: boolean;
}

function Panel({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
        {title}
      </h2>
      {children}
      {note && <p className="text-xs text-on-surface-variant">{note}</p>}
    </section>
  );
}

function Table({
  head,
  rows,
}: {
  head: string[];
  rows: Array<Array<React.ReactNode>>;
}) {
  if (rows.length === 0) {
    return (
      <p className="text-sm text-on-surface-variant">Nothing recorded yet.</p>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
      <table className="w-full text-sm">
        <thead className="bg-surface-container-low text-on-surface-variant">
          <tr>
            {head.map((label, i) => (
              <th
                key={label}
                className={`px-3 py-2 font-semibold ${i === 0 ? "text-left" : "text-right"}`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, r) => (
            <tr key={r} className="border-t border-outline-variant/20">
              {cells.map((cell, c) => (
                <td
                  key={c}
                  className={`px-3 py-2 ${c === 0 ? "text-left" : "text-right font-mono"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A success rate worth looking at is one that is not ~100%. */
function rateClass(rate: number | null): string {
  if (rate === null) return "text-on-surface-variant";
  if (rate < 80) return "text-error font-bold";
  if (rate < 95) return "text-tertiary font-semibold";
  return "";
}

export default function Insights() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Insights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (window: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/insights?days=${window}`, {
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body.error === "string" ? body.error : "Could not load.");
        return;
      }
      setData(body);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(days);
  }, [days, load]);

  const funnel = data?.funnel;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Insights</h1>
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="px-2 py-2 bg-surface-container border border-outline-variant rounded-xl text-sm cursor-pointer"
          >
            <option value={1}>Last 24 hours</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button
            type="button"
            onClick={() => void load(days)}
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

      {data?.migrationPending && (
        <div className="flex gap-2 p-3 rounded-xl bg-surface-container-low border border-outline-variant/30">
          <MdInfoOutline className="text-lg text-on-surface-variant shrink-0 mt-0.5" />
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Some aggregates are unavailable. Run{" "}
            <span className="font-mono">supabase/schema-events.sql</span> in the
            Supabase SQL editor to enable them.
          </p>
        </div>
      )}

      {loading && !data ? (
        <p className="text-sm text-on-surface-variant">Loading...</p>
      ) : data ? (
        <>
          {funnel && (
            <Panel
              title="Conversion funnel"
              note="Counted in sessions, not events. A session is one browser tab; it is not a persistent visitor id, so a returning visitor counts twice."
            >
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                {(
                  [
                    ["Sessions", funnel.sessions],
                    ["Opened a viewer", funnel.opened_viewer],
                    ["Parsed OK", funnel.parsed_ok],
                    ["Signed in", funnel.signed_in],
                    ["Saved a file", funnel.saved_file],
                    ["Shared a file", funnel.shared_file],
                  ] as const
                ).map(([label, value], index, all) => {
                  const first = all[0][1];
                  const pct =
                    first > 0 ? Math.round((value / first) * 100) : 0;
                  return (
                    <div
                      key={label}
                      className="p-3 rounded-xl border border-outline-variant/30 bg-surface-container-low"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                        {label}
                      </p>
                      <p className="mt-1 text-xl font-bold font-mono">{value}</p>
                      {index > 0 && (
                        <p className="text-[11px] text-on-surface-variant">
                          {pct}% of sessions
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}

          <Panel
            title="Viewer analytics (all visitors)"
            note="Success rate is parses that finished over parses attempted. A dash means nothing was attempted in this window."
          >
            <Table
              head={[
                "Viewer",
                "Opens",
                "Sessions",
                "OK",
                "Failed",
                "Success",
                "Avg ms",
                "p95 ms",
              ]}
              rows={data.viewers.map((v) => [
                v.viewer_id,
                v.opens,
                v.sessions,
                v.successes,
                v.failures,
                <span key="r" className={rateClass(v.success_rate)}>
                  {v.success_rate === null ? "—" : `${v.success_rate}%`}
                </span>,
                v.avg_ms ?? "—",
                v.p95_ms ?? "—",
              ])}
            />
          </Panel>

          <Panel
            title="Error log"
            note="Grouped by viewer, code and phase: 400 copies of one broken viewer is one problem, and a flat feed of 400 rows hides that."
          >
            <Table
              head={[
                "Viewer / code",
                "Count",
                "Sessions",
                "Browsers",
                "Extensions",
                "Last seen",
              ]}
              rows={data.errors.map((e) => [
                <span key="c">
                  <span className="font-semibold">{e.viewer_id ?? "unknown"}</span>
                  <span className="block text-xs text-on-surface-variant font-mono">
                    {e.error_code} · {e.phase}
                  </span>
                </span>,
                e.occurrences,
                e.sessions,
                <span key="b" className="text-xs">
                  {e.browsers ?? "—"}
                </span>,
                <span key="x" className="text-xs">
                  {e.extensions ?? "—"}
                </span>,
                <span key="l" className="text-xs whitespace-nowrap">
                  {new Date(e.last_seen).toLocaleDateString()}
                </span>,
              ])}
            />
          </Panel>

          <Panel
            title="Searches"
            note="A search that returned nothing is a viewer or content gap. Terms are stored lowercased and truncated."
          >
            <Table
              head={["Term", "Searches", "Found nothing"]}
              rows={data.searches.map((s) => [
                s.term,
                s.searches,
                <span
                  key="z"
                  className={s.zero_results > 0 ? "text-tertiary font-bold" : ""}
                >
                  {s.zero_results}
                </span>,
              ])}
            />
          </Panel>

          <Panel title="Viewer clicks by source">
            <Table
              head={["Source", "Viewer", "Clicks"]}
              rows={data.clicks.map((c) => [
                c.source,
                c.viewer_id ?? "—",
                c.clicks,
              ])}
            />
          </Panel>

          <Panel
            title="Blog"
            note="Viewer clicks counts readers who went from an article through to a viewer."
          >
            <Table
              head={["Article", "Reads", "Sessions", "Viewer clicks"]}
              rows={data.blogs.map((b) => [
                b.slug,
                b.reads,
                b.sessions,
                b.viewer_clicks,
              ])}
            />
          </Panel>

          <Panel
            title="Browsers and devices"
            note="Error rate here is the fastest way to spot a viewer that only breaks in one browser."
          >
            <Table
              head={["Browser", "OS", "Device", "Sessions", "Errors", "Error rate"]}
              rows={data.browsers.map((b) => [
                b.browser,
                b.os,
                b.device,
                b.sessions,
                b.errors,
                <span
                  key="r"
                  className={
                    b.error_rate !== null && b.error_rate > 20
                      ? "text-error font-bold"
                      : ""
                  }
                >
                  {b.error_rate === null ? "—" : `${b.error_rate}%`}
                </span>,
              ])}
            />
          </Panel>
        </>
      ) : null}
    </div>
  );
}
