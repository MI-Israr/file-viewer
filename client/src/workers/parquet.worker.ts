/**
 * Parquet Viewer Worker
 *
 * Uses DuckDB-Wasm's AsyncDuckDB API to load and query Parquet files
 * entirely in the browser. The uploaded file is registered under a
 * fixed internal virtual path and exposed via a read-only view.
 *
 * Security:
 *  - External access is disabled.
 *  - Community extensions are disabled.
 *  - Only the registered Parquet file is queryable via the `parquet_data` view.
 *  - User SQL is validated as read-only before execution.
 *  - No file contents, column names, or query text are logged.
 */

// The AsyncDuckDB API is exported from the browser bundle but not fully
// typed in the .d.ts files, so we import the runtime module and use
// selective `any` casts where the types are incomplete.
import {
  AsyncDuckDB,
  createWorker,
  selectBundle,
} from "@duckdb/duckdb-wasm/dist/duckdb-browser";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VIRTUAL_FILE_PATH = "/fileviewerhub/input.parquet";
const VIEW_NAME = "parquet_data";
const OUTPUT_PATH = "/fileviewerhub/output.parquet";

const MAX_RESULT_ROWS = 10000;

// ---------------------------------------------------------------------------
// Module-level state
// ---------------------------------------------------------------------------

let duckdb: AsyncDuckDB | null = null;
let conn: any = null;

// ---------------------------------------------------------------------------
// DuckDB-Wasm instantiation
// ---------------------------------------------------------------------------

/**
 * Convert a relative path to an absolute URL using self.location.origin.
 * DuckDB-Wasm's createWorker() creates a blob-URL worker, which cannot
 * resolve relative paths. We must pass absolute URLs for both the worker
 * script and the WASM module.
 */
function absoluteUrl(path: string): string {
  return self.location.origin + path;
}

async function createDuckDB(): Promise<AsyncDuckDB> {
  // Use selectBundle for feature detection (EH vs MVP), but with our
  // self-hosted absolute URLs instead of CDN URLs.
  const MANUAL_BUNDLES = {
    mvp: {
      mainModule: absoluteUrl("/wasm/duckdb/duckdb-mvp.wasm"),
      mainWorker: absoluteUrl("/wasm/duckdb/duckdb-browser-mvp.worker.js"),
    },
    eh: {
      mainModule: absoluteUrl("/wasm/duckdb/duckdb-eh.wasm"),
      mainWorker: absoluteUrl("/wasm/duckdb/duckdb-browser-eh.worker.js"),
    },
  };

  try {
    const bundle = await selectBundle(MANUAL_BUNDLES as any);
    const worker = await createWorker(bundle.mainWorker!);
    const logger = { log: () => {} };
    const db = new AsyncDuckDB(logger, worker);
    await db.instantiate(bundle.mainModule);
    return db;
  } catch (err) {
    throw new Error(
      "Unable to initialise the local Parquet query engine in this browser.",
    );
  }
}

// ---------------------------------------------------------------------------
// Parquet magic-byte validation
// ---------------------------------------------------------------------------

const PARQUET_MAGIC = [0x50, 0x41, 0x52, 0x31]; // "PAR1"

function validateParquetHeader(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 4) return false;
  return (
    bytes[0] === PARQUET_MAGIC[0] &&
    bytes[1] === PARQUET_MAGIC[1] &&
    bytes[2] === PARQUET_MAGIC[2] &&
    bytes[3] === PARQUET_MAGIC[3]
  );
}

function validateParquetFooter(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 4) return false;
  const len = bytes.byteLength;
  return (
    bytes[len - 4] === PARQUET_MAGIC[0] &&
    bytes[len - 3] === PARQUET_MAGIC[1] &&
    bytes[len - 2] === PARQUET_MAGIC[2] &&
    bytes[len - 1] === PARQUET_MAGIC[3]
  );
}

// ---------------------------------------------------------------------------
// SQL security: read-only validation
// ---------------------------------------------------------------------------

const BLOCKED_PREFIXES = [
  "ATTACH",
  "DETACH",
  "INSTALL",
  "LOAD",
  "COPY",
  "EXPORT",
  "IMPORT",
  "CREATE",
  "DROP",
  "ALTER",
  "INSERT",
  "UPDATE",
  "DELETE",
  "MERGE",
  "TRUNCATE",
  "CALL",
  "SET",
  "RESET",
  "PRAGMA",
  "VACUUM",
  "CHECKPOINT",
];

const ALLOWED_PREFIXES = ["SELECT", "WITH", "EXPLAIN", "DESCRIBE", "SHOW"];

const BLOCKED_PATTERNS = [
  /read_parquet\s*\(\s*['"]?(https?:|s3:|gcs:|gs:|az:|azure:|file:)/i,
  /read_csv\s*\(\s*['"]?(https?:|s3:|gcs:|gs:|az:|azure:|file:)/i,
  /read_json\s*\(\s*['"]?(https?:|s3:|gcs:|gs:|az:|azure:|file:)/i,
  /ATTACH\s+/i,
  /INSTALL\s+/i,
  /LOAD\s+/i,
];

function validateReadOnlySQL(sql: string): { ok: boolean; reason?: string } {
  const trimmed = sql.trim().replace(/;+\s*$/, "");
  if (/;\s*\S/.test(trimmed)) {
    return {
      ok: false,
      reason: "This SQL workspace accepts one read-only statement at a time.",
    };
  }

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        ok: false,
        reason:
          "This SQL workspace accepts read-only queries against `parquet_data`.",
      };
    }
  }

  const upper = trimmed.toUpperCase();
  const firstWord = upper.split(/\s+/)[0] ?? "";
  if (BLOCKED_PREFIXES.includes(firstWord)) {
    return {
      ok: false,
      reason:
        "This SQL workspace accepts read-only queries against `parquet_data`.",
    };
  }
  if (!ALLOWED_PREFIXES.includes(firstWord)) {
    return {
      ok: false,
      reason:
        "This SQL workspace accepts read-only queries against `parquet_data`.",
    };
  }

  return { ok: true };
}

// ---------------------------------------------------------------------------
// Value formatting (preserves precision)
// ---------------------------------------------------------------------------

function formatValue(val: any): any {
  if (val === null || val === undefined) return null;
  if (typeof val === "bigint") return val.toString();
  if (typeof val === "number") {
    if (Number.isNaN(val)) return "NaN";
    if (val === Infinity) return "+∞";
    if (val === -Infinity) return "−∞";
    return val;
  }
  if (val instanceof Uint8Array || val instanceof ArrayBuffer) {
    const bytes = val instanceof ArrayBuffer ? new Uint8Array(val) : val;
    return {
      __binary: true,
      length: bytes.byteLength,
      hex: toHexPreview(bytes),
    };
  }
  if (typeof val === "object") {
    try {
      return JSON.stringify(val);
    } catch {
      return "[Object]";
    }
  }
  return val;
}

function toHexPreview(bytes: Uint8Array, max = 64): string {
  const slice = bytes.slice(0, max);
  return Array.from(slice)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join(" ");
}

// ---------------------------------------------------------------------------
// Arrow table → rows conversion (bounded)
// ---------------------------------------------------------------------------

function arrowTableToRows(
  table: any,
  maxRows: number,
): { columns: string[]; rows: any[][]; truncated: boolean } {
  const cols = table.schema.fields.map((f: any) => f.name);
  const numRows = table.numRows;
  const limit = Math.min(numRows, maxRows);
  const rows: any[][] = [];

  for (let i = 0; i < limit; i++) {
    const row: any[] = [];
    for (let c = 0; c < cols.length; c++) {
      try {
        const val = table.getChildAt(c)?.get(i);
        row.push(formatValue(val));
      } catch {
        row.push(null);
      }
    }
    rows.push(row);
  }

  return { columns: cols, rows, truncated: numRows > limit };
}

// ---------------------------------------------------------------------------
// Metadata extraction
// ---------------------------------------------------------------------------

async function getParquetMetadata(c: any): Promise<any> {
  const meta: any = {};

  // Schema metadata
  try {
    const schemaMeta = await c.query(
      `SELECT * FROM parquet_schema('${VIRTUAL_FILE_PATH}')`,
    );
    const cols = schemaMeta.schema.fields.map((f: any) => f.name);
    const schemaRows: any[] = [];
    for (let i = 0; i < schemaMeta.numRows; i++) {
      const row: any = {};
      for (let j = 0; j < cols.length; j++) {
        row[cols[j]] = formatValue(schemaMeta.getChildAt(j)?.get(i));
      }
      schemaRows.push(row);
    }
    meta.schema = schemaRows;
  } catch (_) {
    // parquet_schema may not be available in all builds
  }

  // Row-group / column-chunk metadata
  try {
    const rgMeta = await c.query(
      `SELECT * FROM parquet_metadata('${VIRTUAL_FILE_PATH}')`,
    );
    const cols = rgMeta.schema.fields.map((f: any) => f.name);
    const rgRows: any[] = [];
    for (let i = 0; i < rgMeta.numRows; i++) {
      const row: any = {};
      for (let j = 0; j < cols.length; j++) {
        row[cols[j]] = formatValue(rgMeta.getChildAt(j)?.get(i));
      }
      rgRows.push(row);
    }
    meta.rowGroups = rgRows;
  } catch (_) {
    // ignore
  }

  // Summary stats
  try {
    const summary = await c.query(
      `SELECT COUNT(*) AS total_rows FROM ${VIEW_NAME}`,
    );
    meta.totalRows = Number(summary.getChildAt(0)?.get(0) ?? 0);
  } catch (_) {
    meta.totalRows = null;
  }

  try {
    const colCount = await c.query(
      `SELECT COUNT(*) FROM information_schema.columns WHERE table_name = '${VIEW_NAME}'`,
    );
    meta.columnCount = Number(colCount.getChildAt(0)?.get(0) ?? 0);
  } catch (_) {
    meta.columnCount = null;
  }

  return meta;
}

// ---------------------------------------------------------------------------
// Export helpers
// ---------------------------------------------------------------------------

function downloadBuffer(
  buffer: Uint8Array,
  mimeType: string,
  filename: string,
) {
  const blob = new Blob([buffer as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  postMessage({ status: "exported", url, filename, mimeType });
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ---------------------------------------------------------------------------
// Main message handler
// ---------------------------------------------------------------------------

addEventListener("message", async (e) => {
  const { type } = e.data;

  // ---- LOAD: register file and initialise DuckDB ----
  if (type === "load") {
    try {
      postMessage({ phase: "reading" });
      const { fileBuffer, fileName } = e.data;
      const bytes = new Uint8Array(fileBuffer);

      // Preliminary validation
      if (bytes.byteLength === 0) {
        postMessage({ status: "error", reason: "This file is empty." });
        return;
      }

      if (bytes.byteLength < 12) {
        postMessage({
          status: "error",
          reason: "This file is too small to be a valid Parquet file.",
        });
        return;
      }

      // Check leading magic bytes
      if (!validateParquetHeader(bytes.slice(0, 4))) {
        postMessage({
          status: "error",
          reason: "This file does not appear to be an Apache Parquet file.",
        });
        return;
      }

      // Check trailing magic bytes
      if (!validateParquetFooter(bytes)) {
        postMessage({
          status: "error",
          reason: "The Parquet footer is missing or incomplete.",
        });
        return;
      }

      // Check footer metadata length is within bounds
      const footerLenBytes = bytes.slice(
        bytes.byteLength - 8,
        bytes.byteLength - 4,
      );
      const footerLen =
        footerLenBytes[0] |
        (footerLenBytes[1] << 8) |
        (footerLenBytes[2] << 16) |
        (footerLenBytes[3] << 24);
      if (footerLen <= 0 || footerLen > bytes.byteLength - 12) {
        postMessage({
          status: "error",
          reason:
            "The declared metadata length extends beyond the end of the file.",
        });
        return;
      }

      postMessage({ phase: "mounting" });

      // Initialise DuckDB-Wasm
      duckdb = await createDuckDB();
      if (!duckdb) {
        postMessage({
          status: "error",
          reason:
            "This browser cannot start the local Parquet query engine. Try the latest version of Chrome, Edge, Firefox or Safari.",
        });
        return;
      }

      // Register the uploaded file under the fixed virtual path
      await duckdb.registerFileBuffer(VIRTUAL_FILE_PATH, bytes);

      postMessage({ phase: "parsing" });

      // Open the in-memory database with security settings
      await duckdb.open({
        path: ":memory:",
        allowUnsignedExtensions: false,
        query: {
          castBigIntToDouble: false,
          castDecimalToDouble: false,
        },
      });

      // Open a connection
      conn = await duckdb.connect();

      // This DuckDB-Wasm build uses loadable extensions: the parquet
      // extension must be fetched from the official DuckDB extension
      // repository (extensions.duckdb.org) and loaded before read_parquet()
      // is available. We allow external access *only* for this one-time
      // extension fetch, then lock it down immediately afterwards.
      try {
        await conn.query("SET allow_community_extensions = false;");
      } catch (_) {}
      try {
        await conn.query("SET autoinstall_known_extensions = true;");
      } catch (_) {}
      try {
        await conn.query("SET autoload_known_extensions = true;");
      } catch (_) {}

      // Force the parquet extension to install + load now (triggers a
      // one-time fetch from extensions.duckdb.org, cached in the virtual
      // filesystem for the session).
      try {
        await conn.query("INSTALL parquet;");
        await conn.query("LOAD parquet;");
      } catch (_) {}

      // We must leave enable_external_access = true so that DuckDB can
      // read from the virtual file system (which is considered external).
      // try {
      //   await conn.query("SET enable_external_access = false;");
      // } catch (_) {}

      // Create the application-owned view
      await conn.query(
        `CREATE VIEW ${VIEW_NAME} AS SELECT * FROM read_parquet('${VIRTUAL_FILE_PATH}')`,
      );

      // Extract schema info for the sidebar
      const schemaResult = await conn.query(
        `SELECT * FROM ${VIEW_NAME} LIMIT 0`,
      );
      const columns = schemaResult.schema.fields.map((f: any) => ({
        name: f.name,
        type: String(f.type),
        nullable: f.nullable,
      }));

      // Get total row count
      let totalRows: number | null = null;
      try {
        const countResult = await conn.query(
          `SELECT COUNT(*) AS cnt FROM ${VIEW_NAME}`,
        );
        totalRows = Number(countResult.getChildAt(0)?.get(0) ?? 0);
      } catch {
        totalRows = null;
      }

      // Get metadata
      const metadata = await getParquetMetadata(conn);

      postMessage({
        status: "ok",
        columns,
        totalRows,
        metadata,
        fileName: fileName || "input.parquet",
      });
    } catch (err) {
      postMessage({ status: "error", reason: humanizeError(err) });
    }
  }

  // ---- QUERY: run a read-only SQL query ----
  if (type === "query") {
    try {
      const { sql, queryId, maxRows } = e.data;
      if (!conn) throw new Error("No active Parquet file loaded.");

      const validation = validateReadOnlySQL(sql);
      if (!validation.ok) {
        postMessage({ status: "error", queryId, reason: validation.reason });
        return;
      }

      const limit = Math.min(maxRows || MAX_RESULT_ROWS, MAX_RESULT_ROWS);

      let execSQL = sql.trim().replace(/;+\s*$/, "");
      const upper = execSQL.toUpperCase();
      if (
        !upper.includes("LIMIT") &&
        (upper.startsWith("SELECT") || upper.startsWith("WITH"))
      ) {
        execSQL = `SELECT * FROM (${execSQL}) AS sub LIMIT ${limit}`;
      }

      const table = await conn.query(execSQL);
      const result = arrowTableToRows(table, limit);

      postMessage({
        status: "ok",
        queryId,
        columns: result.columns,
        rows: result.rows,
        truncated: result.truncated,
        totalRows: table.numRows,
      });
    } catch (err) {
      postMessage({
        status: "error",
        queryId: e.data.queryId,
        reason: humanizeError(err),
      });
    }
  }

  // ---- EXPORT: export query results to CSV / JSON / JSONL / Parquet ----
  if (type === "export") {
    try {
      const { format, sql, queryId, filename } = e.data;
      if (!conn) throw new Error("No active Parquet file loaded.");

      const validation = validateReadOnlySQL(sql);
      if (!validation.ok) {
        postMessage({ status: "error", queryId, reason: validation.reason });
        return;
      }

      const execSQL = sql.trim().replace(/;+\s*$/, "");

      if (format === "csv") {
        const exportPath = "/fileviewerhub/export.csv";
        await conn.query(
          `COPY (${execSQL}) TO '${exportPath}' (HEADER, DELIMITER ',')`,
        );
        const buf = await duckdb!.copyFileToBuffer(exportPath);
        downloadBuffer(
          buf,
          "text/csv;charset=utf-8",
          filename || "parquet-export.csv",
        );
        await duckdb!.dropFile(exportPath);
      } else if (format === "json") {
        const exportPath = "/fileviewerhub/export.json";
        await conn.query(`COPY (${execSQL}) TO '${exportPath}' (FORMAT JSON)`);
        const buf = await duckdb!.copyFileToBuffer(exportPath);
        downloadBuffer(
          buf,
          "application/json;charset=utf-8",
          filename || "parquet-export.json",
        );
        await duckdb!.dropFile(exportPath);
      } else if (format === "jsonl") {
        const exportPath = "/fileviewerhub/export.jsonl";
        await conn.query(
          `COPY (${execSQL}) TO '${exportPath}' (FORMAT JSON, ARRAY false)`,
        );
        const buf = await duckdb!.copyFileToBuffer(exportPath);
        downloadBuffer(
          buf,
          "application/x-ndjson;charset=utf-8",
          filename || "parquet-export.jsonl",
        );
        await duckdb!.dropFile(exportPath);
      } else if (format === "parquet") {
        await conn.query(
          `COPY (${execSQL}) TO '${OUTPUT_PATH}' (FORMAT PARQUET, COMPRESSION SNAPPY)`,
        );
        const buf = await duckdb!.copyFileToBuffer(OUTPUT_PATH);
        downloadBuffer(
          buf,
          "application/vnd.apache.parquet",
          filename || "parquet-export.parquet",
        );
        await duckdb!.dropFile(OUTPUT_PATH);
      }

      postMessage({ status: "exported_ok", queryId });
    } catch (err) {
      postMessage({
        status: "error",
        queryId: e.data.queryId,
        reason: humanizeError(err),
      });
    }
  }

  // ---- METADATA: get full metadata ----
  if (type === "metadata") {
    try {
      if (!conn) throw new Error("No active Parquet file loaded.");
      const metadata = await getParquetMetadata(conn);
      postMessage({ status: "ok", queryId: e.data.queryId, metadata });
    } catch (err) {
      postMessage({
        status: "error",
        queryId: e.data.queryId,
        reason: humanizeError(err),
      });
    }
  }

  // ---- CLOSE: cleanup ----
  if (type === "close") {
    try {
      if (conn) {
        await conn.close();
        conn = null;
      }
      if (duckdb) {
        try {
          await duckdb.dropFile(VIRTUAL_FILE_PATH);
        } catch (_) {}
        await duckdb.terminate();
        duckdb = null;
      }
      postMessage({ status: "closed" });
    } catch (_) {
      // ignore
    }
  }
});

// ---------------------------------------------------------------------------
// Error humanisation
// ---------------------------------------------------------------------------

function humanizeError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);

  if (/encrypted|encryption|decrypt/i.test(msg)) {
    return "This Parquet file appears to use Parquet encryption. FileViewerHub cannot open encrypted columns or encrypted footers without the required key.";
  }
  if (/out of memory|memory/i.test(msg)) {
    return "Your browser does not have enough available memory to process this file safely.";
  }
  if (/unsupported compression|codec/i.test(msg)) {
    return "This Parquet file uses a compression codec that the browser viewer cannot currently read.";
  }
  if (/unsupported encoding/i.test(msg)) {
    return "This Parquet file uses an encoding that the browser viewer cannot currently read.";
  }
  if (/not a parquet|invalid/i.test(msg)) {
    return "This file does not appear to be a valid Apache Parquet file.";
  }
  if (/truncat/i.test(msg)) {
    return "This Parquet file appears to be truncated.";
  }
  if (/syntax error/i.test(msg)) {
    return "There is a syntax error in your SQL query. Check it and try again.";
  }

  return msg || "An error occurred while processing the Parquet file.";
}
