/**
 * Lightweight structural validation for Photoshop documents (PSD + PSB).
 *
 * Both formats share the "8BPS" file signature. The 2-byte version field
 * distinguishes them: 1 = PSD, 2 = PSB (Large Document Format). Only the
 * 26-byte file header is inspected — the parser remains the final
 * authority for deeper structural validation.
 *
 * This mirrors the RAW family's header-only validation approach so
 * renamed files (e.g. a JPEG renamed to .psd) are rejected before any
 * expensive parsing begins.
 */

import type { PhotoshopFormat } from "./photoshopTypes";

export interface PhotoshopValidationResult {
  ok: boolean;
  format?: PhotoshopFormat;
  reason?: string;
}

/** Minimum bytes needed to read the full PSD/PSB file header. */
export const PHOTOSHOP_HEADER_BYTES = 26;

/** JPEG SOI marker (renamed JPEG detection). */
function looksLikeJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
}

/** PNG signature (renamed PNG detection). */
function looksLikePng(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  );
}

/** GIF signature (renamed GIF detection). */
function looksLikeGif(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46
  );
}

/**
 * Read the "8BPS" signature and version from the first bytes of a buffer.
 * Returns the version number (1 = PSD, 2 = PSB) or null when the signature
 * does not match.
 */
export function readPhotoshopHeader(
  buffer: ArrayBuffer | Uint8Array,
): { signature: string; version: number } | null {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.length < 6) return null;

  const signature = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (signature !== "8BPS") return null;

  const version = (bytes[4] << 8) | bytes[5];
  return { signature, version };
}

/**
 * Validate the header of a candidate Photoshop document buffer.
 * Only the first bytes are inspected — do not over-read the file to route it.
 *
 * When `expectedFormat` is provided, the version field must match that
 * format (PSD = 1, PSB = 2). This prevents routing a PSD to the PSB
 * viewer (or vice versa) just because someone renamed the extension.
 */
export function validatePhotoshopHeader(
  buffer: ArrayBuffer | Uint8Array,
  expectedFormat?: PhotoshopFormat,
): PhotoshopValidationResult {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  if (bytes.length === 0) {
    return { ok: false, reason: "The file is empty." };
  }

  if (looksLikeJpeg(bytes)) {
    return {
      ok: false,
      reason:
        "This file is a JPEG image renamed with a Photoshop document extension.",
    };
  }
  if (looksLikePng(bytes)) {
    return {
      ok: false,
      reason:
        "This file is a PNG image renamed with a Photoshop document extension.",
    };
  }
  if (looksLikeGif(bytes)) {
    return {
      ok: false,
      reason:
        "This file is a GIF image renamed with a Photoshop document extension.",
    };
  }

  const header = readPhotoshopHeader(bytes);
  if (!header) {
    return {
      ok: false,
      reason:
        "This file does not appear to be a valid Photoshop document (missing the 8BPS signature).",
    };
  }

  if (header.version !== 1 && header.version !== 2) {
    return {
      ok: false,
      reason: `Unsupported Photoshop file version: ${header.version}.`,
    };
  }

  const actualFormat: PhotoshopFormat = header.version === 2 ? "psb" : "psd";

  if (expectedFormat && actualFormat !== expectedFormat) {
    const expectedLabel =
      expectedFormat === "psb"
        ? "Photoshop Large Document (PSB)"
        : "Photoshop document (PSD)";
    const actualLabel =
      actualFormat === "psb"
        ? "a Photoshop Large Document (PSB) file"
        : "a standard Photoshop document (PSD) file";
    return {
      ok: false,
      reason: `This file is ${actualLabel}, not a ${expectedLabel}. The internal version marker does not match the .${expectedFormat} extension.`,
    };
  }

  return { ok: true, format: actualFormat };
}

/** File-name extension check used before header validation. */
export function hasPhotoshopExtension(
  filename: string,
  format: PhotoshopFormat,
): boolean {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return ext === format;
}
