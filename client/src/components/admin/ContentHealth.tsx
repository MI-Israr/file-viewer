"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MdRefresh, MdWarningAmber, MdCheckCircle } from "react-icons/md";

/**
 * Content health, not a CMS.
 *
 * Everything shown is derived from the viewer registry and the blog loader,
 * which are the sources of truth. Editing content still happens in the repo,
 * deliberately: a database copy of the registry would drift from the code
 * that actually routes files, and then the dashboard would be lying.
 *
 * What this is for is the class of problem that is invisible until a visitor
 * hits it — a live viewer whose sample file has been deleted, an article with
 * no description, a viewer nobody has written a guide for.
 */

interface ViewerRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  extensions: string[];
  indexable: boolean;
  hasDescription: boolean;
  hasSample: boolean;
  sampleFilePresent: boolean | null;
  hasGuide: boolean;
  maxSizeMb: number | null;
}

interface BlogRow {
  slug: string;
  title: string;
  published: boolean;
  hasDescription: boolean;
  linksToViewer: boolean;
  datePublished: string | null;
}

interface Content {
  summary: {
    viewersLive: number;
    viewersSoon: number;
    viewersHidden: number;
    viewersWithoutGuide: number;
    articlesPublished: number;
    articlesDraft: number;
    problems: number;
  };
  problems: Array<{ severity: string; item: string; issue: string }>;
  viewers: ViewerRow[];
  blog: BlogRow[];
}

const SEVERITY_CLASS: Record<string, string> = {
  high: "bg-error-container text-on-surface",
  medium: "bg-tertiary/15 text-on-surface",
  low: "bg-surface-container-high text-on-surface-variant",
};

export default function ContentHealth() {
  const [data, setData] = useState<Content | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"problems" | "viewers" | "blog">("problems");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/content", { cache: "no-store" });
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
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Content</h1>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container cursor-pointer bg-transparent"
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

      {loading && !data ? (
        <p className="text-sm text-on-surface-variant">Loading...</p>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(
              [
                ["Viewers live", data.summary.viewersLive],
                ["Coming soon", data.summary.viewersSoon],
                ["Articles published", data.summary.articlesPublished],
                ["Problems found", data.summary.problems],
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

          <div className="flex gap-1 border-b border-outline-variant/30">
            {(
              [
                ["problems", `Problems (${data.problems.length})`],
                ["viewers", `Viewers (${data.viewers.length})`],
                ["blog", `Articles (${data.blog.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer bg-transparent ${
                  tab === key
                    ? "border-primary text-primary"
                    : "border-transparent text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "problems" && (
            data.problems.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-on-surface">
                <MdCheckCircle className="text-lg text-primary" />
                Nothing to fix.
              </p>
            ) : (
              <ul className="space-y-2 list-none p-0 m-0">
                {data.problems.map((problem, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 p-3 rounded-xl border border-outline-variant/30 bg-surface-container-low"
                  >
                    <MdWarningAmber className="text-lg shrink-0 mt-0.5 text-tertiary" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">
                        {problem.item}
                        <span
                          className={`ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${SEVERITY_CLASS[problem.severity] ?? ""}`}
                        >
                          {problem.severity}
                        </span>
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {problem.issue}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )
          )}

          {tab === "viewers" && (
            <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
              <table className="w-full text-sm">
                <thead className="bg-surface-container-low text-on-surface-variant">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">Viewer</th>
                    <th className="text-left px-3 py-2 font-semibold">Status</th>
                    <th className="text-right px-3 py-2 font-semibold">Max MB</th>
                    <th className="text-left px-3 py-2 font-semibold">Sample</th>
                    <th className="text-left px-3 py-2 font-semibold">Guide</th>
                    <th className="text-left px-3 py-2 font-semibold">Meta</th>
                  </tr>
                </thead>
                <tbody>
                  {data.viewers.map((viewer) => (
                    <tr key={viewer.id} className="border-t border-outline-variant/20">
                      <td className="px-3 py-2">
                        <Link
                          href={viewer.slug}
                          className="text-primary no-underline hover:underline font-medium"
                        >
                          {viewer.name}
                        </Link>
                        <span className="block text-xs text-on-surface-variant font-mono">
                          {viewer.extensions.join(" ")}
                        </span>
                      </td>
                      <td className="px-3 py-2">{viewer.status}</td>
                      <td className="px-3 py-2 text-right font-mono">
                        {viewer.maxSizeMb ?? "—"}
                      </td>
                      <td className="px-3 py-2">
                        {!viewer.hasSample
                          ? "—"
                          : viewer.sampleFilePresent === false
                            ? "MISSING"
                            : "ok"}
                      </td>
                      <td className="px-3 py-2">
                        {viewer.hasGuide ? "yes" : "no"}
                      </td>
                      <td className="px-3 py-2">
                        {viewer.hasDescription ? "ok" : "none"}
                        {!viewer.indexable && (
                          <span className="ml-1 text-xs text-on-surface-variant">
                            noindex
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "blog" && (
            <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
              <table className="w-full text-sm">
                <thead className="bg-surface-container-low text-on-surface-variant">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">Article</th>
                    <th className="text-left px-3 py-2 font-semibold">State</th>
                    <th className="text-left px-3 py-2 font-semibold">Meta</th>
                    <th className="text-left px-3 py-2 font-semibold">Links viewer</th>
                  </tr>
                </thead>
                <tbody>
                  {data.blog.map((article) => (
                    <tr key={article.slug} className="border-t border-outline-variant/20">
                      <td className="px-3 py-2">
                        <Link
                          href={`/blog/${article.slug}`}
                          className="text-primary no-underline hover:underline"
                        >
                          {article.title}
                        </Link>
                      </td>
                      <td className="px-3 py-2">
                        {article.published ? "published" : "draft"}
                      </td>
                      <td className="px-3 py-2">
                        {article.hasDescription ? "ok" : "none"}
                      </td>
                      <td className="px-3 py-2">
                        {article.linksToViewer ? "yes" : "no"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
