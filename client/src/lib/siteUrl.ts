/**
 * Resolving the site's own public origin.
 *
 * Two things make `request.nextUrl.origin` and `window.location.origin`
 * unreliable here:
 *
 *  - `next dev --hostname 0.0.0.0` produces the origin `http://0.0.0.0:3000`.
 *    That is a bind address, not an address a browser can navigate to, and
 *    Firefox refuses it outright. Auth redirects built from it dead-end.
 *  - In production the app sits behind nginx on the VPS, so the request the
 *    Node process sees is for localhost. Only the forwarded headers carry
 *    the origin the visitor actually used.
 *
 * Set NEXT_PUBLIC_SITE_URL to remove all guesswork; the fallbacks exist so a
 * missing variable degrades instead of breaking sign-in.
 */

/** Bind addresses that are never reachable as a browser origin. */
const UNREACHABLE_HOSTS = ["0.0.0.0", "[::]", "::"];

function normalizeHost(host: string): string {
  const [hostname, port] = host.split(":");
  if (UNREACHABLE_HOSTS.includes(hostname)) {
    return port ? `localhost:${port}` : "localhost";
  }
  return host;
}

/** Hosts served over plain http during local development. */
function isLocalHost(host: string): boolean {
  return host.startsWith("localhost") || host.startsWith("127.0.0.1");
}

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/** Configured public origin, if the deployment set one. */
export function getConfiguredSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return configured ? trimTrailingSlash(configured) : "";
}

/**
 * The origin to use in links built in the browser (OAuth and email
 * redirects). Prefers the configured value so a developer browsing on an
 * odd host cannot bake that host into a confirmation email.
 */
export function getClientSiteUrl(): string {
  const configured = getConfiguredSiteUrl();
  if (configured) return configured;
  if (typeof window === "undefined") return "";

  const { protocol, host } = window.location;
  return `${protocol}//${normalizeHost(host)}`;
}

/**
 * The origin to use for server-side redirects. Trusts the forwarded headers
 * set by the reverse proxy, then the Host header, then the request URL.
 */
export function getRequestOrigin(request: Request): string {
  const configured = getConfiguredSiteUrl();
  if (configured) return configured;

  const headers = request.headers;
  const forwardedHost = headers.get("x-forwarded-host");
  const host = forwardedHost || headers.get("host");

  if (host) {
    // Normalize before choosing the scheme: "0.0.0.0:3000" becomes
    // "localhost:3000", which is served over http, not https.
    const normalized = normalizeHost(host);
    // x-forwarded-proto carries a bare scheme ("https"), and a chain of
    // proxies can make it a comma-separated list; the first entry is the
    // scheme the client actually used.
    const forwardedProto = headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();
    const proto = forwardedProto || (isLocalHost(normalized) ? "http" : "https");
    return `${proto}://${normalized}`;
  }

  const url = new URL(request.url);
  return `${url.protocol}//${normalizeHost(url.host)}`;
}
