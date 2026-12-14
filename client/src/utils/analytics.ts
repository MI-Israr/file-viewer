import { consumeParseDuration, trackAppEvent } from "@/lib/analytics/events";

/**
 * Track custom events with Google Analytics 4
 * Strict privacy rule: NEVER send user filenames, file paths, file contents,
 * or raw unvetted parser error strings.
 */
export function trackEvent(eventName: string, params?: Record<string, any>) {
  if (typeof window !== "undefined" && (window as any).gtag) {
    (window as any).gtag("event", eventName, params);
  }
  // Also record into FileViewerHub's own pipeline, which is what the admin
  // dashboard can actually query. GA4 cannot be joined against our tables.
  mirrorToOwnPipeline(eventName, params);
}

/**
 * Mirror the GA events this file already emits into our own events table.
 *
 * Hooking here rather than at each call site is deliberate: every viewer
 * already funnels through these helpers, so one sink covers all of them with
 * no per-viewer change and no risk of a viewer being forgotten.
 *
 * The mapping is narrow on purpose. Only events with a known shape are
 * forwarded, so a future GA-only event cannot silently start writing rows.
 */
function mirrorToOwnPipeline(
  eventName: string,
  params?: Record<string, any>,
): void {
  const viewerId = params?.viewer_id ?? params?.file_type ?? null;
  const extension = params?.extension ?? null;
  const sizeBucket = params?.file_size_bucket ?? null;

  switch (eventName) {
    case "file_parse_success":
      trackAppEvent({
        name: "parse_success",
        viewerId,
        extension,
        sizeBucket,
        durationMs: consumeParseDuration(),
      });
      return;

    case "file_parse_error":
      trackAppEvent({
        name: "parse_error",
        viewerId,
        extension,
        sizeBucket,
        // Our own code, never a raw parser message.
        errorCode: params?.error_code ?? params?.error_category ?? null,
        phase: params?.phase ?? null,
        durationMs: consumeParseDuration(),
      });
      return;

    default:
      // file_drop and file_browse are covered by the explicit viewer_open
      // event, which knows the viewer even when the drop does not.
      return;
  }
}

export interface TrackFileDropOptions {
  viewerId?: string;
  extension?: string;
  fileSizeBucket?: string;
  interaction?: "drop" | "browse" | string;
}

export function trackFileDrop(
  extensionOrOpts: string | TrackFileDropOptions,
  _deprecatedFileName?: string,
) {
  if (typeof extensionOrOpts === "object" && extensionOrOpts !== null) {
    trackEvent("file_drop", {
      viewer_id: extensionOrOpts.viewerId?.toLowerCase(),
      extension: extensionOrOpts.extension?.toLowerCase(),
      file_size_bucket: extensionOrOpts.fileSizeBucket,
      interaction: extensionOrOpts.interaction || "drop",
    });
    return;
  }

  const ext = typeof extensionOrOpts === "string" ? extensionOrOpts.toLowerCase() : undefined;
  trackEvent("file_drop", {
    extension: ext ? (ext.startsWith(".") ? ext : `.${ext}`) : undefined,
    interaction: "drop",
  });
}

export function trackFileBrowse(fileType: string) {
  trackEvent("file_browse", {
    file_type: fileType.toLowerCase(),
  });
}

export function trackFileParseSuccess(fileType: string, fileSize?: number, fileSizeBucket?: string) {
  trackEvent("file_parse_success", {
    viewer_id: fileType.toLowerCase(),
    file_type: fileType.toLowerCase(),
    file_size_bucket: fileSizeBucket,
  });
}

export interface TrackViewerErrorOptions {
  viewerId?: string;
  errorCode?: string;
  category?: string;
  phase?: string;
  extension?: string;
  fileSizeBucket?: string;
}

export function trackFileParseError(
  viewerIdOrOptions: string | TrackViewerErrorOptions,
  _deprecatedErrorMessage?: string,
) {
  if (typeof viewerIdOrOptions === "object" && viewerIdOrOptions !== null) {
    trackEvent("file_parse_error", {
      viewer_id: viewerIdOrOptions.viewerId?.toLowerCase(),
      error_code: viewerIdOrOptions.errorCode,
      error_category: viewerIdOrOptions.category,
      phase: viewerIdOrOptions.phase,
      extension: viewerIdOrOptions.extension?.toLowerCase(),
      file_size_bucket: viewerIdOrOptions.fileSizeBucket,
    });
    return;
  }

  // Never send raw error messages or user filenames to GA
  trackEvent("file_parse_error", {
    viewer_id: typeof viewerIdOrOptions === "string" ? viewerIdOrOptions.toLowerCase() : undefined,
  });
}

export function trackViewerError(options: TrackViewerErrorOptions) {
  trackFileParseError(options);
}

