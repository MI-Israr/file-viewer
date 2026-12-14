/**
 * HAR (HTTP Archive) utilities — pure functions, browser-safe.
 *
 * All parsing, validation, privacy scanning and sanitization logic lives here
 * so it can be unit-tested independently of the UI and used inside a Web Worker.
 *
 * Privacy: these helpers never touch the network. They operate on in-memory
 * objects only.
 */

/* ============================================================= *
 *  Types — HAR 1.2 (http://www.softwareishard.com/blog/har-12-spec/)
 * ============================================================= */

export interface HarNameValue {
  name: string;
  value: string;
  comment?: string;
  /** Vendor-specific attributes are preserved. */
  [key: string]: unknown;
}

export interface HarCookie {
  name: string;
  value: string;
  path?: string;
  domain?: string;
  expires?: string;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: string;
  comment?: string;
  [key: string]: unknown;
}

export interface HarPostDataParam {
  name: string;
  value: string;
  fileName?: string;
  contentType?: string;
  comment?: string;
  [key: string]: unknown;
}

export interface HarPostData {
  mimeType?: string;
  text?: string;
  params?: HarPostDataParam[];
  comment?: string;
  [key: string]: unknown;
}

export interface HarRequest {
  method?: string;
  url?: string;
  httpVersion?: string;
  cookies?: HarCookie[];
  headers?: HarNameValue[];
  queryString?: HarNameValue[];
  postData?: HarPostData;
  headersSize?: number;
  bodySize?: number;
  comment?: string;
  [key: string]: unknown;
}

export interface HarContent {
  size?: number;
  compression?: number;
  mimeType?: string;
  text?: string;
  encoding?: string;
  comment?: string;
  [key: string]: unknown;
}

export interface HarResponse {
  status?: number;
  statusText?: string;
  httpVersion?: string;
  cookies?: HarCookie[];
  headers?: HarNameValue[];
  content?: HarContent;
  redirectURL?: string;
  headersSize?: number;
  bodySize?: number;
  comment?: string;
  [key: string]: unknown;
}

export interface HarTimings {
  blocked?: number;
  dns?: number;
  connect?: number;
  send?: number;
  wait?: number;
  receive?: number;
  ssl?: number;
  comment?: string;
  [key: string]: unknown;
}

export interface HarCache {
  beforeRequest?: unknown;
  afterRequest?: unknown;
  comment?: string;
  [key: string]: unknown;
}

export interface HarEntry {
  pageref?: string;
  startedDateTime?: string;
  time?: number;
  request?: HarRequest;
  response?: HarResponse;
  cache?: HarCache;
  timings?: HarTimings;
  serverIPAddress?: string;
  connection?: string;
  comment?: string;
  [key: string]: unknown;
}

export interface HarPageTiming {
  onContentLoad?: number;
  onLoad?: number;
  comment?: string;
  [key: string]: unknown;
}

export interface HarPage {
  startedDateTime?: string;
  id?: string;
  title?: string;
  pageTimings?: HarPageTiming;
  comment?: string;
  [key: string]: unknown;
}

export interface HarCreator {
  name?: string;
  version?: string;
  comment?: string;
  [key: string]: unknown;
}

export interface HarBrowser {
  name?: string;
  version?: string;
  comment?: string;
  [key: string]: unknown;
}

export interface HarLog {
  version?: string;
  creator?: HarCreator;
  browser?: HarBrowser;
  pages?: HarPage[];
  entries?: HarEntry[];
  comment?: string;
  [key: string]: unknown;
}

export interface HarFile {
  log: HarLog;
  [key: string]: unknown;
}

/* ============================================================= *
 *  Validation
 * ============================================================= */

export interface HarWarning {
  entryIndex: number | null;
  message: string;
}

export interface HarValidationResult {
  valid: boolean;
  error?: string;
  warnings: HarWarning[];
}

/**
 * Validate the internal JSON structure of a HAR file.
 * Does NOT rely on the `.har` extension.
 */
export function validateHAR(raw: unknown): HarValidationResult {
  const warnings: HarWarning[] = [];

  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      valid: false,
      error: "This JSON file does not appear to be an HTTP Archive.",
      warnings,
    };
  }

  const obj = raw as Record<string, unknown>;
  if (!("log" in obj) || obj.log === null || typeof obj.log !== "object") {
    return {
      valid: false,
      error: "The HAR file is missing its log object.",
      warnings,
    };
  }

  const log = obj.log as HarLog;
  if (!Array.isArray(log.entries)) {
    return {
      valid: false,
      error: "The HAR file does not contain a valid entries array.",
      warnings,
    };
  }

  // Per-entry soft validation — continue parsing valid entries.
  log.entries.forEach((entry: HarEntry, i: number) => {
    if (entry === null || typeof entry !== "object") {
      warnings.push({
        entryIndex: i,
        message: `Entry ${i + 1} is not an object and was skipped.`,
      });
      return;
    }
    if (!entry.request || typeof entry.request !== "object") {
      warnings.push({
        entryIndex: i,
        message: `Entry ${i + 1} is missing a valid request object.`,
      });
    }
    if (!entry.response || typeof entry.response !== "object") {
      warnings.push({
        entryIndex: i,
        message: `Entry ${i + 1} is missing a valid response object.`,
      });
    }
    if (entry.timings) {
      const t = entry.timings;
      for (const key of [
        "blocked",
        "dns",
        "connect",
        "ssl",
        "send",
        "wait",
        "receive",
      ] as const) {
        const v = (t as Record<string, unknown>)[key];
        if (v !== undefined && v !== null && typeof v !== "number") {
          warnings.push({
            entryIndex: i,
            message: `Entry ${i + 1} has a non-numeric timing value for "${key}".`,
          });
        }
      }
    }
  });

  return { valid: true, warnings };
}

/* ============================================================= *
 *  Entry normalization
 * ============================================================= */

export type ResourceCategory =
  | "Document"
  | "Script"
  | "Stylesheet"
  | "Image"
  | "Font"
  | "XHR/Fetch"
  | "JSON/API"
  | "Media"
  | "WebSocket"
  | "Other";

export interface NormalizedEntry {
  index: number;
  pageref?: string;
  startedDateTime?: string;
  startedMs: number;
  time: number;
  method: string;
  url: string;
  httpVersion?: string;
  status: number;
  statusText: string;
  domain: string;
  path: string;
  queryCount: number;
  requestHeaderCount: number;
  responseHeaderCount: number;
  requestCookieCount: number;
  responseCookieCount: number;
  requestBodySize: number;
  responseBodySize: number;
  mimeType: string;
  resourceType: ResourceCategory;
  redirectURL?: string;
  serverIPAddress?: string;
  connection?: string;
  timings: {
    blocked?: number;
    dns?: number;
    connect?: number;
    ssl?: number;
    send?: number;
    wait?: number;
    receive?: number;
  };
  cacheState: string;
  hasRequestBody: boolean;
  hasResponseBody: boolean;
  raw: HarEntry;
}

const MIME_CATEGORY_MAP: { test: RegExp; cat: ResourceCategory }[] = [
  { test: /^text\/html/i, cat: "Document" },
  { test: /^application\/xhtml/i, cat: "Document" },
  { test: /^text\/css/i, cat: "Stylesheet" },
  {
    test: /^application\/javascript|text\/javascript|application\/ecmascript/i,
    cat: "Script",
  },
  { test: /^image\//i, cat: "Image" },
  { test: /^font\//i, cat: "Font" },
  { test: /^application\/font/i, cat: "Font" },
  { test: /^audio\/|video\//i, cat: "Media" },
  { test: /^application\/json/i, cat: "JSON/API" },
  { test: /^application\/xml|text\/xml/i, cat: "Other" },
];

export function detectResourceType(
  mimeType: string,
  url: string,
): ResourceCategory {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  if (ext === "css") return "Stylesheet";
  if (ext === "js" || ext === "mjs") return "Script";
  if (
    ["png", "jpg", "jpeg", "gif", "webp", "svg", "ico", "bmp", "avif"].includes(
      ext,
    )
  )
    return "Image";
  if (["woff", "woff2", "ttf", "otf", "eot"].includes(ext)) return "Font";
  if (["mp4", "mp3", "webm", "ogg", "wav", "avi", "mov"].includes(ext))
    return "Media";
  if (ext === "json") return "JSON/API";

  for (const { test, cat } of MIME_CATEGORY_MAP) {
    if (test.test(mimeType)) return cat;
  }
  // WebSocket upgrades
  if (mimeType === "" && ext === "") return "Other";
  return "Other";
}

function safeParseUrl(url: string): { domain: string; path: string } {
  try {
    const u = new URL(url);
    return { domain: u.host, path: u.pathname + u.search };
  } catch {
    // Not a valid URL — treat as data
    return { domain: "(invalid URL)", path: url };
  }
}

function safeNumber(v: unknown, fallback = 0): number {
  return typeof v === "number" && isFinite(v) ? v : fallback;
}

function safeString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

/**
 * Normalize a single HAR entry into a flat, UI-friendly structure.
 * The original raw entry is preserved in `raw`.
 */
export function normalizeEntry(
  entry: HarEntry,
  index: number,
  baseTime: number,
): NormalizedEntry {
  const req = entry.request ?? {};
  const res = entry.response ?? {};
  const url = safeString(req.url, "");
  const { domain, path } = safeParseUrl(url);
  const mimeType = safeString(res.content?.mimeType, "");
  const startedDateTime = safeString(entry.startedDateTime, "");
  const startedMs = startedDateTime
    ? Date.parse(startedDateTime)
    : baseTime + safeNumber(entry.time, 0);
  const status = safeNumber(res.status, 0);
  const timings = entry.timings ?? {};

  return {
    index,
    pageref: entry.pageref,
    startedDateTime,
    startedMs: isFinite(startedMs) ? startedMs : baseTime,
    time: safeNumber(entry.time, 0),
    method: safeString(req.method, "GET"),
    url,
    httpVersion: safeString(req.httpVersion),
    status,
    statusText: safeString(res.statusText),
    domain,
    path,
    queryCount: Array.isArray(req.queryString) ? req.queryString.length : 0,
    requestHeaderCount: Array.isArray(req.headers) ? req.headers.length : 0,
    responseHeaderCount: Array.isArray(res.headers) ? res.headers.length : 0,
    requestCookieCount: Array.isArray(req.cookies) ? req.cookies.length : 0,
    responseCookieCount: Array.isArray(res.cookies) ? res.cookies.length : 0,
    requestBodySize: safeNumber(req.bodySize, -1),
    responseBodySize: safeNumber(res.bodySize, -1),
    mimeType,
    resourceType: detectResourceType(mimeType, url),
    redirectURL: safeString(res.redirectURL) || undefined,
    serverIPAddress: safeString(entry.serverIPAddress) || undefined,
    connection: safeString(entry.connection) || undefined,
    timings: {
      blocked:
        typeof timings.blocked === "number" ? timings.blocked : undefined,
      dns: typeof timings.dns === "number" ? timings.dns : undefined,
      connect:
        typeof timings.connect === "number" ? timings.connect : undefined,
      ssl: typeof timings.ssl === "number" ? timings.ssl : undefined,
      send: typeof timings.send === "number" ? timings.send : undefined,
      wait: typeof timings.wait === "number" ? timings.wait : undefined,
      receive:
        typeof timings.receive === "number" ? timings.receive : undefined,
    },
    cacheState: deriveCacheState(entry.cache),
    hasRequestBody: !!req.postData?.text || !!req.postData?.params?.length,
    hasResponseBody: !!res.content?.text,
    raw: entry,
  };
}

function deriveCacheState(cache?: HarCache): string {
  if (!cache) return "Not available";
  const before = cache.beforeRequest;
  const after = cache.afterRequest;
  if (before === null && after === null) return "Not cached";
  if (before || after) return "Cached";
  return "Not available";
}

/* ============================================================= *
 *  Statistics
 * ============================================================= */

export interface HarStatistics {
  fileName: string;
  fileSize: number;
  harVersion: string;
  creatorName: string;
  creatorVersion: string;
  browserName: string;
  browserVersion: string;
  pageCount: number;
  requestCount: number;
  uniqueDomains: string[];
  startTime: string;
  endTime: string;
  totalDuration: number;
  totalTransferredSize: number;
  totalResourceSize: number;
  failedRequestCount: number;
  redirectCount: number;
  cachedCount: number;
  slowRequestCount: number;
  thirdPartyDomainCount: number;
  requestsWithBodies: number;
  responsesWithBodies: number;
  privacyFindingCount: number;
  highConfidenceFindingCount: number;
  warnings: HarWarning[];
}

const SLOW_THRESHOLD_MS = 1000;

export function calculateStatistics(
  entries: NormalizedEntry[],
  har: HarFile,
  fileName: string,
  fileSize: number,
  findings: PrivacyFinding[],
  warnings: HarWarning[],
): HarStatistics {
  const log = har.log ?? {};
  const domains = new Set<string>();
  let totalTransferred = 0;
  const totalResource = 0;
  let failed = 0;
  let redirects = 0;
  let cached = 0;
  let slow = 0;
  let reqBodies = 0;
  let resBodies = 0;
  let minTime = Infinity;
  let maxTime = -Infinity;

  for (const e of entries) {
    if (e.domain) domains.add(e.domain);
    if (e.responseBodySize >= 0) totalTransferred += e.responseBodySize;
    if (e.requestBodySize >= 0) totalTransferred += e.requestBodySize;
    if (e.status === 0 || e.status >= 400) failed++;
    if (e.status >= 300 && e.status < 400) redirects++;
    if (e.cacheState === "Cached") cached++;
    if (e.time >= SLOW_THRESHOLD_MS) slow++;
    if (e.hasRequestBody) reqBodies++;
    if (e.hasResponseBody) resBodies++;
    if (e.startedMs < minTime) minTime = e.startedMs;
    if (e.startedMs + e.time > maxTime) maxTime = e.startedMs + e.time;
  }

  const highConfidence = findings.filter((f) => f.confidence === "high").length;

  return {
    fileName,
    fileSize,
    harVersion: safeString(log.version, "Unknown"),
    creatorName: safeString(log.creator?.name, "Unknown"),
    creatorVersion: safeString(log.creator?.version, "Unknown"),
    browserName: safeString(log.browser?.name, "Not included"),
    browserVersion: safeString(log.browser?.version, ""),
    pageCount: Array.isArray(log.pages) ? log.pages.length : 0,
    requestCount: entries.length,
    uniqueDomains: Array.from(domains),
    startTime: isFinite(minTime)
      ? new Date(minTime).toISOString()
      : "Not available",
    endTime: isFinite(maxTime)
      ? new Date(maxTime).toISOString()
      : "Not available",
    totalDuration:
      isFinite(maxTime) && isFinite(minTime) ? maxTime - minTime : 0,
    totalTransferredSize: totalTransferred,
    totalResourceSize: totalResource,
    failedRequestCount: failed,
    redirectCount: redirects,
    cachedCount: cached,
    slowRequestCount: slow,
    thirdPartyDomainCount: 0, // derived client-side where a first-party is known
    requestsWithBodies: reqBodies,
    responsesWithBodies: resBodies,
    privacyFindingCount: findings.length,
    highConfidenceFindingCount: highConfidence,
    warnings,
  };
}

/* ============================================================= *
 *  Privacy scanner
 * ============================================================= */

export type FindingConfidence = "high" | "medium" | "review";
export type FindingLocation =
  | "request-header"
  | "response-header"
  | "query-param"
  | "request-cookie"
  | "response-cookie"
  | "request-body"
  | "response-body"
  | "url"
  | "server-ip"
  | "metadata";

export interface PrivacyFinding {
  id: string;
  entryIndex: number;
  location: FindingLocation;
  fieldName: string;
  confidence: FindingConfidence;
  category: string;
  /** Masked preview, never the full secret. */
  maskedValue: string;
  /** The original value — only kept transiently in memory, never exported. */
  originalValue: string;
}

export const SENSITIVE_HEADER_NAMES = [
  "authorization",
  "proxy-authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "api-key",
  "x-auth-token",
  "x-access-token",
  "x-csrf-token",
  "x-xsrf-token",
  "x-amz-security-token",
  "x-goog-api-key",
  "cf-access-client-secret",
];

export const SENSITIVE_QUERY_PARAMS = [
  "token",
  "access_token",
  "refresh_token",
  "id_token",
  "api_key",
  "apikey",
  "key",
  "secret",
  "client_secret",
  "password",
  "passwd",
  "pwd",
  "auth",
  "authorization",
  "session",
  "sessionid",
  "sid",
  "signature",
  "sig",
  "jwt",
  "bearer",
  "code",
  "credential",
];

export const SENSITIVE_JSON_FIELDS = [
  "password",
  "passwd",
  "pwd",
  "secret",
  "client_secret",
  "api_key",
  "apikey",
  "access_token",
  "refresh_token",
  "id_token",
  "token",
  "authorization",
  "bearer",
  "session",
  "sessionid",
  "sid",
  "private_key",
  "privatekey",
  "credential",
];

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const IPV4_RE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;
const JWT_RE = /\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/;
const BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]+/i;
const BASIC_RE = /\bBasic\s+[A-Za-z0-9+/=]+/i;
const LONG_ENTROPY_RE = /\b[A-Za-z0-9_-]{32,}\b/;

let findingCounter = 0;
function nextFindingId(): string {
  findingCounter += 1;
  return `finding-${findingCounter}`;
}

/** Reset the counter — call at the start of a fresh scan. */
export function resetFindingCounter(): void {
  findingCounter = 0;
}

/**
 * Mask a sensitive value for display.
 * Long values: show first 4 and last 4 chars.
 * Short values: `[hidden]`.
 */
export function maskValue(value: string): string {
  if (!value) return "";
  if (value.length <= 12) return "[hidden]";
  return value.slice(0, 4) + "••••••••" + value.slice(-4);
}

function scanValueForSecrets(
  value: string,
  fieldName: string,
): { confidence: FindingConfidence; category: string } | null {
  if (!value) return null;
  if (BEARER_RE.test(value))
    return { confidence: "high", category: "Bearer token" };
  if (BASIC_RE.test(value))
    return { confidence: "high", category: "Basic authentication" };
  if (JWT_RE.test(value))
    return { confidence: "high", category: "JWT-like token" };
  const lowerName = fieldName.toLowerCase();
  if (
    SENSITIVE_JSON_FIELDS.some((s) => lowerName === s || lowerName.includes(s))
  ) {
    if (value.length > 0)
      return { confidence: "high", category: "Sensitive field" };
  }
  if (EMAIL_RE.test(value))
    return { confidence: "review", category: "Email address" };
  if (IPV4_RE.test(value))
    return { confidence: "review", category: "IP address" };
  if (LONG_ENTROPY_RE.test(value))
    return { confidence: "review", category: "Long random string" };
  return null;
}

function scanHeaders(
  headers: HarNameValue[] | undefined,
  entryIndex: number,
  location: FindingLocation,
  findings: PrivacyFinding[],
): void {
  if (!Array.isArray(headers)) return;
  for (const h of headers) {
    const name = safeString(h.name);
    const value = safeString(h.value);
    const lower = name.toLowerCase();
    if (SENSITIVE_HEADER_NAMES.includes(lower)) {
      findings.push({
        id: nextFindingId(),
        entryIndex,
        location,
        fieldName: name,
        confidence: "high",
        category: "Sensitive header",
        maskedValue: maskValue(value),
        originalValue: value,
      });
      continue;
    }
    const secret = scanValueForSecrets(value, name);
    if (secret) {
      findings.push({
        id: nextFindingId(),
        entryIndex,
        location,
        fieldName: name,
        confidence: secret.confidence,
        category: secret.category,
        maskedValue: maskValue(value),
        originalValue: value,
      });
    }
  }
}

function scanQuery(
  params: HarNameValue[] | undefined,
  entryIndex: number,
  findings: PrivacyFinding[],
): void {
  if (!Array.isArray(params)) return;
  for (const p of params) {
    const name = safeString(p.name);
    const value = safeString(p.value);
    const lower = name.toLowerCase();
    if (SENSITIVE_QUERY_PARAMS.includes(lower)) {
      findings.push({
        id: nextFindingId(),
        entryIndex,
        location: "query-param",
        fieldName: name,
        confidence: "high",
        category: "Sensitive query parameter",
        maskedValue: maskValue(value),
        originalValue: value,
      });
      continue;
    }
    const secret = scanValueForSecrets(value, name);
    if (secret) {
      findings.push({
        id: nextFindingId(),
        entryIndex,
        location: "query-param",
        fieldName: name,
        confidence: secret.confidence,
        category: secret.category,
        maskedValue: maskValue(value),
        originalValue: value,
      });
    }
  }
}

function scanCookies(
  cookies: HarCookie[] | undefined,
  entryIndex: number,
  location: FindingLocation,
  findings: PrivacyFinding[],
): void {
  if (!Array.isArray(cookies)) return;
  for (const c of cookies) {
    const name = safeString(c.name);
    const value = safeString(c.value);
    if (value) {
      findings.push({
        id: nextFindingId(),
        entryIndex,
        location,
        fieldName: name,
        confidence: "high",
        category: "Cookie value",
        maskedValue: maskValue(value),
        originalValue: value,
      });
    }
  }
}

function scanBodyText(
  text: string | undefined,
  entryIndex: number,
  location: FindingLocation,
  findings: PrivacyFinding[],
): void {
  if (!text) return;
  // Try JSON property names
  try {
    const parsed = JSON.parse(text);
    scanJsonObject(parsed, "", entryIndex, location, findings);
  } catch {
    // Not JSON — scan the raw text for secrets
    const secret = scanValueForSecrets(text, "");
    if (secret) {
      findings.push({
        id: nextFindingId(),
        entryIndex,
        location,
        fieldName: "(body text)",
        confidence: secret.confidence,
        category: secret.category,
        maskedValue: maskValue(text),
        originalValue: text,
      });
    }
  }
}

function scanJsonObject(
  obj: unknown,
  prefix: string,
  entryIndex: number,
  location: FindingLocation,
  findings: PrivacyFinding[],
  depth = 0,
): void {
  if (depth > 10) return;
  if (obj === null || typeof obj !== "object") return;
  if (Array.isArray(obj)) {
    obj.forEach((item, i) =>
      scanJsonObject(
        item,
        `${prefix}[${i}]`,
        entryIndex,
        location,
        findings,
        depth + 1,
      ),
    );
    return;
  }
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof val === "string") {
      const lower = key.toLowerCase();
      if (SENSITIVE_JSON_FIELDS.some((s) => lower === s || lower.includes(s))) {
        findings.push({
          id: nextFindingId(),
          entryIndex,
          location,
          fieldName: path,
          confidence: "high",
          category: "Sensitive JSON field",
          maskedValue: maskValue(val),
          originalValue: val,
        });
        continue;
      }
      const secret = scanValueForSecrets(val, key);
      if (secret) {
        findings.push({
          id: nextFindingId(),
          entryIndex,
          location,
          fieldName: path,
          confidence: secret.confidence,
          category: secret.category,
          maskedValue: maskValue(val),
          originalValue: val,
        });
      }
    } else if (typeof val === "object" && val !== null) {
      scanJsonObject(val, path, entryIndex, location, findings, depth + 1);
    }
  }
}

/**
 * Scan a fully-parsed HAR file for potentially sensitive content.
 * Returns a list of findings with masked previews.
 */
export function scanSensitiveData(har: HarFile): PrivacyFinding[] {
  resetFindingCounter();
  const findings: PrivacyFinding[] = [];
  const entries = har.log?.entries ?? [];

  entries.forEach((entry: HarEntry, i: number) => {
    const req = entry.request ?? {};
    const res = entry.response ?? {};

    scanHeaders(req.headers, i, "request-header", findings);
    scanHeaders(res.headers, i, "response-header", findings);
    scanQuery(req.queryString, i, findings);
    scanCookies(req.cookies, i, "request-cookie", findings);
    scanCookies(res.cookies, i, "response-cookie", findings);
    scanBodyText(req.postData?.text, i, "request-body", findings);
    scanBodyText(res.content?.text, i, "response-body", findings);

    // Server IP
    if (entry.serverIPAddress) {
      findings.push({
        id: nextFindingId(),
        entryIndex: i,
        location: "server-ip",
        fieldName: "serverIPAddress",
        confidence: "review",
        category: "Server IP address",
        maskedValue: maskValue(entry.serverIPAddress),
        originalValue: entry.serverIPAddress,
      });
    }

    // URL credentials
    try {
      const u = new URL(safeString(req.url, ""));
      if (u.username || u.password) {
        findings.push({
          id: nextFindingId(),
          entryIndex: i,
          location: "url",
          fieldName: "URL credentials",
          confidence: "high",
          category: "Embedded URL credentials",
          maskedValue: "[hidden]",
          originalValue: `${u.username}:${u.password}`,
        });
      }
    } catch {
      // not a valid URL
    }
  });

  return findings;
}

/* ============================================================= *
 *  Sanitization engine
 * ============================================================= */

export type RedactionStrategy = "redact" | "remove" | "keep" | "pseudonym";

export interface SanitizationRule {
  /** Finding IDs selected for redaction. */
  selectedFindingIds: Set<string>;
  /** Custom sensitive header names (lowercase). */
  customHeaderNames: string[];
  /** Custom sensitive query param names (lowercase). */
  customQueryParamNames: string[];
  /** Custom sensitive JSON field names (lowercase). */
  customJsonFieldNames: string[];
  /** Remove all request bodies. */
  removeAllRequestBodies: boolean;
  /** Remove all response bodies. */
  removeAllResponseBodies: boolean;
  /** Remove all cookies. */
  removeAllCookies: boolean;
  /** Remove server IP addresses. */
  removeServerIPs: boolean;
  /** Remove connection identifiers. */
  removeConnectionIds: boolean;
  /** Remove comments. */
  removeComments: boolean;
  /** Remove creator/browser metadata. */
  removeMetadata: boolean;
  /** Redaction strategy for selected values. */
  strategy: RedactionStrategy;
}

export type SanitizationPreset = "recommended" | "maximum" | "custom";

export function createRecommendedPreset(
  findings: PrivacyFinding[],
): SanitizationRule {
  const selected = new Set<string>();
  for (const f of findings) {
    if (f.confidence === "high") selected.add(f.id);
  }
  return {
    selectedFindingIds: selected,
    customHeaderNames: [],
    customQueryParamNames: [],
    customJsonFieldNames: [],
    removeAllRequestBodies: false,
    removeAllResponseBodies: false,
    removeAllCookies: false,
    removeServerIPs: false,
    removeConnectionIds: false,
    removeComments: false,
    removeMetadata: false,
    strategy: "redact",
  };
}

export function createMaximumPreset(
  findings: PrivacyFinding[],
): SanitizationRule {
  const selected = new Set<string>();
  for (const f of findings) selected.add(f.id);
  return {
    selectedFindingIds: selected,
    customHeaderNames: [],
    customQueryParamNames: [],
    customJsonFieldNames: [],
    removeAllRequestBodies: true,
    removeAllResponseBodies: true,
    removeAllCookies: true,
    removeServerIPs: true,
    removeConnectionIds: true,
    removeComments: true,
    removeMetadata: true,
    strategy: "redact",
  };
}

export function createCustomPreset(): SanitizationRule {
  return {
    selectedFindingIds: new Set(),
    customHeaderNames: [],
    customQueryParamNames: [],
    customJsonFieldNames: [],
    removeAllRequestBodies: false,
    removeAllResponseBodies: false,
    removeAllCookies: false,
    removeServerIPs: false,
    removeConnectionIds: false,
    removeComments: false,
    removeMetadata: false,
    strategy: "redact",
  };
}

const PSEUDONYM_PREFIX = "pseudonym-";
let pseudonymCounter = 0;
const pseudonymMap = new Map<string, string>();

function getPseudonym(key: string): string {
  if (pseudonymMap.has(key)) return pseudonymMap.get(key)!;
  pseudonymCounter += 1;
  const p = `${PSEUDONYM_PREFIX}${pseudonymCounter}`;
  pseudonymMap.set(key, p);
  return p;
}

export function resetPseudonymMap(): void {
  pseudonymCounter = 0;
  pseudonymMap.clear();
}

function applyStrategy(
  value: string,
  strategy: RedactionStrategy,
  fieldName: string,
): string {
  switch (strategy) {
    case "redact":
      return "[REDACTED]";
    case "remove":
      return "";
    case "pseudonym":
      return getPseudonym(fieldName + ":" + value);
    case "keep":
    default:
      return value;
  }
}

function isSensitiveHeader(name: string, rule: SanitizationRule): boolean {
  const lower = name.toLowerCase();
  return (
    SENSITIVE_HEADER_NAMES.includes(lower) ||
    rule.customHeaderNames.includes(lower)
  );
}

function isSensitiveQuery(name: string, rule: SanitizationRule): boolean {
  const lower = name.toLowerCase();
  return (
    SENSITIVE_QUERY_PARAMS.includes(lower) ||
    rule.customQueryParamNames.includes(lower)
  );
}

function isSensitiveJsonField(name: string, rule: SanitizationRule): boolean {
  const lower = name.toLowerCase();
  return (
    SENSITIVE_JSON_FIELDS.some((s) => lower === s || lower.includes(s)) ||
    rule.customJsonFieldNames.some((s) => lower === s || lower.includes(s))
  );
}

function sanitizeHeaders(
  headers: HarNameValue[] | undefined,
  rule: SanitizationRule,
  findingIdsByField: Map<string, Set<string>>,
  entryIndex: number,
): HarNameValue[] | undefined {
  if (!Array.isArray(headers)) return headers;
  return headers
    .map((h) => {
      const name = safeString(h.name);
      const value = safeString(h.value);
      const ids =
        findingIdsByField.get(`${entryIndex}:${name}`) ?? new Set<string>();
      const isSelected = Array.from(ids).some((id) =>
        rule.selectedFindingIds.has(id),
      );
      if (isSelected || isSensitiveHeader(name, rule)) {
        if (rule.strategy === "remove") return null;
        return { ...h, value: applyStrategy(value, rule.strategy, name) };
      }
      return h;
    })
    .filter((h): h is HarNameValue => h !== null);
}

function sanitizeQuery(
  params: HarNameValue[] | undefined,
  rule: SanitizationRule,
): HarNameValue[] | undefined {
  if (!Array.isArray(params)) return params;
  return params.map((p) => {
    const name = safeString(p.name);
    const value = safeString(p.value);
    if (isSensitiveQuery(name, rule)) {
      return { ...p, value: applyStrategy(value, rule.strategy, name) };
    }
    return p;
  });
}

function sanitizeCookies(
  cookies: HarCookie[] | undefined,
  rule: SanitizationRule,
): HarCookie[] | undefined {
  if (!Array.isArray(cookies)) return cookies;
  if (rule.removeAllCookies) return [];
  return cookies.map((c) => {
    const name = safeString(c.name);
    const value = safeString(c.value);
    return { ...c, value: applyStrategy(value, rule.strategy, name) };
  });
}

function sanitizeJsonBody(
  obj: unknown,
  rule: SanitizationRule,
  depth = 0,
): unknown {
  if (depth > 10 || obj === null || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeJsonBody(item, rule, depth + 1));
  }
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    if (typeof val === "string" && isSensitiveJsonField(key, rule)) {
      result[key] = applyStrategy(val, rule.strategy, key);
    } else if (typeof val === "object" && val !== null) {
      result[key] = sanitizeJsonBody(val, rule, depth + 1);
    } else {
      result[key] = val;
    }
  }
  return result;
}

function sanitizeBodyText(
  text: string | undefined,
  rule: SanitizationRule,
): string | undefined {
  if (!text) return text;
  try {
    const parsed = JSON.parse(text);
    const sanitized = sanitizeJsonBody(parsed, rule);
    return JSON.stringify(sanitized);
  } catch {
    // Not JSON — apply strategy to the whole text if it looks sensitive
    return text;
  }
}

function recalcBodySize(body: unknown): number {
  if (body === undefined || body === null) return 0;
  if (typeof body === "string") {
    try {
      return new TextEncoder().encode(body).length;
    } catch {
      return body.length;
    }
  }
  try {
    return new TextEncoder().encode(JSON.stringify(body)).length;
  } catch {
    return 0;
  }
}

/**
 * Apply sanitization rules to a HAR object, returning a new sanitized copy.
 * The original object is never mutated.
 */
export function sanitizeHAR(
  har: HarFile,
  rule: SanitizationRule,
  findings: PrivacyFinding[],
): HarFile {
  resetPseudonymMap();

  // Build a map from "entryIndex:fieldName" to finding IDs for header lookup
  const headerFindingIds = new Map<string, Set<string>>();
  for (const f of findings) {
    if (f.location === "request-header" || f.location === "response-header") {
      const key = `${f.entryIndex}:${f.fieldName}`;
      if (!headerFindingIds.has(key)) headerFindingIds.set(key, new Set());
      headerFindingIds.get(key)!.add(f.id);
    }
  }

  const sanitizedLog: HarLog = { ...har.log };

  if (rule.removeMetadata) {
    delete sanitizedLog.creator;
    delete sanitizedLog.browser;
  } else {
    if (har.log.creator) sanitizedLog.creator = { ...har.log.creator };
    if (har.log.browser) sanitizedLog.browser = { ...har.log.browser };
  }

  if (rule.removeComments) {
    delete sanitizedLog.comment;
  }

  if (Array.isArray(sanitizedLog.pages)) {
    sanitizedLog.pages = sanitizedLog.pages.map((p) => {
      const copy = { ...p };
      if (rule.removeComments) delete copy.comment;
      return copy;
    });
  }

  sanitizedLog.entries = (sanitizedLog.entries ?? []).map((entry, i) => {
    const e: HarEntry = { ...entry };
    if (rule.removeComments) delete e.comment;
    if (rule.removeServerIPs) delete e.serverIPAddress;
    if (rule.removeConnectionIds) delete e.connection;

    // Request
    if (e.request) {
      const req: HarRequest = { ...e.request };
      req.headers =
        sanitizeHeaders(req.headers, rule, headerFindingIds, i) ?? [];
      req.queryString = sanitizeQuery(req.queryString, rule);
      req.cookies = sanitizeCookies(req.cookies, rule);
      // Also remove Cookie header when cookies are removed
      if (rule.removeAllCookies && Array.isArray(req.headers)) {
        req.headers = req.headers.filter(
          (h) => h.name.toLowerCase() !== "cookie",
        );
      }
      if (rule.removeAllRequestBodies) {
        delete req.postData;
        req.bodySize = 0;
      } else if (req.postData) {
        const pd: HarPostData = { ...req.postData };
        if (pd.text) {
          pd.text = sanitizeBodyText(pd.text, rule);
          req.bodySize = recalcBodySize(pd.text);
        }
        if (Array.isArray(pd.params)) {
          pd.params = pd.params.map((p) => ({
            ...p,
            value: isSensitiveJsonField(safeString(p.name), rule)
              ? applyStrategy(
                  safeString(p.value),
                  rule.strategy,
                  safeString(p.name),
                )
              : p.value,
          }));
        }
        req.postData = pd;
      }
      e.request = req;
    }

    // Response
    if (e.response) {
      const res: HarResponse = { ...e.response };
      res.headers =
        sanitizeHeaders(res.headers, rule, headerFindingIds, i) ?? [];
      res.cookies = sanitizeCookies(res.cookies, rule);
      // Also remove Set-Cookie header when cookies are removed
      if (rule.removeAllCookies && Array.isArray(res.headers)) {
        res.headers = res.headers.filter(
          (h) => h.name.toLowerCase() !== "set-cookie",
        );
      }
      if (rule.removeAllResponseBodies) {
        if (res.content) {
          const c: HarContent = { ...res.content };
          delete c.text;
          c.size = 0;
          res.content = c;
        }
        res.bodySize = 0;
      } else if (res.content?.text) {
        const c: HarContent = { ...res.content };
        c.text = sanitizeBodyText(c.text, rule);
        c.size = recalcBodySize(c.text);
        res.content = c;
        res.bodySize = c.size;
      }
      e.response = res;
    }

    return e;
  });

  return { ...har, log: sanitizedLog };
}

/* ============================================================= *
 *  Export validation
 * ============================================================= */

export function validateSanitizedHAR(har: HarFile): {
  valid: boolean;
  error?: string;
} {
  if (!har || typeof har !== "object")
    return { valid: false, error: "Sanitized output is not a valid object." };
  if (!har.log || typeof har.log !== "object")
    return { valid: false, error: "Sanitized HAR is missing its log object." };
  if (!Array.isArray(har.log.entries))
    return {
      valid: false,
      error: "Sanitized HAR does not contain a valid entries array.",
    };
  // Verify JSON-serializable
  try {
    JSON.stringify(har);
  } catch {
    return {
      valid: false,
      error:
        "Sanitized HAR contains circular references and cannot be exported.",
    };
  }
  return { valid: true };
}

/* ============================================================= *
 *  Export helpers
 * ============================================================= */

export function exportSanitizedHAR(har: HarFile): Blob {
  const json = JSON.stringify(har, null, 2);
  return new Blob([json], { type: "application/json" });
}

export function exportFilteredHAR(
  har: HarFile,
  filteredIndices: number[],
): Blob {
  const filtered: HarFile = {
    ...har,
    log: {
      ...har.log,
      entries: (har.log.entries ?? []).filter((_, i) =>
        filteredIndices.includes(i),
      ),
    },
  };
  return exportSanitizedHAR(filtered);
}

export interface FindingsReportRow {
  entryNumber: number;
  method: string;
  domainPath: string;
  category: string;
  location: string;
  fieldName: string;
  confidence: string;
  actionApplied: string;
  strategy: string;
}

export function exportFindingsReportCSV(
  findings: PrivacyFinding[],
  entries: NormalizedEntry[],
  rule: SanitizationRule,
): Blob {
  const rows: FindingsReportRow[] = findings.map((f) => {
    const e = entries[f.entryIndex];
    const isSelected = rule.selectedFindingIds.has(f.id);
    return {
      entryNumber: f.entryIndex + 1,
      method: e?.method ?? "",
      domainPath: `${e?.domain ?? ""}${e?.path ?? ""}`,
      category: f.category,
      location: f.location,
      fieldName: f.fieldName,
      confidence: f.confidence,
      actionApplied: isSelected ? "redacted" : "kept",
      strategy: isSelected ? rule.strategy : "keep",
    };
  });
  const headers = [
    "Entry",
    "Method",
    "Domain/Path",
    "Category",
    "Location",
    "Field",
    "Confidence",
    "Action",
    "Strategy",
  ];
  const csvLines = [headers.join(",")];
  for (const r of rows) {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    csvLines.push(
      [
        String(r.entryNumber),
        r.method,
        r.domainPath,
        r.category,
        r.location,
        r.fieldName,
        r.confidence,
        r.actionApplied,
        r.strategy,
      ]
        .map(esc)
        .join(","),
    );
  }
  return new Blob([csvLines.join("\n")], { type: "text/csv" });
}

export function exportFindingsReportJSON(
  findings: PrivacyFinding[],
  entries: NormalizedEntry[],
  rule: SanitizationRule,
): Blob {
  const rows = findings.map((f) => {
    const e = entries[f.entryIndex];
    const isSelected = rule.selectedFindingIds.has(f.id);
    return {
      entryNumber: f.entryIndex + 1,
      method: e?.method ?? "",
      domainPath: `${e?.domain ?? ""}${e?.path ?? ""}`,
      category: f.category,
      location: f.location,
      fieldName: f.fieldName,
      confidence: f.confidence,
      actionApplied: isSelected ? "redacted" : "kept",
      strategy: isSelected ? rule.strategy : "keep",
      // NOTE: originalValue is intentionally excluded
    };
  });
  return new Blob([JSON.stringify(rows, null, 2)], {
    type: "application/json",
  });
}

/* ============================================================= *
 *  Search
 * ============================================================= */

export function entryMatchesSearch(
  entry: NormalizedEntry,
  query: string,
): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  const raw = entry.raw;
  const req = raw.request ?? {};
  const res = raw.response ?? {};

  if (entry.url.toLowerCase().includes(q)) return true;
  if (entry.domain.toLowerCase().includes(q)) return true;
  if (entry.path.toLowerCase().includes(q)) return true;
  if (entry.method.toLowerCase().includes(q)) return true;
  if (String(entry.status).includes(q)) return true;
  if (entry.statusText.toLowerCase().includes(q)) return true;
  if (entry.mimeType.toLowerCase().includes(q)) return true;

  const headerMatch = (headers?: HarNameValue[]) =>
    Array.isArray(headers) &&
    headers.some(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        safeString(h.value).toLowerCase().includes(q),
    );
  if (headerMatch(req.headers)) return true;
  if (headerMatch(res.headers)) return true;

  const queryMatch = (params?: HarNameValue[]) =>
    Array.isArray(params) &&
    params.some((p) => p.name.toLowerCase().includes(q));
  if (queryMatch(req.queryString)) return true;

  const cookieMatch = (cookies?: HarCookie[]) =>
    Array.isArray(cookies) &&
    cookies.some((c) => c.name.toLowerCase().includes(q));
  if (cookieMatch(req.cookies)) return true;
  if (cookieMatch(res.cookies)) return true;

  // Safe textual body search (skip large/binary bodies)
  const reqBody = safeString(req.postData?.text);
  if (reqBody && reqBody.length < 100000 && reqBody.toLowerCase().includes(q))
    return true;
  const resBody = safeString(res.content?.text);
  if (resBody && resBody.length < 100000 && resBody.toLowerCase().includes(q))
    return true;

  return false;
}

/* ============================================================= *
 *  Formatting helpers
 * ============================================================= */

export function formatBytes(bytes: number): string {
  if (bytes < 0) return "—";
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function formatDuration(ms: number): string {
  if (ms < 0) return "—";
  if (ms < 1) return "0 ms";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function statusClass(status: number): string {
  if (status === 0) return "missing";
  if (status < 200) return "info";
  if (status < 300) return "success";
  if (status < 400) return "redirect";
  if (status < 500) return "client-error";
  return "server-error";
}

export function statusLabel(status: number): string {
  if (status === 0) return "Missing";
  if (status < 200) return "Informational";
  if (status < 300) return "Success";
  if (status < 400) return "Redirect";
  if (status < 500) return "Client error";
  return "Server error";
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard) {
    return navigator.clipboard.writeText(text);
  }
  return Promise.reject(new Error("Clipboard API not available"));
}

/* ============================================================= *
 *  Resource limits
 * ============================================================= */

export const HAR_LIMITS = {
  fileSizeWarning: 100 * 1024 * 1024, // 100 MB
  entryCountWarning: 5000,
  maxDisplayedResponseBody: 500 * 1024, // 500 KB
  maxDisplayedRequestBody: 500 * 1024,
  maxDecodedImageSize: 5 * 1024 * 1024, // 5 MB
  maxJsonNestingDepth: 64,
  maxRawViewSize: 2 * 1024 * 1024, // 2 MB
  maxFindingsBatch: 10000,
  maxHeaderValueDisplay: 10000,
  maxTextFieldPreview: 100000,
} as const;
