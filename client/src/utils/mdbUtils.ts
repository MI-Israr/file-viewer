/**
 * MDB / ACCDB utility helpers
 * ----------------------------
 * Pure functions and types used by the Access database viewer. The actual
 * parsing is performed inside a Web Worker by `mdb-reader`; these helpers
 * define the normalized model, format detection, value serialization and
 * browser-local export routines. No file content ever leaves the browser.
 *
 * Parser: mdb-reader v3.2.0 (MIT) — pure TypeScript, browser-compatible.
 */

/* ------------------------------------------------------------------ */
/*  Normalized database model                                         */
/* ------------------------------------------------------------------ */

export type AccessSourceFormat = "mdb" | "accdb" | "unknown";

export type AccessDetectedFormat =
  | "Microsoft Access MDB"
  | "Microsoft Access ACCDB"
  | "unknown"
  | "unsupported";

export type AccessEngineFamily =
  | "Jet 3"
  | "Jet 4"
  | "ACE 14"
  | "ACE 15"
  | "ACE 16"
  | "ACE 17"
  | "Not detected";

/** Normalized column type categories understood by the viewer. */
export type AccessNormalizedType =
  | "boolean"
  | "byte"
  | "integer"
  | "long"
  | "bigint"
  | "single"
  | "double"
  | "numeric"
  | "currency"
  | "datetime"
  | "datetimeExtended"
  | "text"
  | "memo"
  | "guid"
  | "binary"
  | "ole"
  | "complex"
  | "unknown";

/** A cell value that has been serialized for safe transfer across the worker
 *  boundary and for rendering. Binary values become hex/base64 descriptors,
 *  BigInt and exact decimals become strings. */
export interface AccessCellValue {
  /** Normalized type category. */
  type: AccessNormalizedType;
  /** Raw source type name from the parser (e.g. "currency", "bigint"). */
  sourceType: string;
  /** True when the underlying value was null. */
  isNull: boolean;
  /** Human-readable representation safe to render as text. */
  display: string;
  /** Full text representation (for copy / expand). */
  full: string;
  /** Exact numeric string when the value is currency/numeric/bigint. */
  exact?: string;
  /** ISO date string when the value is a date/time. */
  iso?: string;
  /** Binary descriptor when the value is binary/OLE/attachment. */
  binary?: {
    byteLength: number;
    hexPreview: string;
    base64?: string;
    mimeHint?: string;
  };
  /** Complex (attachment) descriptor when the value is a multi-valued field. */
  complex?: {
    count: number;
    items: Array<{
      name: string;
      type: string;
      byteLength: number;
    }>;
  };
  /** True when the value type is not fully supported for preview. */
  unsupported?: boolean;
}

export interface AccessColumn {
  name: string;
  ordinal: number;
  sourceType: string;
  normalizedType: AccessNormalizedType;
  nullable: boolean;
  autoLong: boolean;
  autoUUID: boolean;
  fixedLength: boolean;
  size: number;
  precision?: number;
  scale?: number;
  warnings: string[];
}

export interface AccessTableSummary {
  name: string;
  displayName: string;
  type: "user" | "system" | "linked";
  rowCount: number;
  columnCount: number;
  hasPrimaryKey: boolean;
  indexCount: number;
  linkedTableInfo?: string;
  warnings: string[];
}

export interface AccessDatabaseDocument {
  sourceFormat: AccessSourceFormat;
  detectedFormat: AccessDetectedFormat;
  detectedVersion: string;
  engineFamily: AccessEngineFamily;
  originalFileSize: number;
  encoding: string;
  databaseName: string;
  creationDate: string | null;
  passwordProtected: boolean;
  tableCount: number;
  userTableCount: number;
  systemTableCount: number;
  linkedTableCount: number;
  tables: AccessTableSummary[];
  warnings: AccessWarning[];
  parserMetadata: {
    parserName: string;
    parserVersion: string;
    parseTimeMs: number;
  };
}

export interface AccessWarning {
  code: string;
  message: string;
  table?: string;
  column?: string;
}

/** A row batch returned from the worker. */
export interface AccessRowBatch {
  tableName: string;
  columns: AccessColumn[];
  rows: AccessCellValue[][];
  offset: number;
  total: number;
  limit: number;
}

export interface MdbParseResult {
  document: AccessDatabaseDocument;
}

/* ------------------------------------------------------------------ */
/*  Format detection                                                  */
/* ------------------------------------------------------------------ */

/**
 * MDB (Jet 3/4) files begin with a single byte 0x00 followed by version info.
 * ACCDB (ACE) files begin with the bytes 0x00 0x01 0x00 0x00 (Standard
 * Access 2007+ ACE header). We inspect the minimum required bytes only.
 *
 * Reference: mdb-reader / mdbtools header parsing.
 */
export function detectAccessFormat(bytes: Uint8Array): {
  detectedFormat: AccessDetectedFormat;
  engineFamily: AccessEngineFamily;
  detectedVersion: string;
} {
  // Need at least 24 bytes to read the database header page.
  if (bytes.length < 24) {
    return {
      detectedFormat: "unknown",
      engineFamily: "Not detected",
      detectedVersion: "Not detected",
    };
  }

  // The first byte of an Access database page is always 0x00 (page type 0).
  // Byte 0x14 (20) holds the database version:
  //   0x00 → Jet 3 (Access 97)
  //   0x01 → Jet 4 (Access 2000-2003)
  //   0x02 → Access 2002/2003 (still Jet 4 family)
  //   0x03..0x06 → ACE 14..17 (Access 2010-2019, ACCDB)
  // ACCDB additionally has a 0x00 0x01 0x00 0x00 signature at offset 0x15-0x18
  // region in some builds, but the version byte is the most reliable signal.
  const versionByte = bytes[0x14];

  // Distinguish MDB vs ACCDB: ACCDB files use the ACE engine and have a
  // distinct encrypted-header region. The simplest reliable signal is the
  // version byte: 0x00-0x02 = Jet (MDB), 0x03+ = ACE (ACCDB).
  if (versionByte <= 0x02) {
    const engine: AccessEngineFamily = versionByte === 0x00 ? "Jet 3" : "Jet 4";
    const version =
      versionByte === 0x00 ? "Jet 3 (Access 97)" : "Jet 4 (Access 2000-2003)";
    return {
      detectedFormat: "Microsoft Access MDB",
      engineFamily: engine,
      detectedVersion: version,
    };
  }

  if (versionByte >= 0x03 && versionByte <= 0x06) {
    const aceMap: Record<number, AccessEngineFamily> = {
      3: "ACE 14",
      4: "ACE 15",
      5: "ACE 16",
      6: "ACE 17",
    };
    const ace = aceMap[versionByte] || "ACE 16";
    const versionMap: Record<number, string> = {
      3: "ACE 14 (Access 2010)",
      4: "ACE 15 (Access 2013)",
      5: "ACE 16 (Access 2016)",
      6: "ACE 17 (Access 2019)",
    };
    return {
      detectedFormat: "Microsoft Access ACCDB",
      engineFamily: ace,
      detectedVersion: versionMap[versionByte] || "ACE (Access 2010+)",
    };
  }

  return {
    detectedFormat: "unsupported",
    engineFamily: "Not detected",
    detectedVersion: "Unsupported",
  };
}

/** Validate the minimum required header bytes for a plausible Access file. */
export function validateAccessHeader(bytes: Uint8Array): string | null {
  if (bytes.length === 0) return "This file is empty.";
  if (bytes.length < 24) {
    return "The database structure appears incomplete or truncated.";
  }
  // First byte of an Access database page is 0x00.
  if (bytes[0] !== 0x00) {
    return "This file does not appear to be a supported Microsoft Access database.";
  }
  const versionByte = bytes[0x14];
  if (versionByte > 0x06) {
    return "This MDB or ACCDB variation is not currently supported.";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Type normalization                                                */
/* ------------------------------------------------------------------ */

export function normalizeColumnType(sourceType: string): AccessNormalizedType {
  switch (sourceType) {
    case "boolean":
      return "boolean";
    case "byte":
      return "byte";
    case "integer":
      return "integer";
    case "long":
      return "long";
    case "bigint":
      return "bigint";
    case "float":
      return "single";
    case "double":
      return "double";
    case "numeric":
      return "numeric";
    case "currency":
      return "currency";
    case "datetime":
      return "datetime";
    case "datetimextended":
      return "datetimeExtended";
    case "text":
      return "text";
    case "memo":
      return "memo";
    case "repid":
      return "guid";
    case "binary":
      return "binary";
    case "ole":
      return "ole";
    case "complex":
      return "complex";
    default:
      return "unknown";
  }
}

/* ------------------------------------------------------------------ */
/*  Value serialization (worker → main thread)                       */
/* ------------------------------------------------------------------ */

const MAX_HEX_PREVIEW = 64; // bytes shown in hex preview
const MAX_BASE64_PREVIEW = 0; // base64 only on demand in the UI

function bytesToHex(bytes: Uint8Array, max: number): string {
  const slice = bytes.slice(0, max);
  return Array.from(slice)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join(" ");
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + chunk, bytes.length)),
    );
  }
  return btoa(binary);
}

/** Detect a plausible MIME hint from OLE/binary header bytes. */
function detectMimeHint(bytes: Uint8Array): string | undefined {
  if (bytes.length >= 8) {
    const sig = bytes.slice(0, 8);
    // PNG
    if (
      sig[0] === 0x89 &&
      sig[1] === 0x50 &&
      sig[2] === 0x4e &&
      sig[3] === 0x47
    )
      return "image/png";
    // JPEG
    if (sig[0] === 0xff && sig[1] === 0xd8 && sig[2] === 0xff)
      return "image/jpeg";
    // GIF
    if (sig[0] === 0x47 && sig[1] === 0x49 && sig[2] === 0x46)
      return "image/gif";
    // PDF
    if (
      sig[0] === 0x25 &&
      sig[1] === 0x50 &&
      sig[2] === 0x44 &&
      sig[3] === 0x46
    )
      return "application/pdf";
    // BMP
    if (sig[0] === 0x42 && sig[1] === 0x4d) return "image/bmp";
  }
  return undefined;
}

/**
 * Convert a raw parser value into a serializable AccessCellValue. This runs in
 * the worker so the main thread never receives Buffer / bigint objects that
 * may not survive structuredClone in all browsers.
 */
export function serializeCellValue(
  sourceType: string,
  value: unknown,
): AccessCellValue {
  const normalizedType = normalizeColumnType(sourceType);

  if (value === null || value === undefined) {
    return {
      type: normalizedType,
      sourceType,
      isNull: true,
      display: "",
      full: "",
    };
  }

  switch (sourceType) {
    case "boolean":
      return {
        type: "boolean",
        sourceType,
        isNull: false,
        display: value ? "True" : "False",
        full: value ? "true" : "false",
      };

    case "byte":
    case "integer":
    case "long":
    case "float":
    case "double": {
      const n = value as number;
      const display = String(n);
      return {
        type: normalizedType,
        sourceType,
        isNull: false,
        display,
        full: display,
        exact: Number.isFinite(n) ? display : undefined,
      };
    }

    case "bigint": {
      const s = (value as bigint).toString();
      return {
        type: "bigint",
        sourceType,
        isNull: false,
        display: s,
        full: s,
        exact: s,
      };
    }

    case "currency":
    case "numeric": {
      // mdb-reader returns these as exact strings already.
      const s = String(value);
      return {
        type: normalizedType,
        sourceType,
        isNull: false,
        display: s,
        full: s,
        exact: s,
      };
    }

    case "datetime": {
      const d = value as Date;
      if (!(d instanceof Date) || isNaN(d.getTime())) {
        return {
          type: "datetime",
          sourceType,
          isNull: false,
          display: "Invalid date",
          full: "Invalid date",
        };
      }
      const iso = d.toISOString();
      const display = d.toLocaleString(undefined, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
      return {
        type: "datetime",
        sourceType,
        isNull: false,
        display,
        full: display,
        iso,
      };
    }

    case "datetimextended": {
      const s = String(value);
      return {
        type: "datetimeExtended",
        sourceType,
        isNull: false,
        display: s,
        full: s,
      };
    }

    case "text":
    case "memo": {
      const s = String(value);
      const truncated = s.length > 500 ? s.slice(0, 500) + "…" : s;
      return {
        type: normalizedType,
        sourceType,
        isNull: false,
        display: truncated,
        full: s,
      };
    }

    case "repid": {
      const s = String(value);
      return {
        type: "guid",
        sourceType,
        isNull: false,
        display: s,
        full: s,
      };
    }

    case "binary":
    case "ole": {
      const buf = value as Uint8Array | ArrayBuffer | unknown;
      let u8: Uint8Array;
      if (buf instanceof Uint8Array) {
        u8 = buf;
      } else if (buf instanceof ArrayBuffer) {
        u8 = new Uint8Array(buf);
      } else {
        // Buffer-like or unknown — coerce via Array.from when possible.
        try {
          u8 = new Uint8Array(Array.from(buf as Iterable<number>));
        } catch {
          return {
            type: normalizedType,
            sourceType,
            isNull: false,
            display:
              "Complex value detected — detailed preview is not currently supported.",
            full: "",
            unsupported: true,
          };
        }
      }
      const hexPreview = bytesToHex(u8, MAX_HEX_PREVIEW);
      const binary: AccessCellValue["binary"] = {
        byteLength: u8.length,
        hexPreview,
      };
      if (MAX_BASE64_PREVIEW > 0 && u8.length <= 1024 * 1024) {
        binary.base64 = bytesToBase64(u8);
      }
      const mimeHint = detectMimeHint(u8);
      if (mimeHint) binary.mimeHint = mimeHint;
      return {
        type: normalizedType,
        sourceType,
        isNull: false,
        display: `${u8.length} bytes`,
        full: hexPreview,
        binary,
      };
    }

    case "complex": {
      // Attachments array. We surface metadata only — never auto-execute.
      const items = Array.isArray(value) ? (value as any[]) : [];
      const summary = items.map((it) => ({
        name: String(it?.name ?? ""),
        type: String(it?.type ?? ""),
        byteLength: it?.data?.length ?? 0,
      }));
      return {
        type: "complex",
        sourceType,
        isNull: false,
        display: `${items.length} attachment${items.length === 1 ? "" : "s"}`,
        full: JSON.stringify(summary, null, 2),
        complex: {
          count: items.length,
          items: summary,
        },
      };
    }

    default:
      return {
        type: "unknown",
        sourceType,
        isNull: false,
        display:
          "Complex value detected — detailed preview is not currently supported.",
        full: "",
        unsupported: true,
      };
  }
}

/* ------------------------------------------------------------------ */
/*  Export helpers                                                    */
/* ------------------------------------------------------------------ */

/** CSV-escape a single text cell, protecting against formula injection. */
export function csvEscape(val: string): string {
  if (/^[=+\-@]/.test(val)) {
    val = "'" + val;
  }
  if (/[",\n\r]/.test(val)) {
    val = '"' + val.replace(/"/g, '""') + '"';
  }
  return val;
}

/** Convert a cell value to a full export string. */
export function cellToExportString(cell: AccessCellValue): string {
  if (cell.isNull) return "";
  if (cell.exact !== undefined) return cell.exact;
  if (cell.iso) return cell.iso;
  if (cell.binary) return `[binary ${cell.binary.byteLength} bytes]`;
  if (cell.complex) return `[${cell.complex.count} attachments]`;
  if (cell.unsupported) return "[unsupported]";
  return cell.full;
}

/** Export rows to CSV. Preserves exact numeric strings. */
export function exportRowsCsv(
  columns: AccessColumn[],
  rows: AccessCellValue[][],
): string {
  const header = columns.map((c) => csvEscape(c.name)).join(",");
  const lines = rows.map((row) =>
    row.map((cell) => csvEscape(cellToExportString(cell))).join(","),
  );
  return [header, ...lines].join("\n");
}

/** Export rows to JSON. BigInt / exact decimals are exported as strings. */
export function exportRowsJson(
  columns: AccessColumn[],
  rows: AccessCellValue[][],
): string {
  const out = rows.map((row) => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      const cell = row[i];
      if (cell.isNull) {
        obj[col.name] = null;
      } else if (cell.exact !== undefined) {
        // Exact numeric values are exported as strings to preserve precision.
        obj[col.name] = cell.exact;
      } else if (cell.iso) {
        obj[col.name] = cell.iso;
      } else if (cell.binary) {
        obj[col.name] = {
          _type: "binary",
          byteLength: cell.binary.byteLength,
          mimeHint: cell.binary.mimeHint ?? null,
        };
      } else if (cell.complex) {
        obj[col.name] = {
          _type: "complex",
          count: cell.complex.count,
        };
      } else if (cell.unsupported) {
        obj[col.name] = { _unsupported: true };
      } else {
        obj[col.name] = cell.full;
      }
    });
    return obj;
  });
  return JSON.stringify(out, null, 2);
}

/** Export rows to JSONL (one record per line). */
export function exportRowsJsonl(
  columns: AccessColumn[],
  rows: AccessCellValue[][],
): string {
  const out = rows.map((row) => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      const cell = row[i];
      if (cell.isNull) {
        obj[col.name] = null;
      } else if (cell.exact !== undefined) {
        obj[col.name] = cell.exact;
      } else if (cell.iso) {
        obj[col.name] = cell.iso;
      } else if (cell.binary) {
        obj[col.name] = {
          _type: "binary",
          byteLength: cell.binary.byteLength,
        };
      } else if (cell.complex) {
        obj[col.name] = { _type: "complex", count: cell.complex.count };
      } else if (cell.unsupported) {
        obj[col.name] = { _unsupported: true };
      } else {
        obj[col.name] = cell.full;
      }
    });
    return obj;
  });
  return out.map((o) => JSON.stringify(o)).join("\n");
}

/** Export table schema as JSON. */
export function exportSchemaJson(columns: AccessColumn[]): string {
  return JSON.stringify(columns, null, 2);
}

/** Export table schema as CSV. */
export function exportSchemaCsv(columns: AccessColumn[]): string {
  const header = [
    "ordinal",
    "name",
    "sourceType",
    "normalizedType",
    "nullable",
    "autoLong",
    "autoUUID",
    "fixedLength",
    "size",
    "precision",
    "scale",
  ];
  const lines = columns.map((c) =>
    [
      c.ordinal,
      csvEscape(c.name),
      c.sourceType,
      c.normalizedType,
      c.nullable,
      c.autoLong,
      c.autoUUID,
      c.fixedLength,
      c.size,
      c.precision ?? "",
      c.scale ?? "",
    ]
      .map((v) => csvEscape(String(v)))
      .join(","),
  );
  return [header.join(","), ...lines].join("\n");
}

/** Export the warnings report as text. */
export function exportWarningsText(document: AccessDatabaseDocument): string {
  const lines = [
    `# FileViewerHub MDB & ACCDB Viewer — Warnings Report`,
    `Database: ${document.databaseName || "Not available"}`,
    `Detected format: ${document.detectedFormat}`,
    `Detected version: ${document.detectedVersion}`,
    `Warnings: ${document.warnings.length}`,
    "",
  ];
  for (const w of document.warnings) {
    lines.push(
      `[${w.code}]${w.table ? ` table=${w.table}` : ""}${w.column ? ` column=${w.column}` : ""}: ${w.message}`,
    );
  }
  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/*  Shared display helpers (re-exported for the dashboard)            */
/* ------------------------------------------------------------------ */

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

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

export function baseFilename(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot > 0 ? filename.slice(0, dot) : filename;
}

/* ------------------------------------------------------------------ */
/*  Structural limits                                                  */
/* ------------------------------------------------------------------ */

export const MDB_LIMITS = {
  defaultPreviewRows: 500,
  maxInteractiveRows: 10000,
  maxVisibleColumns: 255,
  maxTableCount: 10000,
  maxSavedQueryCount: 10000,
  maxRelationshipCount: 100000,
  maxMemoPreview: 2 * 1024 * 1024,
  maxBinaryPreview: 1024 * 1024,
  maxRawMetadataPreview: 2 * 1024 * 1024,
  maxNestedMetadataDepth: 50,
  rowBatchOptions: [100, 500, 1000, 5000, 10000],
} as const;
