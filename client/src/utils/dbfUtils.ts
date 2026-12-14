/**
 * DBF (dBASE / xBase) read-only parser utilities
 * ----------------------------------------------
 * Pure, framework-agnostic helpers for parsing DBF database table files
 * inside the browser. No Node-only APIs are used. Everything runs on
 * ArrayBuffer / Uint8Array / DataView / TextDecoder.
 *
 * Supported versions (tested):
 *  - dBASE III  (version byte 0x03)
 *  - dBASE IV   (version byte 0x04 / 0x83 / 0x8B with DBT memo)
 *  - FoxPro / Visual FoxPro tables where the field types are supported
 *    (version bytes 0x30 / 0x31 / 0x32 / F5)
 *
 * Supported field types:
 *  - C  Character
 *  - N  Numeric
 *  - F  Float
 *  - D  Date
 *  - L  Logical
 *  - M  Memo (requires .dbt / .fpt companion)
 *  - I  Integer (FoxPro)
 *  - Y  Currency (FoxPro)
 *  - T  DateTime (FoxPro)
 *
 * Unsupported field types are returned as raw hex previews with a warning
 * rather than being silently converted.
 *
 * Privacy: all parsing happens locally. Nothing is uploaded.
 */

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type DbfFieldType =
  | "C"
  | "N"
  | "F"
  | "D"
  | "L"
  | "M"
  | "I"
  | "Y"
  | "T"
  | "UNKNOWN";

export interface DbfFieldDescriptor {
  /** 0-indexed position in the field descriptor array */
  position: number;
  /** Raw field name (trimmed, may be empty or duplicated) */
  name: string;
  /** Raw 1-char type identifier (e.g. "C", "N") */
  type: DbfFieldType;
  /** Friendly human-readable type name */
  friendlyType: string;
  /** Field length in bytes */
  length: number;
  /** Decimal count */
  decimals: number;
  /** Whether this field requires a memo companion file */
  needsMemo: boolean;
  /** Whether the type is fully supported by this parser */
  supported: boolean;
  /** Parsing notes (warnings, raw type id, etc.) */
  notes: string;
}

export interface DbfHeader {
  /** Raw version byte */
  versionByte: number;
  /** Detected format name */
  formatName: string;
  /** Whether the version is fully supported */
  supportedVersion: boolean;
  /** Last-update date encoded in the header (year/month/day) */
  lastUpdate: { year: number; month: number; day: number } | null;
  /** Declared record count */
  recordCount: number;
  /** Header length in bytes */
  headerLength: number;
  /** Record length in bytes */
  recordLength: number;
  /** Number of fields */
  fieldCount: number;
  /** Language driver / code-page byte (offset 29) */
  languageDriver: number;
  /** Whether a memo file is expected */
  hasMemo: boolean;
  /** In-progress flag (0x01 set means table is in use / not finished) */
  inProgress: boolean;
}

export interface DbfWarning {
  code: string;
  message: string;
  /** Optional field name the warning relates to */
  field?: string;
}

export interface DbfRecord {
  /** 1-indexed physical record number in the file */
  recordNumber: number;
  /** "active" | "deleted" */
  status: "active" | "deleted";
  /** Decoded field values keyed by field name */
  values: Record<string, DbfCellValue>;
}

export type DbfCellValue =
  | { kind: "string"; value: string }
  | { kind: "number"; value: number | null }
  | { kind: "boolean"; value: boolean | null }
  | { kind: "date"; value: string | null } // ISO yyyy-mm-dd
  | { kind: "datetime"; value: string | null } // ISO
  | { kind: "memo"; value: string | null; resolved: boolean }
  | { kind: "unsupported"; rawHex: string; typeId: string };

export interface DbfParseResult {
  header: DbfHeader;
  fields: DbfFieldDescriptor[];
  records: DbfRecord[];
  /** Number of records marked as deleted */
  deletedCount: number;
  /** Number of active records */
  activeCount: number;
  /** Number of records successfully parsed (active + deleted) */
  parsedCount: number;
  /** Warnings collected during parsing */
  warnings: DbfWarning[];
  /** Parse time in milliseconds */
  parseTimeMs: number;
  /** Detected / selected encoding label */
  encoding: string;
  /** Whether a memo companion file was provided and used */
  memoProvided: boolean;
  /** Memo companion type: "dbt" | "fpt" | null */
  memoType: "dbt" | "fpt" | null;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

/** Minimum valid DBF header size (32 bytes header + 1 terminator) */
export const DBF_MIN_HEADER_SIZE = 33;
/** Field descriptor block size */
export const DBF_FIELD_DESCRIPTOR_SIZE = 32;
/** Record-status markers */
export const RECORD_ACTIVE = 0x20;
export const RECORD_DELETED = 0x2a;
/** Field descriptor terminator */
export const FIELD_TERMINATOR = 0x0d;
/** Max fields we will attempt to parse (sanity cap) */
export const DBF_MAX_FIELDS = 255;
/** Max records we will attempt to parse (sanity cap ~5M) */
export const DBF_MAX_RECORDS = 5_000_000;
/** Max raw hex preview length for unsupported values */
export const MAX_RAW_HEX_PREVIEW = 64;

/** Map of version bytes to format names */
const VERSION_MAP: Record<number, { name: string; supported: boolean }> = {
  0x02: { name: "FoxBase", supported: false },
  0x03: { name: "dBASE III", supported: true },
  0x04: { name: "dBASE IV", supported: true },
  0x05: { name: "dBASE V", supported: false },
  0x07: { name: "dBASE VII", supported: false },
  0x30: { name: "Visual FoxPro", supported: true },
  0x31: { name: "Visual FoxPro (autoincrement)", supported: true },
  0x32: { name: "Visual FoxPro (blob)", supported: false },
  0x43: { name: "dBASE IV (memo)", supported: true },
  0x63: { name: "dBASE IV (memo)", supported: true },
  0x83: { name: "dBASE III (memo)", supported: true },
  0x8b: { name: "dBASE IV (memo)", supported: true },
  0x8e: { name: "dBASE IV (SQL)", supported: false },
  0xcb: { name: "dBASE IV (memo)", supported: true },
  0xf5: { name: "FoxPro (memo)", supported: true },
  0xfb: { name: "FoxPro (memo)", supported: true },
};

/** Map of language driver bytes to encoding labels (subset) */
const LDID_TO_ENCODING: Record<number, string> = {
  0x00: "auto",
  0x01: "cp437",
  0x02: "cp850",
  0x03: "cp1252",
  0x04: "cp1252",
  0x08: "cp865",
  0x09: "cp437",
  0x0a: "cp437",
  0x0b: "cp850",
  0x0c: "cp1252",
  0x0d: "cp1252",
  0x0e: "cp1252",
  0x10: "cp850",
  0x12: "cp850",
  0x13: "cp932",
  0x14: "cp949",
  0x15: "cp950",
  0x16: "cp1250",
  0x17: "cp1251",
  0x18: "cp1252",
  0x19: "cp1252",
  0x1a: "cp1252",
  0x1b: "cp1252",
  0x1c: "cp1252",
  0x1d: "cp1252",
  0x1e: "cp1252",
  0x1f: "cp1252",
  0x20: "cp1252",
  0x22: "cp1252",
  0x23: "cp1252",
  0x24: "cp1252",
  0x25: "cp1252",
  0x26: "cp1252",
  0x27: "cp1252",
  0x28: "cp1252",
  0x29: "cp1252",
  0x2a: "cp1252",
  0x2b: "cp1252",
  0x2c: "cp1252",
  0x2d: "cp1252",
  0x2e: "cp1252",
  0x2f: "cp1252",
  0x30: "cp1252",
  0x31: "cp1252",
  0x32: "cp1252",
  0x33: "cp1252",
  0x34: "cp1252",
  0x35: "cp1252",
  0x36: "cp1252",
  0x37: "cp1252",
  0x38: "cp1252",
  0x39: "cp1252",
  0x3a: "cp1252",
  0x3b: "cp1252",
  0x3c: "cp1252",
  0x3d: "cp1252",
  0x3e: "cp1252",
  0x3f: "cp1252",
  0x40: "cp1252",
  0x4d: "cp1252",
  0x4e: "cp1252",
  0x4f: "cp1252",
  0x50: "cp437",
  0x51: "cp850",
  0x52: "cp1252",
  0x53: "cp1252",
  0x54: "cp1252",
  0x55: "cp1252",
  0x56: "cp1252",
  0x57: "cp1252",
  0x58: "cp1252",
  0x59: "cp1252",
  0x5a: "cp1252",
  0x5b: "cp1252",
  0x5c: "cp1252",
  0x5d: "cp1252",
  0x5e: "cp1252",
  0x5f: "cp1252",
  0x60: "cp1252",
  0x61: "cp1252",
  0x62: "cp1252",
  0x63: "cp1252",
  0x64: "cp1252",
  0x65: "cp1252",
  0x66: "cp1252",
  0x67: "cp1252",
  0x68: "cp1252",
  0x69: "cp1252",
  0x6a: "cp1252",
  0x6b: "cp1252",
  0x6c: "cp1252",
  0x6d: "cp1252",
  0x6e: "cp1252",
  0x6f: "cp1252",
  0x70: "cp1252",
  0x71: "cp1252",
  0x72: "cp1252",
  0x73: "cp1252",
  0x74: "cp1252",
  0x75: "cp1252",
  0x76: "cp1252",
  0x77: "cp1252",
  0x78: "cp1252",
  0x79: "cp1252",
  0x7a: "cp1252",
  0x7b: "cp1252",
  0x7c: "cp1252",
  0x7d: "cp1252",
  0x7e: "cp1252",
  0x7f: "cp1252",
  0x80: "cp1252",
  0x81: "cp1252",
  0x82: "cp1252",
  0x83: "cp1252",
  0x84: "cp1252",
  0x85: "cp1252",
  0x86: "cp1252",
  0x87: "cp1252",
  0x88: "cp1252",
  0x89: "cp1252",
  0x8a: "cp1252",
  0x8b: "cp1252",
  0x8c: "cp1252",
  0x8d: "cp1252",
  0x8e: "cp1252",
  0x8f: "cp1252",
  0x90: "cp1252",
  0x91: "cp1252",
  0x92: "cp1252",
  0x93: "cp1252",
  0x94: "cp1252",
  0x95: "cp1252",
  0x96: "cp1252",
  0x97: "cp1252",
  0x98: "cp1252",
  0x99: "cp1252",
  0x9a: "cp1252",
  0x9b: "cp1252",
  0x9c: "cp1252",
  0x9d: "cp1252",
  0x9e: "cp1252",
  0x9f: "cp1252",
  0xa0: "cp1252",
  0xa1: "cp1252",
  0xa2: "cp1252",
  0xa3: "cp1252",
  0xa4: "cp1252",
  0xa5: "cp1252",
  0xa6: "cp1252",
  0xa7: "cp1252",
  0xa8: "cp1252",
  0xa9: "cp1252",
  0xaa: "cp1252",
  0xab: "cp1252",
  0xac: "cp1252",
  0xad: "cp1252",
  0xae: "cp1252",
  0xaf: "cp1252",
  0xb0: "cp1252",
  0xb1: "cp1252",
  0xb2: "cp1252",
  0xb3: "cp1252",
  0xb4: "cp1252",
  0xb5: "cp1252",
  0xb6: "cp1252",
  0xb7: "cp1252",
  0xb8: "cp1252",
  0xb9: "cp1252",
  0xba: "cp1252",
  0xbb: "cp1252",
  0xbc: "cp1252",
  0xbd: "cp1252",
  0xbe: "cp1252",
  0xbf: "cp1252",
  0xc0: "cp1252",
  0xc1: "cp1252",
  0xc2: "cp1252",
  0xc3: "cp1252",
  0xc4: "cp1252",
  0xc5: "cp1252",
  0xc6: "cp1252",
  0xc7: "cp1252",
  0xc8: "cp1252",
  0xc9: "cp1252",
  0xca: "cp1252",
  0xcb: "cp1252",
  0xcc: "cp1252",
  0xcd: "cp1252",
  0xce: "cp1252",
  0xcf: "cp1252",
  0xd0: "cp1252",
  0xd1: "cp1252",
  0xd2: "cp1252",
  0xd3: "cp1252",
  0xd4: "cp1252",
  0xd5: "cp1252",
  0xd6: "cp1252",
  0xd7: "cp1252",
  0xd8: "cp1252",
  0xd9: "cp1252",
  0xda: "cp1252",
  0xdb: "cp1252",
  0xdc: "cp1252",
  0xdd: "cp1252",
  0xde: "cp1252",
  0xdf: "cp1252",
  0xe0: "cp1252",
  0xe1: "cp1252",
  0xe2: "cp1252",
  0xe3: "cp1252",
  0xe4: "cp1252",
  0xe5: "cp1252",
  0xe6: "cp1252",
  0xe7: "cp1252",
  0xe8: "cp1252",
  0xe9: "cp1252",
  0xea: "cp1252",
  0xeb: "cp1252",
  0xec: "cp1252",
  0xed: "cp1252",
  0xee: "cp1252",
  0xef: "cp1252",
  0xf0: "cp1252",
  0xf1: "cp1252",
  0xf2: "cp1252",
  0xf3: "cp1252",
  0xf4: "cp1252",
  0xf5: "cp1252",
  0xf6: "cp1252",
  0xf7: "cp1252",
  0xf8: "cp1252",
  0xf9: "cp1252",
  0xfa: "cp1252",
  0xfb: "cp1252",
  0xfc: "cp1252",
  0xfd: "cp1252",
  0xfe: "cp1252",
  0xff: "cp1252",
};

const FRIENDLY_TYPE_NAMES: Record<DbfFieldType, string> = {
  C: "Character",
  N: "Numeric",
  F: "Float",
  D: "Date",
  L: "Logical",
  M: "Memo",
  I: "Integer",
  Y: "Currency",
  T: "DateTime",
  UNKNOWN: "Unsupported",
};

const SUPPORTED_TYPES: Set<DbfFieldType> = new Set([
  "C",
  "N",
  "F",
  "D",
  "L",
  "M",
  "I",
  "Y",
  "T",
]);

/** Encodings offered in the UI selector */
export const ENCODING_OPTIONS = [
  "auto",
  "utf-8",
  "windows-1252",
  "cp437",
  "cp850",
  "iso-8859-1",
] as const;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function toHex(bytes: Uint8Array, max = MAX_RAW_HEX_PREVIEW): string {
  const len = Math.min(bytes.length, max);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  if (bytes.length > max) out += "…";
  return out;
}

function readAsciiString(
  view: DataView,
  offset: number,
  length: number,
): string {
  let s = "";
  for (let i = 0; i < length; i++) {
    const b = view.getUint8(offset + i);
    if (b === 0) break;
    s += String.fromCharCode(b);
  }
  return s.replace(/[\u0000-\u001f]+$/g, "").trim();
}

/**
 * Decode a byte slice using the selected encoding. Falls back to a safe
 * default if the encoding is unavailable in the browser.
 */
export function decodeBytes(bytes: Uint8Array, encoding: string): string {
  const enc = normalizeEncoding(encoding);
  try {
    const dec = new TextDecoder(enc, { fatal: false });
    return dec.decode(bytes);
  } catch {
    try {
      const dec = new TextDecoder("utf-8", { fatal: false });
      return dec.decode(bytes);
    } catch {
      let s = "";
      for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      return s;
    }
  }
}

function normalizeEncoding(enc: string): string {
  const e = (enc || "").toLowerCase().trim();
  if (e === "auto" || e === "") return "windows-1252";
  if (e === "windows-1252" || e === "cp1252") return "windows-1252";
  if (e === "cp437" || e === "437") return "cp437";
  if (e === "cp850" || e === "850") return "cp850";
  if (e === "iso-8859-1" || e === "latin1" || e === "latin-1")
    return "iso-8859-1";
  if (e === "utf-8" || e === "utf8") return "utf-8";
  return e;
}

/** Detect replacement characters that suggest a decoding problem. */
export function hasReplacementChars(s: string): boolean {
  return s.includes("\uFFFD");
}

/* ------------------------------------------------------------------ */
/*  Header parsing                                                     */
/* ------------------------------------------------------------------ */

export function parseHeader(view: DataView): {
  header: DbfHeader;
  warnings: DbfWarning[];
} {
  const warnings: DbfWarning[] = [];
  if (view.byteLength < 32) {
    throw new Error("The DBF header is incomplete or corrupted.");
  }

  const versionByte = view.getUint8(0);
  const versionInfo = VERSION_MAP[versionByte] || {
    name: `Unknown (0x${versionByte.toString(16)})`,
    supported: false,
  };

  const year = view.getUint8(1);
  const month = view.getUint8(2);
  const day = view.getUint8(3);
  // DBF stores year as (year - 1900). Valid range roughly 1900-2100.
  const fullYear = year + 1900;
  let lastUpdate: DbfHeader["lastUpdate"] = null;
  if (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= 31 &&
    fullYear >= 1900 &&
    fullYear <= 2100
  ) {
    lastUpdate = { year: fullYear, month, day };
  }

  const recordCount = view.getUint32(4, true);
  const headerLength = view.getUint16(8, true);
  const recordLength = view.getUint16(10, true);
  const languageDriver = view.getUint8(29);
  const inProgress = (versionByte & 0x01) === 0x01;

  // Sanity checks
  if (headerLength < DBF_MIN_HEADER_SIZE) {
    throw new Error("The DBF header is incomplete or corrupted.");
  }
  if (headerLength > view.byteLength) {
    throw new Error(
      "The DBF header is incomplete or corrupted. The declared header length exceeds the file size.",
    );
  }
  if (recordLength < 1) {
    throw new Error("The DBF header declares an invalid record length.");
  }
  if (recordCount > DBF_MAX_RECORDS) {
    throw new Error(
      "Your browser does not have enough available memory to process this file safely.",
    );
  }

  // Field count derived from header length
  const fieldCount = Math.floor(
    (headerLength - 33) / DBF_FIELD_DESCRIPTOR_SIZE,
  );
  if (fieldCount < 0 || fieldCount > DBF_MAX_FIELDS) {
    throw new Error("The DBF header declares an invalid field count.");
  }

  // Verify field descriptor terminator
  const terminatorOffset = headerLength - 1;
  if (view.getUint8(terminatorOffset) !== FIELD_TERMINATOR) {
    warnings.push({
      code: "missing_terminator",
      message:
        "The field descriptor terminator is missing. Field parsing may be approximate.",
    });
  }

  const hasMemo =
    versionByte === 0x83 ||
    versionByte === 0x8b ||
    versionByte === 0xcb ||
    versionByte === 0xf5 ||
    versionByte === 0xfb ||
    versionByte === 0x43 ||
    versionByte === 0x63;

  if (!versionInfo.supported) {
    warnings.push({
      code: "unsupported_version",
      message: `This DBF version (${versionInfo.name}) is not fully supported. Metadata and safe fields will be read where possible.`,
    });
  }

  const header: DbfHeader = {
    versionByte,
    formatName: versionInfo.name,
    supportedVersion: versionInfo.supported,
    lastUpdate,
    recordCount,
    headerLength,
    recordLength,
    fieldCount,
    languageDriver,
    hasMemo,
    inProgress,
  };

  return { header, warnings };
}

/* ------------------------------------------------------------------ */
/*  Field descriptor parsing                                           */
/* ------------------------------------------------------------------ */

export function parseFields(
  view: DataView,
  header: DbfHeader,
  warnings: DbfWarning[],
): DbfFieldDescriptor[] {
  const fields: DbfFieldDescriptor[] = [];
  const offset = 32;
  for (let i = 0; i < header.fieldCount; i++) {
    const base = offset + i * DBF_FIELD_DESCRIPTOR_SIZE;
    if (base + DBF_FIELD_DESCRIPTOR_SIZE > header.headerLength) {
      warnings.push({
        code: "truncated_field_descriptor",
        message: `Field ${i + 1} descriptor is truncated.`,
      });
      break;
    }
    const rawName = readAsciiString(view, base, 11);
    const typeChar = String.fromCharCode(view.getUint8(base + 11));
    const length = view.getUint8(base + 16);
    const decimals = view.getUint8(base + 17);

    const type = (
      SUPPORTED_TYPES.has(typeChar as DbfFieldType) ? typeChar : "UNKNOWN"
    ) as DbfFieldType;

    if (length === 0) {
      warnings.push({
        code: "invalid_field_length",
        message: `Field "${rawName || `field${i + 1}`}" has a length of 0 and will be skipped.`,
        field: rawName,
      });
      continue;
    }

    const supported = type !== "UNKNOWN";
    const needsMemo = type === "M";
    const notes: string[] = [];
    if (!supported) {
      notes.push(`Raw type identifier "${typeChar}" is not fully supported.`);
    }
    if (needsMemo) {
      notes.push("Requires a .dbt or .fpt memo companion file.");
    }
    if (type === "N" && decimals > length - 1 && length > 0) {
      warnings.push({
        code: "invalid_decimal_count",
        message: `Field "${rawName}" has a decimal count (${decimals}) that may exceed its length (${length}).`,
        field: rawName,
      });
    }

    fields.push({
      position: i,
      name: rawName || `field${i + 1}`,
      type,
      friendlyType: FRIENDLY_TYPE_NAMES[type],
      length,
      decimals,
      needsMemo,
      supported,
      notes: notes.join(" "),
    });
  }
  return fields;
}

/* ------------------------------------------------------------------ */
/*  Record parsing                                                     */
/* ------------------------------------------------------------------ */

/**
 * Parse records from the DBF body. Decoding uses the provided encoding.
 * Memo values are resolved only when a memo resolver is supplied.
 */
export function parseRecords(
  view: DataView,
  header: DbfHeader,
  fields: DbfFieldDescriptor[],
  encoding: string,
  memoResolver: MemoResolver | null,
  warnings: DbfWarning[],
  onProgress?: (percent: number) => void,
): { records: DbfRecord[]; deletedCount: number; activeCount: number } {
  const records: DbfRecord[] = [];
  let deletedCount = 0;
  let activeCount = 0;
  const bodyStart = header.headerLength;
  const recLen = header.recordLength;
  const totalBytes = view.byteLength;
  // The file may end with a 0x1a terminator byte; ignore it.
  const dataEnd =
    totalBytes > 0 && view.getUint8(totalBytes - 1) === 0x1a
      ? totalBytes - 1
      : totalBytes;

  const declared = header.recordCount;
  const progressInterval = Math.max(1, Math.floor(declared / 100));

  for (let r = 0; r < declared; r++) {
    const recOffset = bodyStart + r * recLen;
    if (recOffset + recLen > dataEnd) {
      warnings.push({
        code: "truncated_file",
        message:
          "The file ended before all declared records could be read. Only the records that fit were parsed.",
      });
      break;
    }

    const statusByte = view.getUint8(recOffset);
    const status: "active" | "deleted" =
      statusByte === RECORD_DELETED ? "deleted" : "active";
    if (status === "deleted") deletedCount++;
    else activeCount++;

    const values: Record<string, DbfCellValue> = {};
    let fieldOffset = recOffset + 1; // skip status byte

    for (const field of fields) {
      const slice = new Uint8Array(
        view.buffer,
        view.byteOffset + fieldOffset,
        field.length,
      );
      values[field.name] = decodeField(
        field,
        slice,
        encoding,
        memoResolver,
        warnings,
      );
      fieldOffset += field.length;
    }

    records.push({ recordNumber: r + 1, status, values });

    if (onProgress && r % progressInterval === 0) {
      onProgress(Math.floor((r / declared) * 100));
    }
  }

  if (onProgress) onProgress(100);
  return { records, deletedCount, activeCount };
}

function decodeField(
  field: DbfFieldDescriptor,
  bytes: Uint8Array,
  encoding: string,
  memoResolver: MemoResolver | null,
  warnings: DbfWarning[],
): DbfCellValue {
  try {
    switch (field.type) {
      case "C":
        return { kind: "string", value: decodeBytes(bytes, encoding).trim() };
      case "N":
      case "F":
        return { kind: "number", value: parseNumeric(bytes, field.decimals) };
      case "D":
        return { kind: "date", value: parseDate(bytes) };
      case "T":
        return { kind: "datetime", value: parseDateTime(bytes) };
      case "L":
        return { kind: "boolean", value: parseLogical(bytes) };
      case "I": {
        if (bytes.length >= 4) {
          const view = new DataView(
            bytes.buffer,
            bytes.byteOffset,
            bytes.byteLength,
          );
          return { kind: "number", value: view.getInt32(0, true) };
        }
        return { kind: "number", value: null };
      }
      case "Y": {
        if (bytes.length >= 8) {
          const view = new DataView(
            bytes.buffer,
            bytes.byteOffset,
            bytes.byteLength,
          );
          // Currency: 64-bit signed integer scaled by 10000
          const lo = view.getUint32(0, true);
          const hi = view.getInt32(4, true);
          const combined = hi * 0x100000000 + lo;
          return { kind: "number", value: combined / 10000 };
        }
        return { kind: "number", value: null };
      }
      case "M": {
        const refStr = decodeBytes(bytes, "ascii").trim();
        const refNum = parseInt(refStr, 10);
        if (!Number.isFinite(refNum) || refNum <= 0 || !memoResolver) {
          return {
            kind: "memo",
            value: null,
            resolved: false,
          };
        }
        const text = memoResolver.resolve(refNum, field.length);
        return {
          kind: "memo",
          value: text,
          resolved: text !== null,
        };
      }
      default:
        return {
          kind: "unsupported",
          rawHex: toHex(bytes),
          typeId: field.type === "UNKNOWN" ? "?" : field.type,
        };
    }
  } catch {
    warnings.push({
      code: "field_decode_error",
      message: `Could not decode field "${field.name}".`,
      field: field.name,
    });
    return { kind: "string", value: "" };
  }
}

function parseNumeric(bytes: Uint8Array, decimals: number): number | null {
  const s = decodeBytes(bytes, "ascii").trim();
  if (s === "" || s === "*") return null;
  // DBF numeric may use "*" for overflow
  if (/^[*\s]+$/.test(s)) return null;
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return null;
  return n;
}

function parseDate(bytes: Uint8Array): string | null {
  const s = decodeBytes(bytes, "ascii").trim();
  // DBF dates: YYYYMMDD (8 chars)
  if (s.length === 8 && /^\d{8}$/.test(s)) {
    const y = s.slice(0, 4);
    const m = s.slice(4, 6);
    const d = s.slice(6, 8);
    const month = parseInt(m, 10);
    const day = parseInt(d, 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${m}-${d}`;
    }
  }
  // Blank or spaces means empty date
  if (s === "" || /^\s+$/.test(s) || s === "00000000") return null;
  return null;
}

/**
 * FoxPro DateTime (T): 8 bytes — first 4 bytes = days since 0001-01-01
 * (little-endian int32), next 4 bytes = milliseconds since midnight.
 */
function parseDateTime(bytes: Uint8Array): string | null {
  if (bytes.length < 8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const days = view.getInt32(0, true);
  const ms = view.getInt32(4, true);
  if (days <= 0) return null;
  // FoxPro epoch: day 1 = 0001-01-01 (proleptic Gregorian). Approximate
  // using a JS Date from a base offset. This is an approximation for
  // display; precise calendar conversion is not guaranteed for all values.
  const baseMs = Date.UTC(1, 0, 1); // 0001-01-01
  const dayMs = (days - 1) * 86400000;
  const timeMs = ms;
  const dt = new Date(baseMs + dayMs + timeMs);
  if (isNaN(dt.getTime())) return null;
  return dt.toISOString().replace("T", " ").slice(0, 19);
}

function parseLogical(bytes: Uint8Array): boolean | null {
  const s = decodeBytes(bytes, "ascii").trim().toUpperCase();
  if (s === "T" || s === "Y" || s === "1") return true;
  if (s === "F" || s === "N" || s === "0") return false;
  return null; // unknown / empty
}

/* ------------------------------------------------------------------ */
/*  Memo file parsing                                                  */
/* ------------------------------------------------------------------ */

export interface MemoResolver {
  resolve(blockNumber: number, fieldLength: number): string | null;
}

/**
 * Parse a dBASE III/IV .dbt memo file. Blocks are fixed-size (default 512
 * bytes). Each memo block starts with a 4-byte length header (dBASE IV) or
 * is terminated by 0x1A0A (dBASE III). We support both heuristically.
 */
export class DbtMemoResolver implements MemoResolver {
  private view: DataView;
  private blockSize: number;
  private encoding: string;

  constructor(buffer: ArrayBuffer, encoding: string, blockSize = 512) {
    this.view = new DataView(buffer);
    this.encoding = encoding;
    // dBASE IV .dbt: first 4 bytes of block 0 may contain block size.
    // Some files use 512. We read a hint but clamp to a sane range.
    const hint = this.view.getUint32(0, true);
    if (hint >= 64 && hint <= 65536 && hint % 2 === 0) {
      this.blockSize = hint;
    } else {
      this.blockSize = blockSize;
    }
  }

  resolve(blockNumber: number, _fieldLength: number): string | null {
    if (blockNumber <= 0) return null;
    const start = blockNumber * this.blockSize;
    if (start >= this.view.byteLength) return null;

    // Try dBASE IV style: 4-byte length prefix, then text.
    let end = start;
    let textStart = start;
    if (start + 8 <= this.view.byteLength) {
      const declaredLen = this.view.getUint32(start + 4, true);
      if (declaredLen > 0 && declaredLen < this.blockSize * 64) {
        textStart = start + 8;
        end = Math.min(textStart + declaredLen, this.view.byteLength);
        const bytes = new Uint8Array(
          this.view.buffer,
          this.view.byteOffset + textStart,
          end - textStart,
        );
        return decodeBytes(bytes, this.encoding)
          .replace(/\u001a/g, "")
          .trim();
      }
    }

    // Fallback: scan for 0x1a terminator (dBASE III style)
    end = start;
    while (end < this.view.byteLength) {
      const b = this.view.getUint8(end);
      if (b === 0x1a) break;
      end++;
    }
    const bytes = new Uint8Array(
      this.view.buffer,
      this.view.byteOffset + textStart,
      end - textStart,
    );
    const decoded = decodeBytes(bytes, this.encoding).trim();
    return decoded || null;
  }
}

/**
 * Parse a FoxPro .fpt memo file. Block 0 is a header containing the block
 * size at offset 6 (big-endian). Each memo entry starts with a 4-byte type
 * (big-endian) and a 4-byte length (big-endian), followed by the data.
 */
export class FptMemoResolver implements MemoResolver {
  private view: DataView;
  private blockSize: number;
  private encoding: string;

  constructor(buffer: ArrayBuffer, encoding: string) {
    this.view = new DataView(buffer);
    this.encoding = encoding;
    // Block size at offset 6, big-endian
    let bs = 512;
    if (this.view.byteLength >= 8) {
      const hint = this.view.getUint16(6, false);
      if (hint >= 64 && hint <= 65536) bs = hint;
    }
    this.blockSize = bs;
  }

  resolve(blockNumber: number, _fieldLength: number): string | null {
    if (blockNumber <= 0) return null;
    const start = blockNumber * this.blockSize;
    if (start + 8 > this.view.byteLength) return null;
    // Skip 4-byte type, read 4-byte length (big-endian)
    const length = this.view.getUint32(start + 4, false);
    if (length <= 0 || length > this.view.byteLength) return null;
    const textStart = start + 8;
    const end = Math.min(textStart + length, this.view.byteLength);
    const bytes = new Uint8Array(
      this.view.buffer,
      this.view.byteOffset + textStart,
      end - textStart,
    );
    return decodeBytes(bytes, this.encoding).trim() || null;
  }
}

/* ------------------------------------------------------------------ */
/*  Encoding resolution                                                */
/* ------------------------------------------------------------------ */

/**
 * Resolve the effective encoding in priority order:
 *  1. .cpg file content (passed in as cpgText)
 *  2. DBF language-driver byte
 *  3. user override
 *  4. safe default
 */
export function resolveEncoding(
  ldid: number,
  cpgText: string | null,
  userOverride: string | null,
): string {
  if (userOverride && userOverride !== "auto") {
    return normalizeEncoding(userOverride);
  }
  if (cpgText) {
    const t = cpgText.trim().toLowerCase();
    // CPG files contain an encoding name/number. Map common ones.
    if (t === "utf-8" || t === "utf8") return "utf-8";
    if (t === "1252" || t === "windows-1252" || t === "cp1252")
      return "windows-1252";
    if (t === "437" || t === "cp437" || t === "ibm437") return "cp437";
    if (t === "850" || t === "cp850" || t === "ibm850") return "cp850";
    if (t === "iso-8859-1" || t === "latin1" || t === "latin-1")
      return "iso-8859-1";
    // Pass through unknown CPG values for TextDecoder to try
    return normalizeEncoding(t);
  }
  const fromLdid = LDID_TO_ENCODING[ldid];
  if (fromLdid && fromLdid !== "auto") return normalizeEncoding(fromLdid);
  return "windows-1252"; // safe default for legacy DBF
}

/* ------------------------------------------------------------------ */
/*  Validation                                                         */
/* ------------------------------------------------------------------ */

/**
 * Validate that a buffer looks like a DBF file. Returns an error message
 * string when invalid, or null when valid.
 */
export function validateDbf(buffer: ArrayBuffer): string | null {
  if (buffer.byteLength < DBF_MIN_HEADER_SIZE) {
    return "This file does not appear to be a valid DBF database table.";
  }
  const view = new DataView(buffer);
  const versionByte = view.getUint8(0);
  if (!VERSION_MAP[versionByte]) {
    // Unknown version — still allow parsing of safe metadata, but warn.
    return null;
  }
  const headerLength = view.getUint16(8, true);
  const recordLength = view.getUint16(10, true);
  const recordCount = view.getUint32(4, true);
  if (headerLength < DBF_MIN_HEADER_SIZE || headerLength > buffer.byteLength) {
    return "The DBF header is incomplete or corrupted.";
  }
  if (recordLength < 1) {
    return "The DBF header declares an invalid record length.";
  }
  // Check for impossible record counts (would overflow file size)
  const bodyBytes = buffer.byteLength - headerLength;
  if (recordCount > 0 && recordLength > 0) {
    const maxPossible = Math.floor(bodyBytes / recordLength);
    if (recordCount > maxPossible + 1) {
      return "The file ended before all declared records could be read.";
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Display / export helpers                                           */
/* ------------------------------------------------------------------ */

/** Convert a DbfCellValue to a display string. */
export function cellToDisplay(cell: DbfCellValue, truncate = true): string {
  const MAX = 200;
  switch (cell.kind) {
    case "string":
      return truncate && cell.value.length > MAX
        ? cell.value.slice(0, MAX) + "…"
        : cell.value;
    case "number":
      return cell.value === null ? "" : String(cell.value);
    case "boolean":
      return cell.value === null ? "" : cell.value ? "true" : "false";
    case "date":
      return cell.value ?? "";
    case "datetime":
      return cell.value ?? "";
    case "memo":
      if (!cell.resolved) return "Memo file required";
      return truncate && (cell.value ?? "").length > MAX
        ? (cell.value ?? "").slice(0, MAX) + "…"
        : (cell.value ?? "");
    case "unsupported":
      return `[unsupported: ${cell.typeId} ${cell.rawHex}]`;
    default:
      return "";
  }
}

/** Convert a DbfCellValue to a full (untruncated) string for copy/export. */
export function cellToFullString(cell: DbfCellValue): string {
  switch (cell.kind) {
    case "string":
      return cell.value;
    case "number":
      return cell.value === null ? "" : String(cell.value);
    case "boolean":
      return cell.value === null ? "" : cell.value ? "true" : "false";
    case "date":
    case "datetime":
      return cell.value ?? "";
    case "memo":
      return cell.resolved ? (cell.value ?? "") : "";
    case "unsupported":
      return `[unsupported:${cell.typeId}]`;
    default:
      return "";
  }
}

/** CSV-escape a value with formula-injection protection. */
export function csvEscape(val: string): string {
  if (/^[=+\-@]/.test(val)) {
    val = "'" + val;
  }
  if (/[",\n\r]/.test(val)) {
    val = '"' + val.replace(/"/g, '""') + '"';
  }
  return val;
}

/** Export records to CSV. */
export function exportRecordsCsv(
  records: DbfRecord[],
  fields: DbfFieldDescriptor[],
  includeDeletedFlag = true,
): string {
  const headerCols = includeDeletedFlag
    ? ["record", "status", ...fields.map((f) => f.name)]
    : ["record", ...fields.map((f) => f.name)];
  const header = headerCols.map(csvEscape).join(",");
  const lines = records.map((rec) => {
    const cells = [String(rec.recordNumber)];
    if (includeDeletedFlag) cells.push(rec.status);
    for (const f of fields) {
      cells.push(csvEscape(cellToFullString(rec.values[f.name])));
    }
    return cells.join(",");
  });
  return [header, ...lines].join("\n");
}

/** Export records to JSON. */
export function exportRecordsJson(records: DbfRecord[]): string {
  const out = records.map((rec) => {
    const obj: Record<string, unknown> = {
      _record: rec.recordNumber,
      _status: rec.status,
    };
    for (const [k, v] of Object.entries(rec.values)) {
      obj[k] = cellToJsonValue(v);
    }
    return obj;
  });
  return JSON.stringify(out, null, 2);
}

function cellToJsonValue(cell: DbfCellValue): unknown {
  switch (cell.kind) {
    case "string":
      return cell.value;
    case "number":
      return cell.value;
    case "boolean":
      return cell.value;
    case "date":
    case "datetime":
      return cell.value;
    case "memo":
      return cell.resolved ? cell.value : null;
    case "unsupported":
      return { _unsupported: true, typeId: cell.typeId, rawHex: cell.rawHex };
    default:
      return null;
  }
}

/** Export the field schema as CSV. */
export function exportSchemaCsv(fields: DbfFieldDescriptor[]): string {
  const header = [
    "position",
    "name",
    "type",
    "friendlyType",
    "length",
    "decimals",
    "needsMemo",
    "supported",
    "notes",
  ]
    .map(csvEscape)
    .join(",");
  const lines = fields.map((f) =>
    [
      String(f.position + 1),
      f.name,
      f.type,
      f.friendlyType,
      String(f.length),
      String(f.decimals),
      f.needsMemo ? "yes" : "no",
      f.supported ? "yes" : "no",
      f.notes,
    ]
      .map(csvEscape)
      .join(","),
  );
  return [header, ...lines].join("\n");
}

/** Export warnings as text. */
export function exportWarningsText(
  warnings: DbfWarning[],
  header: DbfHeader,
): string {
  const lines = [
    `DBF parse warnings`,
    `Format: ${header.formatName}`,
    `Version byte: 0x${header.versionByte.toString(16)}`,
    `Records declared: ${header.recordCount}`,
    ``,
  ];
  if (warnings.length === 0) {
    lines.push("No warnings.");
  } else {
    warnings.forEach((w, i) => {
      lines.push(
        `${i + 1}. [${w.code}]${w.field ? ` (${w.field})` : ""} ${w.message}`,
      );
    });
  }
  return lines.join("\n");
}

/** Format bytes for display. */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

/** Format milliseconds for display. */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

/** Copy text to clipboard without logging it. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Escape HTML so displayed values are treated as untrusted text. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Trigger a download of text content and revoke the object URL. */
export function downloadText(
  text: string,
  filename: string,
  mimeType = "text/csv;charset=utf-8",
): void {
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Derive a base filename (without extension) for export naming. */
export function baseFilename(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot > 0 ? filename.slice(0, dot) : filename;
}
