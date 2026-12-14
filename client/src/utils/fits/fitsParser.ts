/**
 * Lightweight, dependency-free FITS (Flexible Image Transport System) parser.
 *
 * This parser implements the core FITS standard:
 * - 80-character header cards
 * - 2880-byte block alignment
 * - Primary HDU (SIMPLE = T)
 * - IMAGE extension HDUs (XTENSION = 'IMAGE')
 * - BINTABLE extension HDUs (XTENSION = 'BINTABLE')
 * - ASCII TABLE extension HDUs (XTENSION = 'TABLE')
 * - BITPIX 8, 16, 32, 64, -32, -64
 * - BSCALE / BZERO physical value scaling
 * - BLANK handling for integer data
 * - Multi-dimensional image cubes (NAXIS > 2)
 * - WCS metadata extraction
 * - CHECKSUM / DATASUM inspection
 *
 * No external dependencies or WASM — pure TypeScript, browser-compatible.
 * Designed to run inside a Web Worker.
 */

import type {
  FitsDocument,
  FitsHdu,
  FitsHduType,
  FitsHeaderCard,
  FitsImageMetadata,
  FitsTableMetadata,
  FitsTableColumn,
  FitsFileInfo,
  FitsOverview,
  FitsWarning,
  FitsWcsInfo,
  FitsImageData,
  FitsTableData,
} from "./types";

// ─── Constants ────────────────────────────────────────────────────────

const BLOCK_SIZE = 2880;
const CARD_SIZE = 80;

const BITPIX_BYTES: Record<number, number> = {
  8: 1,
  16: 2,
  32: 4,
  64: 8,
  [-32]: 4,
  [-64]: 8,
};

// ─── Header Parsing ───────────────────────────────────────────────────

/**
 * Parse a single 80-character card into keyword, value, and comment.
 */
function parseCard(raw: string): FitsHeaderCard {
  // Commentary keywords: COMMENT, HISTORY, blank, and any keyword with
  // no value indicator (= sign at position 8).
  const keyword = raw.substring(0, 8).trimEnd();
  const hasValueIndicator = raw[8] === "=";

  if (!hasValueIndicator) {
    // Commentary or blank card — the rest is the comment text
    const comment = raw.substring(8).trim();
    return {
      keyword,
      value: null,
      comment: comment || undefined,
      isCommentary: true,
      raw,
    };
  }

  // Value field is columns 10–80 (0-indexed 9–79)
  const valueAndComment = raw.substring(9);
  // Split on " / " — but only the first occurrence
  const slashIdx = findCommentSlash(valueAndComment);
  let valueStr: string;
  let comment: string | undefined;

  if (slashIdx >= 0) {
    valueStr = valueAndComment.substring(0, slashIdx).trim();
    comment = valueAndComment.substring(slashIdx + 1).trim() || undefined;
  } else {
    valueStr = valueAndComment.trim();
  }

  const value = parseValue(valueStr);

  return {
    keyword,
    value,
    comment,
    isCommentary: false,
    raw,
  };
}

/**
 * Find the " / " comment separator, respecting quoted strings.
 */
function findCommentSlash(s: string): number {
  let inString = false;
  for (let i = 0; i < s.length - 2; i++) {
    const ch = s[i];
    if (ch === "'") {
      // Handle escaped single quotes ('')
      if (inString && s[i + 1] === "'") {
        i++; // skip the escaped quote
        continue;
      }
      inString = !inString;
    }
    if (!inString && ch === "/" && i > 0 && s[i - 1] === " ") {
      return i;
    }
  }
  return -1;
}

/**
 * Parse a FITS value string into string, number, boolean, or null.
 */
function parseValue(valueStr: string): string | number | boolean | null {
  if (valueStr === "") return null;

  // Boolean
  if (valueStr === "T") return true;
  if (valueStr === "F") return false;

  // String (enclosed in single quotes)
  if (valueStr.startsWith("'")) {
    // Remove surrounding quotes and unescape doubled quotes
    let inner = valueStr.substring(1);
    // Find the closing quote
    const closeIdx = inner.lastIndexOf("'");
    if (closeIdx >= 0) {
      inner = inner.substring(0, closeIdx);
    }
    // Unescape '' → '
    inner = inner.replace(/''/g, "'");
    // Trim trailing spaces (FITS pads strings with spaces)
    return inner.trimEnd();
  }

  // Number (integer or float, possibly with E exponent)
  const num = Number(valueStr);
  if (!isNaN(num) && isFinite(num) && valueStr !== "") {
    // Check it's actually a numeric literal, not something like "NaN"
    if (/^[+-]?\d/.test(valueStr) || /^[+-]?\.?\d/.test(valueStr)) {
      return num;
    }
  }

  // Complex number (rare, stored as (real, imag))
  if (valueStr.startsWith("(") && valueStr.endsWith(")")) {
    return valueStr; // Keep as string
  }

  return valueStr;
}

/**
 * Parse all header cards from a DataView starting at a given offset.
 * Returns the cards and the byte offset where data begins (after END card,
 * padded to 2880-byte boundary).
 */
function parseHeader(
  view: DataView,
  startOffset: number,
  fileSize: number,
): {
  cards: FitsHeaderCard[];
  headerMap: Record<string, string | number | boolean | null>;
  dataOffset: number;
  warnings: FitsWarning[];
} {
  const cards: FitsHeaderCard[] = [];
  const headerMap: Record<string, string | number | boolean | null> = {};
  const warnings: FitsWarning[] = [];
  let offset = startOffset;
  let foundEnd = false;

  while (offset + CARD_SIZE <= fileSize && !foundEnd) {
    let raw = "";
    for (let i = 0; i < CARD_SIZE; i++) {
      raw += String.fromCharCode(view.getUint8(offset + i));
    }
    offset += CARD_SIZE;

    const card = parseCard(raw);
    cards.push(card);

    if (!card.isCommentary && card.keyword) {
      headerMap[card.keyword] = card.value;
    }

    if (card.keyword === "END") {
      foundEnd = true;
      break;
    }
  }

  if (!foundEnd) {
    warnings.push({
      message: "Missing END card in header — file may be truncated.",
      code: "missing_end",
    });
  }

  // Pad to 2880-byte boundary
  const headerBytes = offset - startOffset;
  const padding = (BLOCK_SIZE - (headerBytes % BLOCK_SIZE)) % BLOCK_SIZE;
  const dataOffset = offset + padding;

  return { cards, headerMap, dataOffset, warnings };
}

// ─── HDU Classification ───────────────────────────────────────────────

function classifyHdu(
  isPrimary: boolean,
  headerMap: Record<string, string | number | boolean | null>,
): FitsHduType {
  if (isPrimary) return "primary";

  const xtension = headerMap["XTENSION"];
  if (typeof xtension === "string") {
    const ext = xtension.trim().toUpperCase();
    if (ext === "IMAGE") return "image";
    if (ext === "BINTABLE") return "bintable";
    if (ext === "TABLE") return "asciitable";
  }
  return "unknown";
}

// ─── Data Size Calculation ────────────────────────────────────────────

/**
 * Calculate the data section size in bytes for an HDU.
 * FITS data size = (|BITPIX|/8) * GCOUNT * (PCOUNT + product of NAXISn)
 * Padded to 2880-byte boundary.
 */
function calculateDataBytes(
  headerMap: Record<string, string | number | boolean | null>,
): number {
  const bitpix = getNum(headerMap, "BITPIX");
  const naxis = getNum(headerMap, "NAXIS") ?? 0;
  const gcount = getNum(headerMap, "GCOUNT") ?? 1;
  const pcount = getNum(headerMap, "PCOUNT") ?? 0;

  if (naxis === 0) return 0;

  const bytesPerElement = Math.abs(bitpix ?? 0) / 8;
  let elements = 1;
  for (let i = 1; i <= naxis; i++) {
    const naxisN = getNum(headerMap, `NAXIS${i}`);
    if (naxisN === undefined || naxisN <= 0) {
      return 0;
    }
    elements *= naxisN;
  }

  const rawBytes = bytesPerElement * gcount * (pcount + elements);
  // Pad to 2880-byte boundary
  return Math.ceil(rawBytes / BLOCK_SIZE) * BLOCK_SIZE;
}

function getNum(
  map: Record<string, string | number | boolean | null>,
  key: string,
): number | undefined {
  const v = map[key];
  return typeof v === "number" ? v : undefined;
}

function getStr(
  map: Record<string, string | number | boolean | null>,
  key: string,
): string | undefined {
  const v = map[key];
  return typeof v === "string" ? v : undefined;
}

// ─── Image Metadata ───────────────────────────────────────────────────

function extractImageMetadata(
  headerMap: Record<string, string | number | boolean | null>,
): FitsImageMetadata | undefined {
  const bitpix = getNum(headerMap, "BITPIX");
  const naxis = getNum(headerMap, "NAXIS") ?? 0;

  if (bitpix === undefined) return undefined;

  const dimensions: number[] = [];
  for (let i = 1; i <= naxis; i++) {
    const dim = getNum(headerMap, `NAXIS${i}`);
    if (dim !== undefined) dimensions.push(dim);
  }

  const pixelCount = dimensions.reduce((a, b) => a * b, 1);
  const bytesPerElement = Math.abs(bitpix) / 8;
  const dataBytes =
    Math.ceil((bytesPerElement * pixelCount) / BLOCK_SIZE) * BLOCK_SIZE;

  return {
    bitpix,
    naxis,
    dimensions,
    bscale: getNum(headerMap, "BSCALE") ?? 1,
    bzero: getNum(headerMap, "BZERO") ?? 0,
    blank: getNum(headerMap, "BLANK"),
    pixelCount,
    dataBytes,
    hasData: naxis > 0 && pixelCount > 0,
  };
}

// ─── Table Metadata ───────────────────────────────────────────────────

function extractTableMetadata(
  headerMap: Record<string, string | number | boolean | null>,
  isBinary: boolean,
): FitsTableMetadata | undefined {
  const naxis2 = getNum(headerMap, "NAXIS2");
  const naxis1 = getNum(headerMap, "NAXIS1");
  const tfields = getNum(headerMap, "TFIELDS");

  if (tfields === undefined || naxis2 === undefined) return undefined;

  const columns: FitsTableColumn[] = [];
  for (let i = 1; i <= tfields; i++) {
    const name = getStr(headerMap, `TTYPE${i}`) ?? `col${i}`;
    const format =
      getStr(headerMap, `TFORM${i}`) ?? (isBinary ? "" : `A${naxis1}`);
    const unit = getStr(headerMap, `TUNIT${i}`);
    const display = getStr(headerMap, `TDISP${i}`);
    columns.push({ name, format, unit, display, index: i });
  }

  const dataBytes =
    Math.ceil(((naxis1 ?? 0) * naxis2) / BLOCK_SIZE) * BLOCK_SIZE;

  return {
    columns,
    rowCount: naxis2,
    dataBytes,
  };
}

// ─── Overview & WCS ───────────────────────────────────────────────────

function extractOverview(
  headerMap: Record<string, string | number | boolean | null>,
): FitsOverview {
  return {
    object: getStr(headerMap, "OBJECT"),
    telescope: getStr(headerMap, "TELESCOP"),
    instrument: getStr(headerMap, "INSTRUME"),
    observer: getStr(headerMap, "OBSERVER"),
    dateObs: getStr(headerMap, "DATE-OBS"),
    exposureTime: getNum(headerMap, "EXPTIME") ?? getNum(headerMap, "EXPOSURE"),
    filter: getStr(headerMap, "FILTER"),
    bunit: getStr(headerMap, "BUNIT"),
    origin: getStr(headerMap, "ORIGIN"),
  };
}

export function extractWcs(
  headerMap: Record<string, string | number | boolean | null>,
): FitsWcsInfo {
  const wcs: FitsWcsInfo = {
    hasWcs: false,
  };

  const ctype1 = getStr(headerMap, "CTYPE1");
  const ctype2 = getStr(headerMap, "CTYPE2");
  if (ctype1 || ctype2) {
    wcs.hasWcs = true;
    wcs.ctype1 = ctype1;
    wcs.ctype2 = ctype2;
    wcs.crpix1 = getNum(headerMap, "CRPIX1");
    wcs.crpix2 = getNum(headerMap, "CRPIX2");
    wcs.crval1 = getNum(headerMap, "CRVAL1");
    wcs.crval2 = getNum(headerMap, "CRVAL2");
    wcs.cdelt1 = getNum(headerMap, "CDELT1");
    wcs.cdelt2 = getNum(headerMap, "CDELT2");
    wcs.cunit1 = getStr(headerMap, "CUNIT1");
    wcs.cunit2 = getStr(headerMap, "CUNIT2");
    wcs.cd1_1 = getNum(headerMap, "CD1_1");
    wcs.cd1_2 = getNum(headerMap, "CD1_2");
    wcs.cd2_1 = getNum(headerMap, "CD2_1");
    wcs.cd2_2 = getNum(headerMap, "CD2_2");
    wcs.pc1_1 = getNum(headerMap, "PC1_1");
    wcs.pc1_2 = getNum(headerMap, "PC1_2");
    wcs.pc2_1 = getNum(headerMap, "PC2_1");
    wcs.pc2_2 = getNum(headerMap, "PC2_2");
  }

  return wcs;
}

// ─── Main Parse Function ──────────────────────────────────────────────

/**
 * Parse a FITS file from an ArrayBuffer, returning a normalized FitsDocument
 * with all HDU metadata. Does NOT decode pixel/table data — that is done
 * on demand via decodeImageData / decodeTableData.
 */
export function parseFitsDocument(
  buffer: ArrayBuffer,
  fileSize: number,
): FitsDocument {
  const startTime = performance.now();
  const view = new DataView(buffer);
  const warnings: FitsWarning[] = [];
  const hdus: FitsHdu[] = [];

  let offset = 0;
  let hduIndex = 0;

  while (offset < fileSize) {
    const isPrimary = hduIndex === 0;
    const {
      cards,
      headerMap,
      dataOffset,
      warnings: hdrWarnings,
    } = parseHeader(view, offset, fileSize);

    warnings.push(...hdrWarnings.map((w) => ({ ...w, hduIndex })));

    // Check for valid primary header
    if (isPrimary) {
      const simple = headerMap["SIMPLE"];
      if (simple !== true) {
        warnings.push({
          message:
            "Primary header does not start with SIMPLE = T. This may not be a valid FITS file.",
          hduIndex: 0,
          code: "invalid_simple",
        });
      }
    }

    // If no cards at all (empty/truncated), stop
    if (cards.length === 0) break;

    const type = classifyHdu(isPrimary, headerMap);
    const dataBytes = calculateDataBytes(headerMap);

    const hdu: FitsHdu = {
      index: hduIndex,
      type,
      extName: getStr(headerMap, "EXTNAME"),
      extVer: getNum(headerMap, "EXTVER"),
      extLevel: getNum(headerMap, "EXTLEVEL"),
      header: cards,
      headerMap,
      dataBytes,
      dataOffset,
      headerOffset: offset,
    };

    // Add image metadata for primary/image HDUs
    if (type === "primary" || type === "image") {
      const imgMeta = extractImageMetadata(headerMap);
      if (imgMeta) {
        hdu.imageMetadata = imgMeta;
      }
    }

    // Add table metadata for BINTABLE / ASCII TABLE
    if (type === "bintable") {
      const tblMeta = extractTableMetadata(headerMap, true);
      if (tblMeta) hdu.tableMetadata = tblMeta;
    } else if (type === "asciitable") {
      const tblMeta = extractTableMetadata(headerMap, false);
      if (tblMeta) hdu.tableMetadata = tblMeta;
    }

    hdus.push(hdu);

    // Advance to next HDU
    const nextOffset = dataOffset + dataBytes;
    if (nextOffset <= offset) break; // Prevent infinite loop
    offset = nextOffset;
    hduIndex++;
  }

  // Extract file-level info from primary HDU
  const primaryMap = hdus[0]?.headerMap ?? {};
  const fileInfo: FitsFileInfo = {
    fileSize,
    hduCount: hdus.length,
    isValid: primaryMap["SIMPLE"] === true,
    conformsToStandard: primaryMap["SIMPLE"] === true,
    checksum: getStr(primaryMap, "CHECKSUM"),
    datasum: getStr(primaryMap, "DATASUM"),
  };

  // Extract overview from primary HDU (most common location)
  const overview = extractOverview(primaryMap);

  const parseTimeMs = Math.round(performance.now() - startTime);

  return {
    fileInfo,
    hdus,
    overview,
    warnings,
    parseTimeMs,
  };
}

// ─── Image Data Decoding ──────────────────────────────────────────────

/**
 * Decode a 2D image plane from an HDU, applying BSCALE/BZERO.
 * For cubes (NAXIS > 2), the sliceIndex selects a plane along the 3rd axis.
 *
 * Returns a Float32Array of physical values, plus min/max.
 * For very large images, maxDimension caps the output by downsampling.
 */
export function decodeImageData(
  buffer: ArrayBuffer,
  hdu: FitsHdu,
  sliceIndex: number,
  maxDimension: number,
): FitsImageData | null {
  const meta = hdu.imageMetadata;
  if (!meta || !meta.hasData) return null;

  const view = new DataView(buffer);
  const { bitpix, dimensions, bscale, bzero, blank } = meta;

  // Determine the 2D plane dimensions
  // FITS stores data in column-major (Fortran) order: NAXIS1 varies fastest
  const width = dimensions[0] || 0;
  const height = dimensions[1] || 0;
  const depth =
    dimensions.length > 2 ? dimensions.slice(2).reduce((a, b) => a * b, 1) : 1;

  if (width === 0 || height === 0) return null;

  const bytesPerElement = Math.abs(bitpix) / 8;
  const planePixels = width * height;
  const planeBytes = bytesPerElement * planePixels;

  // Calculate offset to the requested slice
  const sliceOffset = hdu.dataOffset + sliceIndex * planeBytes;

  // Determine if we need to downsample
  const needsDownsample = width > maxDimension || height > maxDimension;
  const outWidth = needsDownsample ? Math.min(width, maxDimension) : width;
  const outHeight = needsDownsample ? Math.min(height, maxDimension) : height;
  const stepX = width / outWidth;
  const stepY = height / outHeight;

  const pixels = new Float32Array(outWidth * outHeight);
  let min = Infinity;
  let max = -Infinity;
  let hasBlank = false;

  for (let oy = 0; oy < outHeight; oy++) {
    const iy = Math.floor(oy * stepY);
    for (let ox = 0; ox < outWidth; ox++) {
      const ix = Math.floor(ox * stepX);
      // FITS column-major: index = ix + iy * width (within a plane)
      const pixelIndex = ix + iy * width;
      const byteOffset = sliceOffset + pixelIndex * bytesPerElement;

      let rawValue: number;
      try {
        rawValue = readNumericValue(view, byteOffset, bitpix);
      } catch {
        // Out of bounds — file may be truncated
        pixels[oy * outWidth + ox] = NaN;
        continue;
      }

      // Check BLANK for integer types
      if (blank !== undefined && rawValue === blank && bitpix > 0) {
        pixels[oy * outWidth + ox] = NaN;
        hasBlank = true;
        continue;
      }

      // Apply BSCALE/BZERO: physical = BZERO + BSCALE * arrayValue
      const physical = bzero + bscale * rawValue;
      pixels[oy * outWidth + ox] = physical;

      if (!isNaN(physical) && isFinite(physical)) {
        if (physical < min) min = physical;
        if (physical > max) max = physical;
      }
    }
  }

  if (min === Infinity) {
    min = 0;
    max = 0;
  }

  return {
    hduIndex: hdu.index,
    width: outWidth,
    height: outHeight,
    pixels,
    min,
    max,
    bitpix,
    hasBlank,
  };
}

/**
 * Read a numeric value from a DataView at the given offset based on BITPIX.
 */
function readNumericValue(
  view: DataView,
  offset: number,
  bitpix: number,
): number {
  switch (bitpix) {
    case 8:
      return view.getUint8(offset);
    case 16:
      return view.getInt16(offset, false); // FITS is big-endian
    case 32:
      return view.getInt32(offset, false);
    case 64: {
      // BigInt64 — split into two 32-bit parts for compatibility
      const hi = view.getInt32(offset, false);
      const lo = view.getUint32(offset + 4, false);
      return hi * 0x100000000 + lo;
    }
    case -32:
      return view.getFloat32(offset, false);
    case -64:
      return view.getFloat64(offset, false);
    default:
      return NaN;
  }
}

// ─── Table Data Decoding ──────────────────────────────────────────────

/**
 * Decode rows from a BINTABLE or ASCII TABLE HDU.
 * Returns stringified cell values for display.
 */
export function decodeTableData(
  buffer: ArrayBuffer,
  hdu: FitsHdu,
  offset: number,
  limit: number,
): FitsTableData | null {
  const meta = hdu.tableMetadata;
  if (!meta) return null;

  const view = new DataView(buffer);
  const headerMap = hdu.headerMap;
  const isBinary = hdu.type === "bintable";
  const rowLength = getNum(headerMap, "NAXIS1") ?? 0;
  const totalRows = meta.rowCount;

  const startRow = Math.max(0, offset);
  const endRow = Math.min(totalRows, startRow + limit);
  const rows: string[][] = [];

  for (let row = startRow; row < endRow; row++) {
    const rowOffset = hdu.dataOffset + row * rowLength;
    const cells: string[] = [];

    if (isBinary) {
      let colOffset = 0;
      for (const col of meta.columns) {
        const { value, advance } = readBinaryCell(
          view,
          rowOffset + colOffset,
          col.format,
        );
        cells.push(value);
        colOffset += advance;
      }
    } else {
      // ASCII table — fixed-width fields defined by TFORMn as An
      let colOffset = 0;
      for (const col of meta.columns) {
        const width = parseAsciiFormatWidth(col.format);
        let str = "";
        for (let b = 0; b < width; b++) {
          const byte = view.getUint8(rowOffset + colOffset + b);
          str += String.fromCharCode(byte);
        }
        cells.push(str.trim());
        colOffset += width;
      }
    }

    rows.push(cells);
  }

  return {
    hduIndex: hdu.index,
    columns: meta.columns,
    totalRows,
    rows,
    offset: startRow,
  };
}

/**
 * Parse a TFORMn format for binary tables.
 * Returns the repeat count and data type code.
 */
function parseBinaryFormat(format: string): { repeat: number; type: string } {
  const match = format.match(/^(\d*)([A-Za-z])/);
  if (!match) return { repeat: 1, type: "A" };
  const repeat = match[1] ? parseInt(match[1], 10) : 1;
  const type = match[2].toUpperCase();
  return { repeat, type };
}

/** Binary table type sizes in bytes. */
const BINTABLE_TYPE_BYTES: Record<string, number> = {
  L: 1, // Logical
  B: 1, // Unsigned byte
  I: 2, // 16-bit integer
  J: 4, // 32-bit integer
  K: 8, // 64-bit integer
  A: 1, // Character
  E: 4, // Single-precision float
  D: 8, // Double-precision float
  C: 8, // Complex (2×float32)
  M: 16, // Double complex (2×float64)
  X: 1, // Bit
};

/**
 * Read a single cell from a binary table row.
 * Returns the stringified value and the byte advance.
 */
function readBinaryCell(
  view: DataView,
  offset: number,
  format: string,
): { value: string; advance: number } {
  const { repeat, type } = parseBinaryFormat(format);
  const typeBytes = BINTABLE_TYPE_BYTES[type] ?? 1;
  const totalBytes = repeat * typeBytes;

  // Handle variable-length arrays (rA with PCOUNT > 0) — simplified
  if (type === "P" || type === "Q") {
    // Variable array descriptor: 2 ints (or int+long) + offset
    return { value: "[variable array]", advance: type === "Q" ? 16 : 8 };
  }

  if (type === "A") {
    // Character string
    let str = "";
    for (let i = 0; i < repeat; i++) {
      str += String.fromCharCode(view.getUint8(offset + i));
    }
    return { value: str.trimEnd(), advance: totalBytes };
  }

  // For scalar types (repeat=1), return single value
  if (repeat === 1) {
    return { value: readBinaryScalar(view, offset, type), advance: totalBytes };
  }

  // For vector types, return comma-separated values (bounded)
  const maxShow = Math.min(repeat, 20);
  const parts: string[] = [];
  for (let i = 0; i < maxShow; i++) {
    parts.push(readBinaryScalar(view, offset + i * typeBytes, type));
  }
  if (repeat > maxShow) {
    parts.push(`... (${repeat} values)`);
  }
  return { value: parts.join(", "), advance: totalBytes };
}

/**
 * Read a single scalar value from a binary table.
 */
function readBinaryScalar(
  view: DataView,
  offset: number,
  type: string,
): string {
  switch (type) {
    case "L":
      return view.getUint8(offset) === 84 ? "T" : "F";
    case "B":
      return String(view.getUint8(offset));
    case "I":
      return String(view.getInt16(offset, false));
    case "J":
      return String(view.getInt32(offset, false));
    case "K": {
      const hi = view.getInt32(offset, false);
      const lo = view.getUint32(offset + 4, false);
      return String(hi * 0x100000000 + lo);
    }
    case "E":
      return String(view.getFloat32(offset, false));
    case "D":
      return String(view.getFloat64(offset, false));
    case "X": {
      // Bit array — show as hex
      return "0x" + view.getUint8(offset).toString(16).padStart(2, "0");
    }
    default:
      return "?";
  }
}

/**
 * Parse an ASCII table TFORMn format (e.g. "A20", "I10", "E15.7").
 * Returns the field width in bytes.
 */
function parseAsciiFormatWidth(format: string): number {
  const match = format.match(/^A?(\d+)/);
  if (match) return parseInt(match[1], 10);
  // For non-A formats (I, E, F, D), the number is the width
  const numMatch = format.match(/(\d+)/);
  return numMatch ? parseInt(numMatch[1], 10) : 1;
}

// ─── FITS Detection ───────────────────────────────────────────────────

/**
 * Check if a buffer starts with a valid FITS primary header.
 * FITS files begin with "SIMPLE  =                    T" in the first 80 bytes.
 * This is the key disambiguation from Garmin FIT files.
 */
export function isLikelyFits(content: ArrayBuffer | Uint8Array): boolean {
  const bytes =
    content instanceof ArrayBuffer ? new Uint8Array(content) : content;
  if (bytes.length < 80) return false;

  // Check for "SIMPLE  =" at the start (bytes 0-8)
  // FITS spec: first card must be "SIMPLE  =                    T"
  const simple = String.fromCharCode(...bytes.subarray(0, 9));
  if (simple !== "SIMPLE  =") return false;

  // Check for T value (must be at position 29-30, i.e. "T" in the value field)
  // The standard says: SIMPLE  =                    T
  // Position 0-7: "SIMPLE  ", position 8: "=", position 9-28: spaces, position 29: "T"
  // But some files may have it at slightly different positions — check within first 30 chars
  const valueArea = String.fromCharCode(...bytes.subarray(9, 30));
  return /T\b/.test(valueArea.trim()) || valueArea.trim() === "T";
}
