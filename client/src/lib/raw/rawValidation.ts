/**
 * Lightweight structural validation for RAW camera formats.
 *
 * The goal is to distinguish a real RAW file from renamed JPEGs, random
 * binaries, or generic TIFF files WITHOUT reading the whole file. Only the
 * required header bytes are inspected. The RAW decoder remains the final
 * authority for deeper structural validation.
 */

import type { RawFormat } from "./rawTypes";

export interface RawValidationResult {
  ok: boolean;
  format?: RawFormat;
  reason?: string;
}

/** CR2 files are TIFF-based: byte-order mark + TIFF magic 42 + "CR" at offset 8. */
function looksLikeCr2Header(bytes: Uint8Array): boolean {
  if (bytes.length < 16) return false;
  // TIFF byte-order mark: "II" (little-endian) or "MM" (big-endian).
  const isLittleEndian = bytes[0] === 0x49 && bytes[1] === 0x49;
  const isBigEndian = bytes[0] === 0x4d && bytes[1] === 0x4d;
  if (!isLittleEndian && !isBigEndian) return false;

  // CR2 keeps the standard TIFF magic (42). The CR2-specific marker is the
  // ASCII "CR" at offset 8, followed by a 2-byte format version at offset 10
  // that varies by camera model (0x0001, 0x0002, ...) — do not constrain it.
  const magic = isLittleEndian
    ? bytes[2] | (bytes[3] << 8)
    : (bytes[2] << 8) | bytes[3];
  if (magic !== 42) return false;

  return (
    bytes[8] === 0x43 && // 'C'
    bytes[9] === 0x52 // 'R'
  );
}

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

/** Generic TIFF (magic 42) that is NOT a CR2. */
function looksLikeGenericTiff(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  const isLittleEndian = bytes[0] === 0x49 && bytes[1] === 0x49;
  const isBigEndian = bytes[0] === 0x4d && bytes[1] === 0x4d;
  if (!isLittleEndian && !isBigEndian) return false;
  const magic = isLittleEndian
    ? bytes[2] | (bytes[3] << 8)
    : (bytes[2] << 8) | bytes[3];
  return magic === 42;
}

/**
 * Read a TIFF/IFD structure from the first bytes of a buffer and check
 * whether IFD0 contains the DNGVersion tag (0xC612 / 50706).
 *
 * DNG is a TIFF/EP-based format: every valid DNG carries the DNGVersion tag
 * in IFD0. Generic TIFF files (scans, exports) do not. This is the reliable
 * structural distinction between "DNG" and "just a TIFF" without reading
 * the whole file — only the IFD0 header area is inspected.
 *
 * Returns true when the DNGVersion tag is present.
 */
function hasDngVersionTag(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  const isLittleEndian = bytes[0] === 0x49 && bytes[1] === 0x49;
  const isBigEndian = bytes[0] === 0x4d && bytes[1] === 0x4d;
  if (!isLittleEndian && !isBigEndian) return false;

  const readU16 = (offset: number): number =>
    isLittleEndian
      ? bytes[offset] | (bytes[offset + 1] << 8)
      : (bytes[offset] << 8) | bytes[offset + 1];
  const readU32 = (offset: number): number =>
    isLittleEndian
      ? bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 24)
      : (bytes[offset] << 24) |
        (bytes[offset + 1] << 16) |
        (bytes[offset + 2] << 8) |
        bytes[offset + 3];

  if (readU16(2) !== 42) return false; // TIFF magic

  const ifdOffset = readU32(4);
  // The IFD offset must point inside the inspected header chunk. DNG files
  // from real cameras keep IFD0 near the start; a wild offset means the
  // file is corrupt or not a DNG.
  if (ifdOffset < 8 || ifdOffset + 2 > bytes.length) return false;

  const entryCount = readU16(ifdOffset);
  // Each IFD entry is 12 bytes + 2 bytes for the next-IFD offset.
  const ifdEnd = ifdOffset + 2 + entryCount * 12;
  if (ifdEnd > bytes.length) return false;

  const DNG_VERSION_TAG = 0xc612; // 50706
  for (let i = 0; i < entryCount; i++) {
    const entryOffset = ifdOffset + 2 + i * 12;
    if (readU16(entryOffset) === DNG_VERSION_TAG) return true;
  }
  return false;
}

/**
 * Validate the header of a candidate RAW buffer.
 * Only the first bytes are inspected — do not over-read the file to route it.
 */
export function validateRawHeader(
  buffer: ArrayBuffer | Uint8Array,
  format: RawFormat,
): RawValidationResult {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  if (bytes.length === 0) {
    return { ok: false, reason: "The file is empty." };
  }

  if (format === "cr2") {
    if (looksLikeJpeg(bytes)) {
      return {
        ok: false,
        reason: "This file is a JPEG image renamed with a .cr2 extension.",
      };
    }
    if (looksLikeGenericTiff(bytes) && !looksLikeCr2Header(bytes)) {
      return {
        ok: false,
        reason: "This file is a generic TIFF image, not a Canon CR2 RAW file.",
      };
    }
    if (!looksLikeCr2Header(bytes)) {
      return {
        ok: false,
        reason: "This file does not appear to be a valid CR2 image.",
      };
    }
    return { ok: true, format: "cr2" };
  }

  if (format === "dng") {
    // DNG is TIFF-based. A valid DNG must have the TIFF byte-order mark +
    // magic 42 AND the DNGVersion tag (0xC612) in IFD0. Generic TIFF files
    // (scans, exports) lack the DNGVersion tag and are rejected here.
    if (looksLikeJpeg(bytes)) {
      return {
        ok: false,
        reason: "This file is a JPEG image renamed with a .dng extension.",
      };
    }
    if (looksLikePng(bytes)) {
      return {
        ok: false,
        reason: "This file is a PNG image renamed with a .dng extension.",
      };
    }
    if (!looksLikeGenericTiff(bytes)) {
      return {
        ok: false,
        reason: "This file does not appear to be a valid DNG image.",
      };
    }
    if (!hasDngVersionTag(bytes)) {
      return {
        ok: false,
        reason:
          "This file is a generic TIFF image, not a Digital Negative (DNG) file.",
      };
    }
    return { ok: true, format: "dng" };
  }

  return { ok: false, reason: `Unsupported RAW format: ${format}` };
}

/** File-name extension check used before header validation. */
export function hasRawExtension(filename: string, format: RawFormat): boolean {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (format === "cr2") return ext === "cr2";
  if (format === "dng") return ext === "dng";
  return false;
}
