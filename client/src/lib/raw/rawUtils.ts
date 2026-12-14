/**
 * Shared helpers for the RAW viewer family (formatting, export, cleanup).
 */

import type { RawMetadata, RawRenderResult } from "./rawTypes";

/**
 * Hide the huge pixel buffer from React's dev-mode prop logging.
 *
 * React 19.2's dev component logger walks props with for...in on every
 * render (addObjectToProperties). Iterating a large typed array — a full
 * RAW render holds 100M+ samples on modern sensors — throws
 * "RangeError: Invalid array length" in V8, which crashes the dev overlay.
 * Marking the buffer non-enumerable keeps for...in away from it while normal
 * property access (render.data, preview.data) keeps working unchanged.
 */
export function concealPixelBuffer<
  T extends { data: Uint8Array | Uint16Array },
>(result: T): T {
  try {
    Object.defineProperty(result, "data", {
      value: result.data,
      enumerable: false,
      writable: true,
      configurable: true,
    });
  } catch {
    // Non-fatal: production builds never run the dev prop logger.
  }
  return result;
}

/** Format bytes as a human-readable size. */
export function formatRawFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/** Format an exposure time (seconds) as a photographic fraction (e.g. 1/250s). */
export function formatExposureTime(seconds: number | undefined): string {
  if (seconds === undefined || !isFinite(seconds) || seconds <= 0) return "—";
  if (seconds >= 1) return `${seconds.toFixed(seconds >= 10 ? 0 : 1)}s`;
  const denom = Math.round(1 / seconds);
  return `1/${denom}s`;
}

/** Format an aperture as f-number. */
export function formatAperture(aperture: number | undefined): string {
  if (aperture === undefined || !isFinite(aperture) || aperture <= 0)
    return "—";
  return `f/${Number(aperture.toFixed(1))}`;
}

/** Format a focal length with optional 35mm equivalent. */
export function formatFocalLength(
  focal: number | undefined,
  focal35: number | undefined,
): string {
  if (focal === undefined || !isFinite(focal)) return "—";
  const base = `${Math.round(focal)}mm`;
  if (
    focal35 !== undefined &&
    isFinite(focal35) &&
    Math.round(focal35) !== Math.round(focal)
  ) {
    return `${base} (35mm equiv. ${Math.round(focal35)}mm)`;
  }
  return base;
}

/** Format a capture date for display. */
export function formatCaptureDate(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Human-readable orientation label from an EXIF flip code (0..7). */
export function formatOrientation(flip: number | undefined): string {
  switch (flip) {
    case 0:
      return "None";
    case 1:
      return "Horizontal (normal)";
    case 2:
      return "Mirrored horizontal";
    case 3:
      return "Rotated 180°";
    case 4:
      return "Mirrored vertical";
    case 5:
      return "Mirrored then rotated 90° CCW";
    case 6:
      return "Rotated 90° CW";
    case 7:
      return "Mirrored then rotated 90° CW";
    default:
      return "—";
  }
}

/** Escape a metadata string for safe React rendering (defense-in-depth). */
export function sanitizeMetadataString(value: string | undefined): string {
  if (!value) return "—";
  // Strip control characters; metadata is untrusted user data.
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim() || "—";
}

/**
 * Convert a decoded RAW render (RGB samples) to a canvas ImageData buffer.
 * Handles both 3-channel (RGB) and 4-channel (RGBA) interleaved output.
 */
export function rawRenderToImageData(
  render: RawRenderResult,
): ImageData | null {
  const { width, height, colors, data } = render;
  if (!width || !height || !data) return null;

  const out = new Uint8ClampedArray(width * height * 4);
  const src =
    data instanceof Uint16Array
      ? data
      : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);

  // 16-bit output: scale down to 8-bit for display.
  const scale = render.bits === 16 ? 255 / 65535 : 1;

  if (colors === 3) {
    for (let i = 0, j = 0; i < width * height; i++, j += 4) {
      const s = i * 3;
      out[j] = src[s] * scale;
      out[j + 1] = src[s + 1] * scale;
      out[j + 2] = src[s + 2] * scale;
      out[j + 3] = 255;
    }
  } else if (colors === 4) {
    for (let i = 0; i < width * height * 4; i++) {
      out[i] = src[i] * scale;
    }
  } else if (colors === 1) {
    // Grayscale fallback.
    for (let i = 0, j = 0; i < width * height; i++, j += 4) {
      const v = src[i] * scale;
      out[j] = v;
      out[j + 1] = v;
      out[j + 2] = v;
      out[j + 3] = 255;
    }
  } else {
    return null;
  }

  return new ImageData(out, width, height);
}

/** Build a display label for the metadata summary. */
export function describeRawImage(meta: RawMetadata): string {
  const parts: string[] = [];
  if (meta.width && meta.height) parts.push(`${meta.width}×${meta.height}`);
  if (meta.cameraMake && meta.cameraModel) {
    parts.push(`${meta.cameraMake} ${meta.cameraModel}`);
  } else if (meta.cameraModel) {
    parts.push(meta.cameraModel);
  }
  return parts.join(" · ") || "RAW image";
}
