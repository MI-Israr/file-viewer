import { createSign } from "node:crypto";

/**
 * Google service-account auth, by hand.
 *
 * The `googleapis` SDK is ~50MB of generated clients for an app that needs
 * exactly two read-only endpoints. A service-account JWT is about forty
 * lines of `node:crypto`, so that is what this is.
 *
 * One service account can serve both APIs:
 *  - GA4 Data API, for traffic sources. Grant the account Viewer on the GA4
 *    property.
 *  - Search Console API, for impressions and clicks. Add the account as a
 *    restricted user on the property.
 *
 * With no credentials configured, every function here reports "not
 * configured" and the dashboard says what to set. Nothing throws.
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";

/** Read-only on both APIs. Nothing here should ever need write access. */
const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
].join(" ");

interface ServiceAccount {
  clientEmail: string;
  privateKey: string;
}

/**
 * The key can be supplied two ways, because both are awkward in their own
 * way: the whole JSON blob (easiest to paste, but needs escaping in an env
 * file) or the two fields separately.
 */
function serviceAccount(): ServiceAccount | null {
  const json = process.env.GOOGLE_SERVICE_ACCOUNT_JSON ?? "";
  if (json) {
    try {
      const parsed = JSON.parse(json);
      if (parsed.client_email && parsed.private_key) {
        return {
          clientEmail: parsed.client_email,
          // Env files cannot hold real newlines, so "\n" is conventional.
          privateKey: String(parsed.private_key).replace(/\\n/g, "\n"),
        };
      }
    } catch {
      return null;
    }
  }

  const email = process.env.GOOGLE_CLIENT_EMAIL ?? "";
  const key = (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
  if (email && key) return { clientEmail: email, privateKey: key };

  return null;
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

/** Cached until shortly before expiry; these tokens last an hour. */
let cachedToken: { value: string; expiresAt: number } | null = null;

async function accessToken(): Promise<string | null> {
  const account = serviceAccount();
  if (!account) return null;

  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(
    JSON.stringify({
      iss: account.clientEmail,
      scope: SCOPES,
      aud: TOKEN_URL,
      iat: now,
      exp: now + 3600,
    }),
  );

  let signature: string;
  try {
    const signer = createSign("RSA-SHA256");
    signer.update(`${header}.${claims}`);
    signature = base64Url(signer.sign(account.privateKey));
  } catch {
    // A malformed key is a configuration error, not a runtime failure.
    return null;
  }

  try {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${header}.${claims}.${signature}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const body = await response.json();
    if (!body.access_token) return null;

    cachedToken = {
      value: body.access_token,
      expiresAt: Date.now() + (Number(body.expires_in) || 3600) * 1000,
    };
    return cachedToken.value;
  } catch {
    return null;
  }
}

export interface GoogleStatus {
  credentials: boolean;
  ga4Property: boolean;
  searchConsoleSite: boolean;
}

export function googleStatus(): GoogleStatus {
  return {
    credentials: serviceAccount() !== null,
    ga4Property: Boolean(process.env.GA4_PROPERTY_ID),
    searchConsoleSite: Boolean(process.env.SEARCH_CONSOLE_SITE_URL),
  };
}

export type GoogleResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "not-configured" | "auth-failed" | "request-failed"; detail?: string };

export interface TrafficSource {
  channel: string;
  sessions: number;
  users: number;
  engagementRate: number | null;
}

export interface LandingPage {
  page: string;
  sessions: number;
}

export interface TrafficData {
  sources: TrafficSource[];
  landingPages: LandingPage[];
  countries: Array<{ country: string; sessions: number }>;
  devices: Array<{ device: string; sessions: number }>;
}

/**
 * Traffic sources from the GA4 Data API.
 *
 * Read from GA rather than reconstructed from our own events on purpose:
 * referrer and campaign attribution is a genuinely hard problem that GA has
 * already solved, and duplicating it badly would produce numbers nobody
 * should trust.
 */
export async function fetchTrafficSources(
  days = 30,
): Promise<GoogleResult<TrafficData>> {
  const property = process.env.GA4_PROPERTY_ID ?? "";
  if (!property || !serviceAccount()) {
    return { ok: false, reason: "not-configured" };
  }

  const token = await accessToken();
  if (!token) return { ok: false, reason: "auth-failed" };

  const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${property}/runReport`;
  const dateRanges = [{ startDate: `${days}daysAgo`, endDate: "today" }];

  const run = async (
    dimension: string,
    metrics: string[],
    limit: number,
  ): Promise<Array<Record<string, string>>> => {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dateRanges,
        dimensions: [{ name: dimension }],
        metrics: metrics.map((name) => ({ name })),
        limit,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`GA4 ${dimension}: ${response.status}`);
    const body = await response.json();
    return (body.rows ?? []).map(
      (row: { dimensionValues?: Array<{ value: string }>; metricValues?: Array<{ value: string }> }) => ({
        key: row.dimensionValues?.[0]?.value ?? "(none)",
        m0: row.metricValues?.[0]?.value ?? "0",
        m1: row.metricValues?.[1]?.value ?? "0",
        m2: row.metricValues?.[2]?.value ?? "0",
      }),
    );
  };

  try {
    const [channels, pages, countries, devices] = await Promise.all([
      run("sessionDefaultChannelGroup", ["sessions", "totalUsers", "engagementRate"], 20),
      run("landingPage", ["sessions"], 25),
      run("country", ["sessions"], 15),
      run("deviceCategory", ["sessions"], 5),
    ]);

    return {
      ok: true,
      data: {
        sources: channels.map((row) => ({
          channel: row.key,
          sessions: Number(row.m0) || 0,
          users: Number(row.m1) || 0,
          engagementRate: row.m2 ? Math.round(Number(row.m2) * 1000) / 10 : null,
        })),
        landingPages: pages.map((row) => ({
          page: row.key,
          sessions: Number(row.m0) || 0,
        })),
        countries: countries.map((row) => ({
          country: row.key,
          sessions: Number(row.m0) || 0,
        })),
        devices: devices.map((row) => ({
          device: row.key,
          sessions: Number(row.m0) || 0,
        })),
      },
    };
  } catch (err) {
    return {
      ok: false,
      reason: "request-failed",
      detail: err instanceof Error ? err.message : undefined,
    };
  }
}

export interface SearchQuery {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface SeoData {
  totals: { clicks: number; impressions: number; ctr: number; position: number };
  queries: SearchQuery[];
  pages: Array<{ page: string; clicks: number; impressions: number; position: number }>;
}

/** Clicks, impressions, CTR and position from Search Console. */
export async function fetchSearchConsole(
  days = 28,
): Promise<GoogleResult<SeoData>> {
  const site = process.env.SEARCH_CONSOLE_SITE_URL ?? "";
  if (!site || !serviceAccount()) {
    return { ok: false, reason: "not-configured" };
  }

  const token = await accessToken();
  if (!token) return { ok: false, reason: "auth-failed" };

  // Search Console data lags by two to three days; asking for "today" just
  // returns empty rows and looks like a broken integration.
  const end = new Date(Date.now() - 3 * 86_400_000);
  const start = new Date(end.getTime() - days * 86_400_000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  const endpoint = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`;

  const run = async (dimensions: string[], rowLimit: number) => {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate: iso(start),
        endDate: iso(end),
        dimensions,
        rowLimit,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new Error(`Search Console ${dimensions.join(",")}: ${response.status}`);
    }
    const body = await response.json();
    return (body.rows ?? []) as Array<{
      keys?: string[];
      clicks?: number;
      impressions?: number;
      ctr?: number;
      position?: number;
    }>;
  };

  try {
    const [queries, pages, totals] = await Promise.all([
      run(["query"], 50),
      run(["page"], 50),
      run([], 1),
    ]);

    const total = totals[0];
    return {
      ok: true,
      data: {
        totals: {
          clicks: total?.clicks ?? 0,
          impressions: total?.impressions ?? 0,
          ctr: total?.ctr ? Math.round(total.ctr * 1000) / 10 : 0,
          position: total?.position ? Math.round(total.position * 10) / 10 : 0,
        },
        queries: queries.map((row) => ({
          query: row.keys?.[0] ?? "",
          clicks: row.clicks ?? 0,
          impressions: row.impressions ?? 0,
          ctr: row.ctr ? Math.round(row.ctr * 1000) / 10 : 0,
          position: row.position ? Math.round(row.position * 10) / 10 : 0,
        })),
        pages: pages.map((row) => ({
          page: row.keys?.[0] ?? "",
          clicks: row.clicks ?? 0,
          impressions: row.impressions ?? 0,
          position: row.position ? Math.round(row.position * 10) / 10 : 0,
        })),
      },
    };
  } catch (err) {
    return {
      ok: false,
      reason: "request-failed",
      detail: err instanceof Error ? err.message : undefined,
    };
  }
}
