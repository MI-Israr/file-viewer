"use client";

import { MdDownload } from "react-icons/md";

/**
 * CSV exports.
 *
 * Plain links rather than fetch-and-save: the browser handles the download,
 * the Content-Disposition header names the file, and nothing has to be held
 * in memory on the client.
 */

const DATASETS: Array<{ id: string; label: string; note?: string }> = [
  { id: "viewers", label: "Viewer analytics" },
  { id: "errors", label: "Error log" },
  { id: "searches", label: "Search terms" },
  { id: "formats", label: "Requested formats" },
  { id: "blog", label: "Blog reads" },
  { id: "browsers", label: "Browsers and devices" },
  { id: "users", label: "Registered users", note: "Includes email addresses" },
  { id: "tickets", label: "Support tickets", note: "Includes email addresses" },
  { id: "feedback", label: "Feedback" },
  { id: "audit", label: "Admin activity" },
];

export default function ExportPanel({ days = 30 }: { days?: number }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">
        Export
      </h2>
      <div className="flex flex-wrap gap-2">
        {DATASETS.map((dataset) => (
          <a
            key={dataset.id}
            href={`/api/admin/export?dataset=${dataset.id}&days=${days}`}
            title={dataset.note}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container transition-colors no-underline text-on-surface"
          >
            <MdDownload className="text-base" />
            {dataset.label}
          </a>
        ))}
      </div>
      <p className="text-xs text-on-surface-variant">
        CSV, UTF-8 with a byte-order mark so Excel reads accents correctly.
        Values are escaped against spreadsheet formula injection, because
        search terms are visitor-supplied. Every export is recorded in the
        audit log, and two of these contain email addresses.
      </p>
    </section>
  );
}
