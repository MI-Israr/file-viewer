"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MdInfoOutline, MdRefresh } from "react-icons/md";

/**
 * The dashboard overview.
 *
 * Only shows figures that come from data this app actually stores. The rest
 * of the requested dashboard (viewer clicks, searches, blog reads, traffic
 * sources, performance, browser breakdowns) needs an events pipeline that
 * does not exist yet, and those panels are listed as pending rather than
 * rendered as zeros — a chart reading "0 searches" would be read as "nobody
 * searches", which is false and worse than an honest gap.
 */

interface Overview {
  users_total: number;
  users_today: number;
  users_7d: number;
  users_30d: number;
  files_opened: number;
  files_saved: number;
  files_uploaded: number;
  storage_bytes: number;
  shares_active: number;
  embeds_active: number;
  embed_views: number;
  tickets_open: number;
  tickets_total: number;
  chats_stored: number;
}

interface TopViewer {
  viewer_id: string;
  viewer_slug: string;
  opens: number;
  saves: number;
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${parseFloat((bytes / Math.pow(1024, index)).toFixed(1))} ${units[index]}`;
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold text-on-surface font-mono">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-on-surface-variant">{hint}</p>}
    </div>
  );
}

/** Requested dashboard areas that need the events pipeline first. */
const PENDING: Array<{ area: string; needs: string }> = [
  { area: "User error logs", needs: "Errors currently go to Sentry only; they need to be written to our own table to be queryable here." },
  { area: "Viewer analytics (all visitors)", needs: "Opens, parse successes and failures for anonymous visitors. Today only signed-in usage is recorded." },
  { area: "Viewer click analytics", needs: "Homepage, nav, toolbox and search-result click events." },
  { area: "Viewer reliability", needs: "Per-viewer success rate and parse duration timing." },
  { area: "Search analytics", needs: "What visitors type into site search, and which searches return nothing." },
  { area: "Blog analytics", needs: "Page reads and engagement time per article." },
  { area: "Requested file formats", needs: "Unsupported extensions visitors try to open. High value for deciding the next viewer." },
  { area: "Traffic sources", needs: "Currently in GA4; needs the GA Data API to surface here." },
  { area: "Conversion funnel", needs: "Visitor to viewer to signup to save, which spans anonymous and signed-in events." },
  { area: "Performance", needs: "Worker init and parse timings from real devices." },
  { area: "Browser / device issues", needs: "Errors grouped by browser and OS." },
  { area: "SEO overview", needs: "Search Console API connection." },
  { area: "Feedback and viewer requests", needs: "A feedback form plus its own table." },
  { area: "Admin audit log", needs: "Recording admin actions as they are added." },
  { area: "Alerts", needs: "Thresholds over the events data, plus a notification channel." },
  { area: "Exports (CSV)", needs: "Straightforward once the above exist." },
];

export default function AdminOverview() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [topViewers, setTopViewers] = useState<TopViewer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/overview", { cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body.error === "string" ? body.error : "Could not load.");
        return;
      }
      setOverview(body.overview ?? null);
      setTopViewers(body.topViewers ?? []);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Overview</h1>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer bg-transparent"
        >
          <MdRefresh className="text-base" />
          Refresh
        </button>
      </div>

      {error && (
        <p className="px-4 py-3 rounded-xl bg-error-container text-sm" role="alert">
          {error}
        </p>
      )}

      {loading && !overview ? (
        <p className="text-sm text-on-surface-variant">Loading...</p>
      ) : overview ? (
        <>
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Accounts
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat label="Registered users" value={overview.users_total} />
              <Stat label="New today" value={overview.users_today} />
              <Stat label="New this week" value={overview.users_7d} />
              <Stat label="New this month" value={overview.users_30d} />
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Files
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat
                label="Files opened"
                value={overview.files_opened}
                hint="Signed-in users only"
              />
              <Stat label="Saved" value={overview.files_saved} />
              <Stat label="Uploaded" value={overview.files_uploaded} />
              <Stat label="Storage used" value={formatBytes(overview.storage_bytes)} />
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Sharing and support
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat label="Active shares" value={overview.shares_active} />
              <Stat label="Active embeds" value={overview.embeds_active} />
              <Stat label="Embed views" value={overview.embed_views} />
              <Stat
                label="Open tickets"
                value={overview.tickets_open}
                hint={`${overview.tickets_total} all time`}
              />
            </div>
            <Link
              href="/admin/tickets"
              className="inline-block text-sm font-semibold text-primary no-underline hover:underline"
            >
              Open the support queue
            </Link>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Top viewers
            </h2>
            {topViewers.length === 0 ? (
              <p className="text-sm text-on-surface-variant">
                No recorded usage yet.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
                <table className="w-full text-sm">
                  <thead className="bg-surface-container-low text-on-surface-variant">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Viewer</th>
                      <th className="text-right px-3 py-2 font-semibold">Opens</th>
                      <th className="text-right px-3 py-2 font-semibold">Saves</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topViewers.map((viewer) => (
                      <tr
                        key={viewer.viewer_id}
                        className="border-t border-outline-variant/20"
                      >
                        <td className="px-3 py-2">
                          <Link
                            href={viewer.viewer_slug || "#"}
                            className="text-primary no-underline hover:underline"
                          >
                            {viewer.viewer_id}
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          {viewer.opens}
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          {viewer.saves}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-on-surface-variant">
              Counts recorded file history, which exists only for signed-in
              users. Anonymous usage needs the events pipeline below.
            </p>
          </section>
        </>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
          Not built yet
        </h2>
        <div className="flex gap-2 p-3 rounded-xl bg-surface-container-low border border-outline-variant/30">
          <MdInfoOutline className="text-lg text-on-surface-variant shrink-0 mt-0.5" />
          <p className="text-xs text-on-surface-variant leading-relaxed">
            These were requested but cannot be shown yet: the data is either
            only in GA4 and Sentry, or not collected at all. They all need the
            same foundation &mdash; an events table with an ingest API and
            client hooks &mdash; after which each becomes a query.
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
          <table className="w-full text-sm">
            <thead className="bg-surface-container-low text-on-surface-variant">
              <tr>
                <th className="text-left px-3 py-2 font-semibold">Area</th>
                <th className="text-left px-3 py-2 font-semibold">What it needs</th>
              </tr>
            </thead>
            <tbody>
              {PENDING.map((item) => (
                <tr key={item.area} className="border-t border-outline-variant/20">
                  <td className="px-3 py-2 font-medium whitespace-nowrap align-top">
                    {item.area}
                  </td>
                  <td className="px-3 py-2 text-on-surface-variant">
                    {item.needs}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
