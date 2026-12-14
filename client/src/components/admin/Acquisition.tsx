"use client";

import { useCallback, useEffect, useState } from "react";
import { MdRefresh, MdInfoOutline } from "react-icons/md";

/**
 * Traffic sources and search performance.
 *
 * Both come from Google, which is a deliberate choice rather than a
 * shortcut: referrer and campaign attribution is a genuinely hard problem
 * that GA has solved, and Search Console impressions do not exist anywhere
 * else at all. Reconstructing either from our own events would produce
 * numbers nobody should trust.
 *
 * The cost is that this panel needs credentials the rest of the dashboard
 * does not, so it explains exactly what to set rather than showing an empty
 * table.
 */

interface Status {
  credentials: boolean;
  ga4Property: boolean;
  searchConsoleSite: boolean;
}

interface Data {
  days: number;
  status: Status;
  traffic: {
    sources: Array<{
      channel: string;
      sessions: number;
      users: number;
      engagementRate: number | null;
    }>;
    landingPages: Array<{ page: string; sessions: number }>;
    countries: Array<{ country: string; sessions: number }>;
    devices: Array<{ device: string; sessions: number }>;
  } | null;
  trafficError: string | null;
  trafficDetail: string | null;
  seo: {
    totals: { clicks: number; impressions: number; ctr: number; position: number };
    queries: Array<{
      query: string;
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
    }>;
    pages: Array<{
      page: string;
      clicks: number;
      impressions: number;
      position: number;
    }>;
  } | null;
  seoError: string | null;
  seoDetail: string | null;
}

function Setup({ status }: { status: Status }) {
  return (
    <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low space-y-3">
      <div className="flex gap-2">
        <MdInfoOutline className="text-lg text-on-surface-variant shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold text-on-surface">
            Google credentials are not configured
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
            One Google service account serves both panels. Create one, then
            grant it read access to each property.
          </p>
        </div>
      </div>

      <ol className="list-decimal pl-5 space-y-1.5 text-xs text-on-surface-variant leading-relaxed">
        <li>
          Create a service account in Google Cloud and download its JSON key.
        </li>
        <li>
          Set <span className="font-mono">GOOGLE_SERVICE_ACCOUNT_JSON</span> to
          the whole JSON file contents (or set{" "}
          <span className="font-mono">GOOGLE_CLIENT_EMAIL</span> and{" "}
          <span className="font-mono">GOOGLE_PRIVATE_KEY</span> separately).
        </li>
        <li>
          In GA4, add the service account email as a <strong>Viewer</strong> on
          the property, and set{" "}
          <span className="font-mono">GA4_PROPERTY_ID</span> to the numeric
          property id.
        </li>
        <li>
          In Search Console, add the service account email as a{" "}
          <strong>restricted user</strong>, and set{" "}
          <span className="font-mono">SEARCH_CONSOLE_SITE_URL</span> to the
          exact property URL (for example{" "}
          <span className="font-mono">https://fileviewerhub.com/</span>, or{" "}
          <span className="font-mono">sc-domain:fileviewerhub.com</span> for a
          domain property).
        </li>
      </ol>

      <div className="flex flex-wrap gap-2 text-[11px]">
        {(
          [
            ["Service account key", status.credentials],
            ["GA4_PROPERTY_ID", status.ga4Property],
            ["SEARCH_CONSOLE_SITE_URL", status.searchConsoleSite],
          ] as const
        ).map(([label, ok]) => (
          <span
            key={label}
            className={`px-2 py-1 rounded-full font-semibold ${
              ok
                ? "bg-primary/10 text-primary"
                : "bg-surface-container-high text-on-surface-variant"
            }`}
          >
            {ok ? "set" : "missing"}: {label}
          </span>
        ))}
      </div>
    </div>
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
    return <p className="text-sm text-on-surface-variant">No rows returned.</p>;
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
                  className={`px-3 py-2 ${c === 0 ? "text-left break-all" : "text-right font-mono"}`}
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

const REASON: Record<string, string> = {
  "not-configured": "Not configured yet.",
  "auth-failed":
    "The credentials were rejected. Check the key, and that the service account has access to the property.",
  "request-failed": "Google returned an error.",
};

export default function Acquisition() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (window: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/acquisition?days=${window}`, {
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

  const needsSetup =
    data && (!data.status.credentials ||
      (!data.status.ga4Property && !data.status.searchConsoleSite));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Acquisition &amp; SEO</h1>
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="px-2 py-2 bg-surface-container border border-outline-variant rounded-xl text-sm cursor-pointer"
          >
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

      {loading && !data ? (
        <p className="text-sm text-on-surface-variant">Loading...</p>
      ) : data ? (
        <>
          {needsSetup && <Setup status={data.status} />}

          <section className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Traffic sources (GA4)
            </h2>
            {data.traffic ? (
              <>
                <Table
                  head={["Channel", "Sessions", "Users", "Engaged %"]}
                  rows={data.traffic.sources.map((s) => [
                    s.channel,
                    s.sessions,
                    s.users,
                    s.engagementRate === null ? "—" : `${s.engagementRate}%`,
                  ])}
                />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      Landing pages
                    </h3>
                    <Table
                      head={["Page", "Sessions"]}
                      rows={data.traffic.landingPages.map((p) => [
                        p.page,
                        p.sessions,
                      ])}
                    />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      Countries
                    </h3>
                    <Table
                      head={["Country", "Sessions"]}
                      rows={data.traffic.countries.map((c) => [
                        c.country,
                        c.sessions,
                      ])}
                    />
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-on-surface-variant">
                {REASON[data.trafficError ?? ""] ?? "Unavailable."}
                {data.trafficDetail && (
                  <span className="block text-xs font-mono mt-1">
                    {data.trafficDetail}
                  </span>
                )}
              </p>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Search performance (Search Console)
            </h2>
            {data.seo ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {(
                    [
                      ["Clicks", data.seo.totals.clicks],
                      ["Impressions", data.seo.totals.impressions],
                      ["CTR", `${data.seo.totals.ctr}%`],
                      ["Avg position", data.seo.totals.position],
                    ] as const
                  ).map(([label, value]) => (
                    <div
                      key={label}
                      className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                        {label}
                      </p>
                      <p className="mt-1 text-2xl font-bold font-mono">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      Top queries
                    </h3>
                    <Table
                      head={["Query", "Clicks", "Impr.", "CTR", "Pos."]}
                      rows={data.seo.queries.map((q) => [
                        q.query,
                        q.clicks,
                        q.impressions,
                        `${q.ctr}%`,
                        q.position,
                      ])}
                    />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      Top pages
                    </h3>
                    <Table
                      head={["Page", "Clicks", "Impr.", "Pos."]}
                      rows={data.seo.pages.map((p) => [
                        p.page,
                        p.clicks,
                        p.impressions,
                        p.position,
                      ])}
                    />
                  </div>
                </div>
                <p className="text-xs text-on-surface-variant">
                  Search Console data lags by two to three days, so this window
                  ends three days ago rather than today.
                </p>
              </>
            ) : (
              <p className="text-sm text-on-surface-variant">
                {REASON[data.seoError ?? ""] ?? "Unavailable."}
                {data.seoDetail && (
                  <span className="block text-xs font-mono mt-1">
                    {data.seoDetail}
                  </span>
                )}
              </p>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
