/**
 * Server-side validation for the events ingest endpoint.
 *
 * Extracted from the route so it can be tested directly. The route is a thin
 * wrapper: rate limit, resolve the user, call these, insert.
 */

/** The complete set of accepted names. Adding one is a deliberate act. */
export const ALLOWED_NAMES = new Set([
  "viewer_open",
  "parse_success",
  "parse_error",
  "viewer_click",
  "search",
  "blog_read",
  "file_saved",
  "file_shared",
  "embed_view",
]);

export const ALLOWED_SOURCES = new Set([
  "nav",
  "home",
  "megamenu",
  "toolbox",
  "search",
  "blog",
  "category",
  "chat",
  "footer",
  "related",
]);

export const MAX_EVENTS_PER_REQUEST = 25;

export interface UserAgentFamilies {
  browser: string;
  os: string;
  device: string;
}

/**
 * Coarse families only.
 *
 * A full user-agent string is a fingerprint, and the dashboard only ever
 * asks "does this break in Safari" — which needs the family, not the build.
 */
export function parseUserAgent(ua: string): UserAgentFamilies {
  const s = (ua ?? "").toLowerCase();

  // Order matters: Edge and Opera both claim to be Chrome, and Chrome
  // claims to be Safari.
  const browser = /edg\//.test(s)
    ? "Edge"
    : /opr\/|opera/.test(s)
      ? "Opera"
      : /firefox|fxios/.test(s)
        ? "Firefox"
        : /chrome|crios/.test(s)
          ? "Chrome"
          : /safari/.test(s)
            ? "Safari"
            : "Other";

  const os = /windows/.test(s)
    ? "Windows"
    : /android/.test(s)
      ? "Android"
      : /iphone|ipad|ipod/.test(s)
        ? "iOS"
        : /mac os|macintosh/.test(s)
          ? "macOS"
          : /linux/.test(s)
            ? "Linux"
            : "Other";

  /*
   * Tablet before mobile, deliberately.
   *
   * An iPad's user-agent contains "Mobile/15E148", so checking for "mobile"
   * first files every iPad as a phone — which would have made the
   * desktop/mobile split in the dashboard quietly wrong.
   */
  const device = /ipad|tablet|playbook|silk/.test(s)
    ? "tablet"
    : /mobile|iphone|ipod|android.*mobile/.test(s)
      ? "mobile"
      : "desktop";

  return { browser, os, device };
}

/**
 * Trim, strip control characters, and bound the length.
 *
 * Control characters are removed rather than rejected because they are
 * almost always an accident of copy-paste, and dropping the whole event
 * would lose a real signal over a stray byte.
 */
export function clampString(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  let cleaned = "";
  for (const character of trimmed) {
    const code = character.codePointAt(0) ?? 0;
    if (code >= 32 && code !== 127) cleaned += character;
  }
  return cleaned.slice(0, max) || null;
}

export function clampInt(
  value: unknown,
  min: number,
  max: number,
): number | null {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

/** Pathname only: a query string or hash can carry anything. */
export function clampRoute(value: unknown): string | null {
  const raw = clampString(value, 200);
  if (!raw) return null;
  return raw.split(/[?#]/)[0] || null;
}

export function clampExtension(value: unknown): string | null {
  const raw = clampString(value, 16);
  if (!raw) return null;
  return (
    raw.replace(/^\./, "").replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 12) ||
    null
  );
}

export interface EventRow {
  name: string;
  viewer_id: string | null;
  extension: string | null;
  size_bucket: string | null;
  error_code: string | null;
  phase: string | null;
  duration_ms: number | null;
  source: string | null;
  label: string | null;
  value: number | null;
}

/**
 * Validate one incoming event.
 *
 * Returns null when the event should be dropped, which is the case for any
 * name outside the allowlist. Without that the table becomes whatever a
 * caller feels like putting in it.
 */
export function normalizeEvent(entry: unknown): EventRow | null {
  if (!entry || typeof entry !== "object") return null;
  const e = entry as Record<string, unknown>;

  const name = clampString(e.name, 40);
  if (!name || !ALLOWED_NAMES.has(name)) return null;

  const source = clampString(e.source, 20);

  return {
    name,
    viewer_id: clampString(e.viewerId, 40)?.toLowerCase() ?? null,
    extension: clampExtension(e.extension),
    size_bucket: clampString(e.sizeBucket, 20),
    error_code: clampString(e.errorCode, 60),
    phase: clampString(e.phase, 30),
    duration_ms: clampInt(e.durationMs, 0, 600_000),
    source: source && ALLOWED_SOURCES.has(source) ? source : null,
    label: clampString(e.label, 80)?.toLowerCase() ?? null,
    value: clampInt(e.value, 0, 1_000_000),
  };
}
