/**
 * MDB / ACCDB parsing Web Worker
 * -------------------------------
 * Reads a Microsoft Access `.mdb` or `.accdb` database file entirely inside
 * the browser using the `mdb-reader` library, then posts a normalized
 * AccessDatabaseDocument back to the main thread. File contents never leave
 * the browser. The worker also serves on-demand table row batches so the
 * main thread never loads an entire large table into React state.
 *
 * Messages in:
 *   { type: "open-database", file: File }
 *   { type: "load-table-rows", tableName: string, offset: number, limit: number }
 *   { type: "cancel" }
 *   { type: "close" }
 *
 * Messages out:
 *   { phase: "reading"|"detecting"|"parsing"|"catalog", percent }
 *   { status: "ready", data: MdbParseResult }
 *   { status: "rows", tableName, columns, rows, offset, total, limit }
 *   { status: "error", reason, code? }
 */

import MDBReader from "mdb-reader";
import { Buffer } from "buffer";
import {
  detectAccessFormat,
  validateAccessHeader,
  normalizeColumnType,
  serializeCellValue,
  type AccessColumn,
  type AccessDatabaseDocument,
  type AccessTableSummary,
  type AccessWarning,
  type MdbParseResult,
  type AccessCellValue,
  MDB_LIMITS,
} from "../utils/mdbUtils";

interface OpenMessage {
  type: "open-database";
  file: File;
}

interface LoadRowsMessage {
  type: "load-table-rows";
  tableName: string;
  offset: number;
  limit: number;
}

interface CancelMessage {
  type: "cancel";
}

interface CloseMessage {
  type: "close";
}

type IncomingMessage =
  | OpenMessage
  | LoadRowsMessage
  | CancelMessage
  | CloseMessage;

let reader: MDBReader | null = null;
let currentFileBytes: Uint8Array | null = null;
let cancelled = false;

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data as IncomingMessage;
  try {
    switch (msg.type) {
      case "open-database":
        await handleOpen(msg);
        break;
      case "load-table-rows":
        await handleLoadRows(msg);
        break;
      case "cancel":
        cancelled = true;
        break;
      case "close":
        cleanup();
        break;
    }
  } catch (err: any) {
    postError(
      err?.message || "An error occurred while parsing the Access database.",
      "MDB_PARSER_INIT_FAILED",
    );
  }
};

function postProgress(phase: string, percent: number) {
  (self as any).postMessage({ phase, percent });
}

function postError(reason: string, code?: string) {
  (self as any).postMessage({ status: "error", reason, code });
}

function cleanup() {
  reader = null;
  currentFileBytes = null;
  cancelled = false;
}

async function handleOpen(msg: OpenMessage) {
  const { file } = msg;
  cancelled = false;
  cleanup();

  postProgress("reading", 5);

  if (file.size === 0) {
    postError(
      "This file does not appear to be a supported Microsoft Access database.",
      "MDB_INVALID_STRUCTURE",
    );
    return;
  }

  // Read the whole file into memory. mdb-reader requires a Buffer. In the
  // browser build it accepts a Uint8Array-backed buffer-like object.
  const arrayBuffer = await file.arrayBuffer();
  postProgress("reading", 25);

  const bytes = new Uint8Array(arrayBuffer);
  currentFileBytes = bytes;

  // Preliminary header validation (minimum required bytes only).
  const headerError = validateAccessHeader(bytes);
  if (headerError) {
    postError(headerError, "MDB_INVALID_STRUCTURE");
    return;
  }

  postProgress("detecting", 35);

  // Content-based format detection.
  const detection = detectAccessFormat(bytes);
  if (detection.detectedFormat === "unsupported") {
    postError(
      "This MDB or ACCDB variation is not currently supported.",
      "MDB_UNSUPPORTED_VERSION",
    );
    return;
  }
  if (detection.detectedFormat === "unknown") {
    postError(
      "This file does not appear to be a supported Microsoft Access database.",
      "MDB_INVALID_STRUCTURE",
    );
    return;
  }

  postProgress("parsing", 45);

  // Initialize the parser. mdb-reader's browser build expects a Buffer-like
  // object. We use the 'buffer' package to wrap the Uint8Array.
  try {
    reader = new MDBReader(Buffer.from(bytes) as any);
  } catch (err: any) {
    const msg = String(err?.message || "");
    // mdb-reader throws when it detects encryption / password protection.
    if (
      msg.toLowerCase().includes("password") ||
      msg.toLowerCase().includes("encrypt")
    ) {
      postError(
        "This Microsoft Access database appears to be password protected or encrypted. The browser viewer cannot currently open protected database content.",
        "MDB_PASSWORD_PROTECTED",
      );
    } else {
      postError(
        "This file does not appear to be a supported Microsoft Access database.",
        "MDB_INVALID_STRUCTURE",
      );
    }
    return;
  }

  postProgress("catalog", 60);

  // Detect password protection via the parser API.
  let passwordProtected = false;
  try {
    const pwd = reader.getPassword();
    if (pwd) passwordProtected = true;
  } catch {
    // getPassword may throw on some encrypted variants — treat as protected.
    passwordProtected = true;
  }

  if (passwordProtected) {
    postError(
      "This Microsoft Access database appears to be password protected or encrypted. The browser viewer cannot currently open protected database content.",
      "MDB_PASSWORD_PROTECTED",
    );
    return;
  }

  postProgress("catalog", 75);

  const warnings: AccessWarning[] = [];

  // Read table catalog.
  let userTableNames: string[] = [];
  let systemTableNames: string[] = [];
  let linkedTableNames: string[] = [];
  try {
    userTableNames = reader.getTableNames({
      normalTables: true,
      systemTables: false,
      linkedTables: false,
    });
  } catch {
    warnings.push({
      code: "catalog_user_read_failed",
      message: "Could not read the user table catalog.",
    });
  }
  try {
    systemTableNames = reader.getTableNames({
      normalTables: false,
      systemTables: true,
      linkedTables: false,
    });
  } catch {
    // System tables are optional — do not warn.
  }
  try {
    linkedTableNames = reader.getTableNames({
      normalTables: false,
      systemTables: false,
      linkedTables: true,
    });
  } catch {
    // Linked tables are optional — do not warn.
  }

  if (userTableNames.length > MDB_LIMITS.maxTableCount) {
    warnings.push({
      code: "table_count_excessive",
      message: `The database declares ${userTableNames.length} tables, which exceeds the supported preview limit of ${MDB_LIMITS.maxTableCount}. Only the first ${MDB_LIMITS.maxTableCount} will be listed.`,
    });
    userTableNames = userTableNames.slice(0, MDB_LIMITS.maxTableCount);
  }

  postProgress("catalog", 90);

  const tables: AccessTableSummary[] = [];
  const collectTable = (name: string, type: "user" | "system" | "linked") => {
    try {
      const table = reader!.getTable(name);
      const columns = table.getColumns();
      tables.push({
        name,
        displayName: name,
        type,
        rowCount: table.rowCount,
        columnCount: table.columnCount,
        hasPrimaryKey: columns.some((c: any) => c.autoLong || c.autoUUID),
        indexCount: 0,
        linkedTableInfo:
          type === "linked"
            ? "External linked source detected — connection blocked."
            : undefined,
        warnings: [],
      });
    } catch {
      tables.push({
        name,
        displayName: name,
        type,
        rowCount: 0,
        columnCount: 0,
        hasPrimaryKey: false,
        indexCount: 0,
        warnings: ["Table metadata could not be read."],
      });
      warnings.push({
        code: "table_metadata_failed",
        message: `Could not read metadata for table "${name}".`,
        table: name,
      });
    }
  };

  for (const name of userTableNames) collectTable(name, "user");
  for (const name of systemTableNames) collectTable(name, "system");
  for (const name of linkedTableNames) collectTable(name, "linked");

  // Database metadata.
  let creationDate: string | null = null;
  try {
    const d = reader.getCreationDate();
    if (d instanceof Date && !isNaN(d.getTime())) {
      creationDate = d.toISOString();
    }
  } catch {
    // Not available on all versions.
  }

  let defaultSortOrder = "Not available";
  try {
    const so = reader.getDefaultSortOrder();
    defaultSortOrder = `v${so.version}`;
  } catch {
    // Not available.
  }

  postProgress("catalog", 100);

  const document: AccessDatabaseDocument = {
    sourceFormat:
      detection.detectedFormat === "Microsoft Access ACCDB" ? "accdb" : "mdb",
    detectedFormat: detection.detectedFormat,
    detectedVersion: detection.detectedVersion,
    engineFamily: detection.engineFamily,
    originalFileSize: file.size,
    encoding: defaultSortOrder,
    databaseName: file.name,
    creationDate,
    passwordProtected,
    tableCount: tables.length,
    userTableCount: tables.filter((t) => t.type === "user").length,
    systemTableCount: tables.filter((t) => t.type === "system").length,
    linkedTableCount: tables.filter((t) => t.type === "linked").length,
    tables,
    warnings,
    parserMetadata: {
      parserName: "mdb-reader",
      parserVersion: "3.2.0",
      parseTimeMs: 0,
    },
  };

  const result: MdbParseResult = { document };
  (self as any).postMessage({ status: "ready", data: result });
}

async function handleLoadRows(msg: LoadRowsMessage) {
  if (!reader) {
    postError("No database is currently open.", "MDB_RECORD_READ_FAILED");
    return;
  }
  const { tableName, offset, limit } = msg;
  try {
    const table = reader.getTable(tableName);
    const parserColumns = table.getColumns();
    const columns: AccessColumn[] = parserColumns.map((c: any, i: number) => ({
      name: c.name,
      ordinal: i,
      sourceType: c.type,
      normalizedType: normalizeColumnType(c.type),
      nullable: c.nullable,
      autoLong: c.autoLong,
      autoUUID: c.autoUUID,
      fixedLength: c.fixedLength,
      size: c.size,
      precision: c.precision,
      scale: c.scale,
      warnings: [],
    }));

    if (columns.length > MDB_LIMITS.maxVisibleColumns) {
      columns.splice(MDB_LIMITS.maxVisibleColumns);
    }

    const effectiveLimit = Math.min(
      Math.max(1, limit),
      MDB_LIMITS.maxInteractiveRows,
    );
    const effectiveOffset = Math.max(0, offset);

    const rawData = table.getData({
      rowOffset: effectiveOffset,
      rowLimit: effectiveLimit,
    });

    const rows: AccessCellValue[][] = rawData.map((row: any) => {
      return columns.map((col) => {
        const raw = row[col.name];
        return serializeCellValue(col.sourceType, raw);
      });
    });

    (self as any).postMessage({
      status: "rows",
      tableName,
      columns,
      rows,
      offset: effectiveOffset,
      total: table.rowCount,
      limit: effectiveLimit,
    });
  } catch (err: any) {
    postError(
      err?.message || "An error occurred while reading table records.",
      "MDB_RECORD_READ_FAILED",
    );
  }
}
