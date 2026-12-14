"use client";

/**
 * Report an unsupported format, so the admin dashboard can rank what to
 * build next.
 *
 * Fire and forget by design: the visitor already has a clear message about
 * the format not being supported, and a failed telemetry call must never
 * turn into a second error in front of them. Only the extension and a coarse
 * size bucket leave the browser — never the filename.
 */
export function reportUnsupportedFormat(
  file: { name: string; size: number },
  source: "chat" | "dropzone" | "nav",
): void {
  const extension = file.name.includes(".")
    ? (file.name.split(".").pop() ?? "").toLowerCase()
    : "";
  if (!extension) return;

  try {
    const body = JSON.stringify({ extension, sizeBytes: file.size, source });

    // sendBeacon survives the navigation that usually follows, and does not
    // hold the page open. fetch with keepalive is the fallback.
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/format-requests", blob)) return;
    }

    void fetch("/api/format-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never worth surfacing.
  }
}
