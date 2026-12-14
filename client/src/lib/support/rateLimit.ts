/**
 * In-memory rate limiting for the public support endpoints.
 *
 * The widget sits on marketing pages, so a visitor with no account has to be
 * able to ask a question. That means these endpoints are limited by IP rather
 * than by user, and an LLM call is expensive enough that an unlimited public
 * endpoint would be an invitation.
 *
 * In-memory is a deliberate trade: FileViewerHub runs as a single pm2 process
 * on one VPS, so one map is the whole picture. If the deployment is ever
 * scaled to multiple instances each would keep its own counters and the
 * effective limit would multiply by the instance count — at which point this
 * should move to a shared store.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Stop the map growing without bound on a long-running process. */
let lastSweep = Date.now();
const SWEEP_INTERVAL_MS = 5 * 60_000;

function sweep(now: number): void {
  if (now - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export interface RateLimitResult {
  ok: boolean;
  /** Seconds until the window resets, for the Retry-After header. */
  retryAfter: number;
  remaining: number;
}

/**
 * Consume one unit from `key`'s bucket.
 *
 * @param key    Caller identity, already namespaced by endpoint.
 * @param windowMs Length of the window.
 * @param limit  Requests permitted per window.
 */
export function rateLimit(
  key: string,
  windowMs: number,
  limit: number,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0, remaining: limit - 1 };
  }

  if (existing.count >= limit) {
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      remaining: 0,
    };
  }

  existing.count += 1;
  return {
    ok: true,
    retryAfter: 0,
    remaining: Math.max(0, limit - existing.count),
  };
}

/**
 * Best-effort client IP.
 *
 * Behind nginx on the VPS the socket address is always localhost, so the
 * forwarded headers are the only useful signal. They are spoofable by a
 * determined caller, which is why this is rate limiting and not access
 * control.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip") ??
    "unknown"
  );
}

/** 429 response with the right header, for a failed limit check. */
export function tooManyRequests(result: RateLimitResult, message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status: 429,
    headers: {
      "Content-Type": "application/json",
      "Retry-After": String(result.retryAfter),
    },
  });
}
