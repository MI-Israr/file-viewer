import * as Sentry from "@sentry/nextjs";

export type ViewerKey =
  | "vcf"
  | "eml"
  | "mbox"
  | "msg"
  | "sqlite"
  | "heic"
  | "csv"
  | "jsonl"
  | "dbf"
  | "ipynb"
  | "har"
  | "gpx"
  | "kml"
  | "kmz"
  | "geojson"
  | "parquet"
  | "qbo"
  | "ofx"
  | "qfx"
  | "qif"
  | "mdb"
  | "cbr"
  | "xps"
  | "cr2"
  | "dng"
  | "psd"
  | "psb"
  | "fit"
  | "fits"
  | (string & {});

export type ViewerPhase =
  | "file-selection"
  | "validation"
  | "file-reading"
  | "worker-start"
  | "wasm-init"
  | "parsing"
  | "normalization"
  | "rendering"
  | "query"
  | "search"
  | "filter"
  | "sanitization"
  | "conversion"
  | "export"
  | "sample-load"
  | "cleanup"
  | "unknown";

export type ViewerErrorCategory =
  | "unsupported-extension"
  | "invalid-file-signature"
  | "invalid-file-structure"
  | "file-too-large"
  | "memory-limit"
  | "encoding-error"
  | "parser-error"
  | "worker-error"
  | "worker-start-error"
  | "wasm-init-error"
  | "dependency-load-error"
  | "render-error"
  | "query-error"
  | "export-error"
  | "sample-load-error"
  | "security-block"
  | "cleanup-error"
  | "unexpected-error";

export interface ViewerTelemetryContext {
  viewer: ViewerKey;
  route: string;
  phase: ViewerPhase;
  category: ViewerErrorCategory;
  operation?: string;
  errorCode: string;
  expected: boolean;
  isSample?: boolean;
  workerUsed?: boolean;
  wasmUsed?: boolean;
  parserName?: string;
  parserVersion?: string;
  extension?: string;
  mimeTypeCategory?: string;
  fileSizeBucket?: string;
  rowCountBucket?: string;
  recordCountBucket?: string;
  browserCapability?: string;
}

export type ReportViewerFailureInput = {
  error?: unknown;
  safeMessage: string;
  context: ViewerTelemetryContext;
  level?: "warning" | "error" | "fatal";
};

/**
 * Strips out specific runtime messaging that might contain file data.
 */
function isSafeErrorMessage(msg: string): boolean {
  // If it's a known static error string, it's safe. If it contains data, it might not be.
  // When in doubt, prefer the fallback message over passing user data into Sentry.
  if (
    msg.includes("Failed to load") ||
    msg.includes("network error") ||
    msg.includes("Timeout")
  ) {
    return true;
  }
  return false;
}

function sanitizeErrorMessage(msg: string): string {
  return msg;
}

function createSafeViewerError(
  error: unknown,
  fallbackMessage: string,
  errorCode: string,
): Error {
  const safeError = new Error(fallbackMessage);
  safeError.name = `ViewerError:${errorCode}`;

  if (error instanceof Error && isSafeErrorMessage(error.message)) {
    safeError.message = sanitizeErrorMessage(error.message);
  }

  return safeError;
}

/**
 * Report a file parsing or viewer error.
 */
export function reportViewerFailure({
  error,
  safeMessage,
  context,
  level = "error",
}: ReportViewerFailureInput): void {
  try {
    Sentry.withScope((scope) => {
      scope.setLevel(level);

      scope.setTag("feature", "file-viewer");
      scope.setTag("viewer", context.viewer);
      scope.setTag("viewer_phase", context.phase);
      scope.setTag("error_category", context.category);
      scope.setTag("error_code", context.errorCode);
      scope.setTag("expected_error", String(context.expected));

      if (context.extension) {
        scope.setTag("file_extension", context.extension);
      }

      if (context.isSample !== undefined) {
        scope.setTag("sample_file", String(context.isSample));
      }

      scope.setContext("viewer_context", {
        route: context.route,
        operation: context.operation,
        workerUsed: context.workerUsed,
        wasmUsed: context.wasmUsed,
        parserName: context.parserName,
        parserVersion: context.parserVersion,
        mimeTypeCategory: context.mimeTypeCategory,
        fileSizeBucket: context.fileSizeBucket,
        rowCountBucket: context.rowCountBucket,
        recordCountBucket: context.recordCountBucket,
        browserCapability: context.browserCapability,
      });

      scope.setFingerprint([
        "file-viewer",
        context.viewer,
        context.phase,
        context.errorCode,
      ]);

      if (context.expected) {
        // We use Math.random() < 0.1 internally to limit the number of expected errors (10% sample)
        // Adjust NEXT_PUBLIC_SENTRY_VIEWER_WARNING_SAMPLE_RATE in .env
        const sampleRate =
          Number(process.env.NEXT_PUBLIC_SENTRY_VIEWER_WARNING_SAMPLE_RATE) ||
          0.1;
        if (Math.random() < sampleRate) {
          Sentry.captureMessage(safeMessage, level);
        }
        return;
      }

      Sentry.captureException(
        createSafeViewerError(error, safeMessage, context.errorCode),
      );
    });
  } catch {
    // Observability must never break the viewer.
  }
}

/**
 * Helper to get an anonymous file size bucket.
 */
export function getFileSizeBucket(sizeInBytes?: number): string {
  if (sizeInBytes === undefined || sizeInBytes === null) return "unknown";

  const kb = sizeInBytes / 1024;
  const mb = kb / 1024;

  if (kb < 100) return "0-100kb";
  if (mb < 1) return "100kb-1mb";
  if (mb < 5) return "1mb-5mb";
  if (mb < 25) return "5mb-25mb";
  if (mb < 100) return "25mb-100mb";
  if (mb < 500) return "100mb-500mb";
  return "500mb-plus";
}

export function getRecordCountBucket(count?: number): string {
  if (count === undefined || count === null) return "unknown";
  if (count === 0) return "0";
  if (count <= 10) return "1-10";
  if (count <= 100) return "11-100";
  if (count <= 1000) return "101-1000";
  if (count <= 10000) return "1001-10000";
  if (count <= 100000) return "10001-100000";
  return "100000-plus";
}

/**
 * Safely extract an extension from a filename.
 */
export function getSafeExtension(filename: string): string {
  if (!filename) return "";
  const parts = filename.split(".");
  if (parts.length > 1) {
    return "." + parts[parts.length - 1].toLowerCase();
  }
  return "";
}

/**
 * Adds a privacy-safe breadcrumb to the viewer lifecycle.
 */
export function addViewerBreadcrumb(
  message: string,
  context?: Record<string, string | boolean | number>,
) {
  Sentry.addBreadcrumb({
    category: "file-viewer",
    message,
    level: "info",
    data: context,
  });
}
