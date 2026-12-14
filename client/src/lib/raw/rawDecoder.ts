/**
 * Shared RAW decoder wrapper around libraw-wasm (LibRaw compiled to WASM).
 *
 * The decoder is heavy (~1.4MB WASM) and uses Emscripten pthreads, which
 * means its internal JS spawns nested workers via `new URL(..., import.meta.url)`.
 * Turbopack recursively tries to bundle those nested workers, which hangs the
 * build indefinitely. To avoid that, the libraw-wasm dist files are copied to
 * `public/wasm/libraw/` and loaded at runtime via a dynamic import from the
 * static URL — Turbopack never sees the nested `new Worker(new URL(...))`
 * calls because they are inside a file served from public/, not bundled.
 *
 * This mirrors the DuckDB-Wasm pattern used by the Parquet viewer.
 */

import type LibRawType from "libraw-wasm";
import {
  RawInspectionResult,
  RawMetadata,
  RawPreviewResult,
  RawRenderOptions,
  RawRenderResult,
  RawFormat,
} from "./rawTypes";

type LibRaw = typeof LibRawType;

let decoderModule: LibRaw | null = null;

/**
 * Lazily import the libraw-wasm decoder module (cached after first load).
 *
 * The import path is constructed at runtime so Turbopack's static analysis
 * cannot follow it — it loads from the static files in public/wasm/libraw/.
 * The `Function` indirection prevents any bundler from trying to resolve
 * this at build time, keeping the nested worker/WASM references inside
 * libraw-wasm out of the build graph entirely.
 */
async function loadLibRaw(): Promise<LibRaw> {
  if (!decoderModule) {
    // In the worker, `self.location.origin` is the page origin, so the
    // static files under public/wasm/libraw/ are served at /wasm/libraw/.
    const origin =
      typeof self !== "undefined" && self.location ? self.location.origin : "";
    const moduleUrl = `${origin}/wasm/libraw/index.js`;
    // Use a Function constructor to hide the dynamic import from
    // Turbopack's static analysis. This is the same technique used for
    // loading modules from runtime URLs that must not be bundled.
    const dynamicImport = new Function("url", "return import(url)") as (
      url: string,
    ) => Promise<typeof import("libraw-wasm")>;
    const mod = await dynamicImport(moduleUrl);
    decoderModule = (mod.default ?? mod) as LibRaw;
  }
  return decoderModule;
}

/** Map decoder error text to a stable, safe error code. */
export function mapDecoderError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const lower = msg.toLowerCase();
  if (
    lower.includes("open_buffer") ||
    lower.includes("unsupported") ||
    lower.includes("file format")
  ) {
    return "RAW_UNSUPPORTED_VARIANT";
  }
  if (lower.includes("memory") || lower.includes("allocation")) {
    return "RAW_MEMORY_LIMIT";
  }
  if (
    lower.includes("unpack") ||
    lower.includes("dcraw") ||
    lower.includes("decode")
  ) {
    return "RAW_DECODE_FAILED";
  }
  if (lower.includes("thumbnail") || lower.includes("thumb")) {
    return "RAW_PREVIEW_UNAVAILABLE";
  }
  return "RAW_DECODE_FAILED";
}

/** Format an exposure time (seconds) as a human-readable fraction. */
export function formatExposure(
  seconds: number | undefined,
): string | undefined {
  if (seconds === undefined || !isFinite(seconds) || seconds <= 0)
    return undefined;
  if (seconds >= 1) return `${seconds.toFixed(1)}s`;
  // 1/x — round x to a sensible denominator.
  const denom = Math.round(1 / seconds);
  return `1/${denom}s`;
}

/** Normalize libraw metadata into the shared RawMetadata shape. */
function normalizeMetadata(
  format: RawFormat,
  meta: Record<string, unknown>,
): RawMetadata {
  const num = (v: unknown): number | undefined =>
    typeof v === "number" && isFinite(v) ? v : undefined;
  const str = (v: unknown): string | undefined =>
    typeof v === "string" && v.trim() ? v.trim() : undefined;

  const timestamp = meta.timestamp;
  let captureDate: string | undefined;
  if (timestamp instanceof Date && !isNaN(timestamp.getTime())) {
    captureDate = timestamp.toISOString();
  } else if (typeof timestamp === "number" && isFinite(timestamp)) {
    captureDate = new Date(timestamp * 1000).toISOString();
  }

  const rawBps = (meta.color_data as Record<string, unknown> | undefined)
    ?.raw_bps;

  // DNG-specific metadata (only present for DNG files; the decoder reports
  // dng_version as a packed integer like 0x01040000 → 1.4).
  const dngVersionRaw = meta.dng_version;
  let dngVersion: string | undefined;
  if (typeof dngVersionRaw === "number" && dngVersionRaw > 0) {
    const major = (dngVersionRaw >>> 24) & 0xff;
    const minor = (dngVersionRaw >>> 16) & 0xff;
    if (major > 0) dngVersion = `${major}.${minor}`;
  }
  const uniqueCameraModel = str(
    (meta.color_data as Record<string, unknown> | undefined)?.UniqueCameraModel,
  );

  return {
    format,
    width: num(meta.width),
    height: num(meta.height),
    rawWidth: num(meta.raw_width),
    rawHeight: num(meta.raw_height),
    cameraMake: str(meta.camera_make),
    cameraModel: str(meta.camera_model),
    iso: num(meta.iso_speed),
    exposureTime: num(meta.shutter),
    aperture: num(meta.aperture),
    focalLength: num(meta.focal_len),
    focalLength35mm: num(
      (meta.lens as Record<string, unknown> | undefined)
        ?.FocalLengthIn35mmFormat,
    ),
    captureDate,
    orientation: num(meta.flip),
    colorSpace: "sRGB",
    bitDepth: num(rawBps),
    lens: str((meta.lens as Record<string, unknown> | undefined)?.Lens),
    software: str(meta.software),
    previewWidth: num(meta.thumb_width),
    previewHeight: num(meta.thumb_height),
    dngVersion,
    uniqueCameraModel,
  };
}

/**
 * Inspect a RAW buffer: extract metadata and capability flags without a
 * full decode. `onProgress` receives stage updates.
 */
export async function inspectRaw(
  format: RawFormat,
  buffer: ArrayBuffer,
  onProgress?: (stage: string, percent?: number) => void,
): Promise<RawInspectionResult> {
  const LibRaw = await loadLibRaw();
  onProgress?.("initializing-decoder", 10);

  const raw = new LibRaw();
  try {
    await raw.open(new Uint8Array(buffer), {
      useCameraWb: true,
      outputColor: 1, // sRGB
      outputBps: 8,
    });
    onProgress?.("reading-metadata", 40);

    const meta = (await raw.metadata(true)) as
      | Record<string, unknown>
      | undefined;
    if (!meta) {
      throw new Error("LibRaw: metadata() returned no result");
    }

    const thumbFormat = meta.thumb_format;
    const embeddedPreviewAvailable =
      thumbFormat === "jpeg" || thumbFormat === "bitmap";

    onProgress?.("metadata-complete", 60);

    return {
      metadata: normalizeMetadata(format, meta),
      embeddedPreviewAvailable,
      fullRawDecodeAvailable: true,
    };
  } finally {
    raw.dispose();
  }
}

/**
 * Extract the embedded JPEG preview (fast path). Returns null when the file
 * has no extractable preview.
 */
export async function extractPreview(
  format: RawFormat,
  buffer: ArrayBuffer,
  onProgress?: (stage: string, percent?: number) => void,
): Promise<RawPreviewResult | null> {
  const LibRaw = await loadLibRaw();
  onProgress?.("initializing-decoder", 10);

  const raw = new LibRaw();
  try {
    await raw.open(new Uint8Array(buffer));
    onProgress?.("extracting-preview", 40);

    const thumb = await raw.thumbnailData();
    onProgress?.("preview-complete", 90);
    if (!thumb || !thumb.data || thumb.data.length === 0) {
      return null;
    }
    return {
      data: thumb.data,
      width: thumb.width,
      height: thumb.height,
      format: thumb.format,
    };
  } finally {
    raw.dispose();
  }
}

/**
 * Fully decode the RAW image: unpack, demosaic, white-balance and convert to
 * a browser-displayable sRGB representation.
 */
export async function renderRaw(
  format: RawFormat,
  buffer: ArrayBuffer,
  options: RawRenderOptions = {},
  onProgress?: (stage: string, percent?: number) => void,
): Promise<RawRenderResult> {
  const LibRaw = await loadLibRaw();
  onProgress?.("initializing-decoder", 5);

  const raw = new LibRaw();
  try {
    await raw.open(new Uint8Array(buffer), {
      useCameraWb: options.useCameraWb ?? true,
      outputColor: options.outputColor ?? 1, // sRGB
      outputBps: options.outputBps ?? 8,
      halfSize: options.halfSize ?? false,
      userFlip: -1, // respect the RAW orientation value
    });
    onProgress?.("unpacking-sensor-data", 25);

    const img = await raw.imageData();
    onProgress?.("demosaicing", 70);
    onProgress?.("render-complete", 95);

    if (!img || !img.data) {
      throw new Error("LibRaw: imageData() returned no image");
    }
    return {
      width: img.width,
      height: img.height,
      colors: img.colors,
      bits: img.bits,
      data: img.data,
    };
  } finally {
    raw.dispose();
  }
}
