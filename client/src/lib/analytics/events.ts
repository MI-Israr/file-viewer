"use client";

/**
 * FileViewerHub's own event pipeline.
 *
 * Exists because the dashboard could not be built without it: usage went to
 * GA4 and errors went to Sentry, and neither can be joined against our own
 * tables. This writes to a table we can query.
 *
 * What it does NOT send, ever:
 *  - filenames, file paths, or any file contents
 *  - raw parser error strings (only our own error codes)
 *  - IP addresses (the server uses them to rate limit, then discards them)
 *  - a persistent visitor id
 *
 * The session id is a random value in sessionStorage. It dies with the tab,
 * is not a cookie, and cannot link two visits. It exists so questions like
 * "how many people reached the viewer" can be answered at all, instead of
 * only "how many events happened". Keeping it tab-scoped is the deliberate
 * trade: no cross-session tracking, at the cost of not being able to measure
 * returning visitors.
 *
 * Events are queued and flushed in batches, so a burst of parse events does
 * not become a burst of requests, and a flush is never on the critical path
 * of anything the visitor is doing.
 */

const SESSION_KEY = "fvh:session";
const FLUSH_INTERVAL_MS = 5000;
const MAX_QUEUE = 25;
/** Search terms and slugs are bounded; nothing here needs to be long. */
const MAX_LABEL = 80;

/** The only names the server accepts. Kept in step with the API route. */
export type EventName =
  | "viewer_open"
  | "parse_success"
  | "parse_error"
  | "viewer_click"
  | "search"
  | "blog_read"
  | "file_saved"
  | "file_shared"
  | "embed_view";

export interface EventInput {
  name: EventName;
  viewerId?: string | null;
  extension?: string | null;
  sizeBucket?: string | null;
  errorCode?: string | null;
  phase?: string | null;
  durationMs?: number | null;
  source?: string | null;
  label?: string | null;
  value?: number | null;
}

let queue: EventInput[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let listenersBound = false;

/**
 * Tab-scoped random id.
 *
 * crypto.randomUUID is not available in every browser this site supports, so
 * there is a fallback. A blocked sessionStorage returns null and events are
 * still recorded, just without session grouping.
 */
function sessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const fresh =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    window.sessionStorage.setItem(SESSION_KEY, fresh);
    return fresh;
  } catch {
    return null;
  }
}

function currentRoute(): string | null {
  if (typeof window === "undefined") return null;
  // Pathname only: a query string can carry anything.
  return window.location.pathname.slice(0, 200);
}

function send(batch: EventInput[]): void {
  if (batch.length === 0) return;

  const body = JSON.stringify({
    sessionId: sessionId(),
    route: currentRoute(),
    events: batch,
  });

  try {
    // sendBeacon survives the page going away, which is exactly when the
    // last batch tends to be flushed.
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/events", blob)) return;
    }
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Telemetry must never surface an error to the visitor.
  }
}

export function flushEvents(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  const batch = queue;
  queue = [];
  send(batch);
}

function bindFlushListeners(): void {
  if (listenersBound || typeof document === "undefined") return;
  listenersBound = true;

  // pagehide rather than unload: it fires on mobile Safari's page cache,
  // where unload does not.
  window.addEventListener("pagehide", flushEvents);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushEvents();
  });
}

/** Queue one event. Safe to call from anywhere, including render paths. */
export function trackAppEvent(input: EventInput): void {
  if (typeof window === "undefined") return;

  bindFlushListeners();

  queue.push({
    ...input,
    viewerId: input.viewerId?.toLowerCase().slice(0, 40) ?? null,
    extension:
      input.extension?.replace(/^\./, "").toLowerCase().slice(0, 12) ?? null,
    label: input.label?.slice(0, MAX_LABEL) ?? null,
  });

  // A long-lived tab could otherwise hold events indefinitely.
  if (queue.length >= MAX_QUEUE) {
    flushEvents();
    return;
  }

  if (!timer) {
    timer = setTimeout(flushEvents, FLUSH_INTERVAL_MS);
  }
}

/* ------------------------------------------------------------ parse timing */

/**
 * How long a file took to open, from the visitor's point of view.
 *
 * Marked once at the single entry point every file load goes through
 * (ViewerPageLayout.handleFileSelect), so it covers drops, the file picker,
 * sample files and files handed over from another page alike. Consumed by
 * the first success or failure, so a stale mark cannot be attributed to an
 * unrelated later parse.
 */
let parseStartedAt: number | null = null;

export function markParseStart(): void {
  parseStartedAt = Date.now();
}

/** Elapsed milliseconds since the mark, clearing it. Null if unmarked. */
export function consumeParseDuration(): number | null {
  if (parseStartedAt === null) return null;
  const elapsed = Date.now() - parseStartedAt;
  parseStartedAt = null;
  // A gap this large means the mark was never really for this parse.
  if (elapsed < 0 || elapsed > 600_000) return null;
  return elapsed;
}
