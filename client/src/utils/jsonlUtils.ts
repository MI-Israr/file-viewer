/**
 * JSONL viewer shared logic
 * -------------------------
 * Pure, framework-agnostic helpers for:
 *  - flattening nested objects into dot-notation rows
 *  - detecting a combined column schema across mixed records
 *  - filtering records by column type
 *  - exporting records to JSONL / CSV
 *  - escaping HTML so displayed values are treated as untrusted text
 *
 * These helpers are kept out of the React components so they can be reused
 * and tested independently.
 */

import type {
  JsonlValidRecord,
  JsonlInvalidLine,
} from "@/workers/jsonl.worker";

export const FLATTEN_DEPTH_LIMIT = 5; // safe default; prevents runaway recursion
export const MAX_CELL_LENGTH = 200; // truncate long cell values in the table

/* ------------------------------------------------------------------ */
/*  HTML escaping                                                      */
/* ------------------------------------------------------------------ */

/** Escape a string for safe insertion as text content (not HTML). */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Convert any JSON value to a display string, truncating very long values. */
export function valueToDisplay(val: unknown, truncate = true): string {
  if (val === null) return "null";
  if (val === undefined) return "";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number")
    return Number.isFinite(val) ? String(val) : String(val);
  if (typeof val === "string")
    return truncate && val.length > MAX_CELL_LENGTH
      ? val.slice(0, MAX_CELL_LENGTH) + "…"
      : val;
  try {
    const s = JSON.stringify(val);
    return truncate && s.length > MAX_CELL_LENGTH
      ? s.slice(0, MAX_CELL_LENGTH) + "…"
      : s;
  } catch {
    return String(val);
  }
}

/** Full (untruncated) string representation for copy-to-clipboard. */
export function valueToFullString(val: unknown): string {
  if (val === null) return "null";
  if (val === undefined) return "";
  if (typeof val === "string") return val;
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  try {
    return JSON.stringify(val, null, 2);
  } catch {
    return String(val);
  }
}

/* ------------------------------------------------------------------ */
/*  Flattening                                                         */
/* ------------------------------------------------------------------ */

/**
 * Flatten a nested object into dot-notation key/value pairs.
 *  - Objects are recursed up to `maxDepth` levels.
 *  - Arrays are stringified as JSON (not exploded into columns) to avoid
 *    creating thousands of unusable columns from large arrays.
 *  - Primitive values (string/number/boolean/null) are kept as-is.
 *  - Cycles are guarded by the depth limit.
 */
export function flattenObject(
  obj: unknown,
  prefix = "",
  depth = 0,
  maxDepth = FLATTEN_DEPTH_LIMIT,
  out: Record<string, unknown> = {},
): Record<string, unknown> {
  if (depth > maxDepth) {
    // Too deep — stringify the remainder rather than recursing further
    out[prefix] = obj;
    return out;
  }

  if (obj === null || obj === undefined) {
    if (prefix) out[prefix] = null;
    return out;
  }

  if (Array.isArray(obj)) {
    // Arrays are kept as a single JSON value to avoid column explosion
    out[prefix] = obj;
    return out;
  }

  if (typeof obj === "object") {
    const entries = Object.entries(obj as Record<string, unknown>);
    if (entries.length === 0) {
      // Empty object — represent as {}
      if (prefix) out[prefix] = {};
      return out;
    }
    for (const [key, value] of entries) {
      const childKey = prefix ? `${prefix}.${key}` : key;
      flattenObject(value, childKey, depth + 1, maxDepth, out);
    }
    return out;
  }

  // Primitive
  if (prefix) out[prefix] = obj;
  return out;
}

/* ------------------------------------------------------------------ */
/*  Column detection                                                   */
/* ------------------------------------------------------------------ */

export interface ColumnInfo {
  key: string; // dot-notation key
  count: number; // how many records contain this field
  type:
    | "string"
    | "number"
    | "boolean"
    | "null"
    | "object"
    | "array"
    | "mixed"
    | "missing";
}

/**
 * Build a combined schema from valid object records.
 *  - Detects keys appearing across multiple records (not just the first).
 *  - Common fields (high count) are ordered before rare fields.
 *  - Type is inferred from the most common type across records.
 */
export function detectColumns(
  records: JsonlValidRecord[],
  flatten: boolean,
): ColumnInfo[] {
  const counts = new Map<string, number>();
  const types = new Map<string, Map<string, number>>();

  for (const rec of records) {
    let fields: Record<string, unknown>;
    if (
      flatten &&
      rec.value !== null &&
      typeof rec.value === "object" &&
      !Array.isArray(rec.value)
    ) {
      fields = flattenObject(rec.value);
    } else if (
      !flatten &&
      rec.value !== null &&
      typeof rec.value === "object" &&
      !Array.isArray(rec.value)
    ) {
      // When flattening is off, we still need top-level keys for the table
      fields = rec.value as Record<string, unknown>;
    } else {
      // Primitive / array record — handled separately by caller
      continue;
    }

    for (const [key, value] of Object.entries(fields)) {
      counts.set(key, (counts.get(key) || 0) + 1);
      const t = inferType(value);
      if (!types.has(key)) types.set(key, new Map());
      const tm = types.get(key)!;
      tm.set(t, (tm.get(t) || 0) + 1);
    }
  }

  // Sort: most common first, then alphabetically for stable order
  const sorted = [...counts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  return sorted.map(([key, count]) => {
    const tm = types.get(key)!;
    const dominant = [...tm.entries()].sort((a, b) => b[1] - a[1])[0];
    const hasMultiple = tm.size > 1;
    return {
      key,
      count,
      type: (hasMultiple ? "mixed" : dominant[0]) as ColumnInfo["type"],
    };
  });
}

export function inferType(val: unknown): ColumnInfo["type"] {
  if (val === null || val === undefined) return "null";
  if (Array.isArray(val)) return "array";
  if (typeof val === "string") return "string";
  if (typeof val === "number") return "number";
  if (typeof val === "boolean") return "boolean";
  return "object";
}

/**
 * Decide whether the table view should default to object columns or to the
 * primitive (Line / Type / Value) layout.
 */
export function isObjectDominant(records: JsonlValidRecord[]): boolean {
  if (records.length === 0) return false;
  const objectCount = records.filter(
    (r) =>
      r.value !== null &&
      typeof r.value === "object" &&
      !Array.isArray(r.value),
  ).length;
  return objectCount > records.length / 2;
}

/* ------------------------------------------------------------------ */
/*  Row materialization                                                */
/* ------------------------------------------------------------------ */

export interface MaterializedRow {
  line: number;
  recordNumber: number;
  cells: Record<string, unknown>; // column key -> value
  raw: string;
  record: JsonlValidRecord;
}

/**
 * Turn valid records into rows keyed by column. Missing fields are left as
 * undefined (rendered as empty, never as the text "undefined").
 */
export function materializeRows(
  records: JsonlValidRecord[],
  columns: ColumnInfo[],
  flatten: boolean,
): MaterializedRow[] {
  return records.map((rec) => {
    let cells: Record<string, unknown> = {};
    if (
      rec.value !== null &&
      typeof rec.value === "object" &&
      !Array.isArray(rec.value)
    ) {
      cells = flatten
        ? flattenObject(rec.value)
        : (rec.value as Record<string, unknown>);
    }
    return {
      line: rec.line,
      recordNumber: rec.recordNumber,
      cells,
      raw: rec.raw,
      record: rec,
    };
  });
}

/* ------------------------------------------------------------------ */
/*  Filtering                                                          */
/* ------------------------------------------------------------------ */

export type FilterOp =
  | "contains"
  | "not_contains"
  | "equals"
  | "starts_with"
  | "ends_with"
  | "is_empty"
  | "is_not_empty"
  | "eq" // number equals
  | "gt" // number greater than
  | "lt" // number less than
  | "between" // number between (uses value + value2)
  | "is_true"
  | "is_false"
  | "is_null"
  | "is_not_null"
  | "field_missing"
  | "field_exists";

export interface ColumnFilter {
  column: string;
  op: FilterOp;
  value?: string;
  value2?: string;
}

export function applyFilters(
  rows: MaterializedRow[],
  filters: ColumnFilter[],
): MaterializedRow[] {
  if (filters.length === 0) return rows;
  return rows.filter((row) => filters.every((f) => matchFilter(row, f)));
}

function matchFilter(row: MaterializedRow, f: ColumnFilter): boolean {
  const present = f.column in row.cells;
  const val = row.cells[f.column];

  switch (f.op) {
    case "contains": {
      if (!present || val === null || val === undefined) return false;
      return String(val)
        .toLowerCase()
        .includes(String(f.value ?? "").toLowerCase());
    }
    case "not_contains": {
      if (!present || val === null || val === undefined) return true;
      return !String(val)
        .toLowerCase()
        .includes(String(f.value ?? "").toLowerCase());
    }
    case "equals": {
      if (!present || val === null || val === undefined) return false;
      return String(val).toLowerCase() === String(f.value ?? "").toLowerCase();
    }
    case "starts_with": {
      if (!present || val === null || val === undefined) return false;
      return String(val)
        .toLowerCase()
        .startsWith(String(f.value ?? "").toLowerCase());
    }
    case "ends_with": {
      if (!present || val === null || val === undefined) return false;
      return String(val)
        .toLowerCase()
        .endsWith(String(f.value ?? "").toLowerCase());
    }
    case "is_empty": {
      if (!present) return true;
      return val === null || val === undefined || String(val).trim() === "";
    }
    case "is_not_empty": {
      if (!present) return false;
      return val !== null && val !== undefined && String(val).trim() !== "";
    }
    case "eq": {
      if (!present || typeof val !== "number") return false;
      const n = Number(f.value);
      return Number.isFinite(n) && val === n;
    }
    case "gt": {
      if (!present || typeof val !== "number") return false;
      const n = Number(f.value);
      return Number.isFinite(n) && val > n;
    }
    case "lt": {
      if (!present || typeof val !== "number") return false;
      const n = Number(f.value);
      return Number.isFinite(n) && val < n;
    }
    case "between": {
      if (!present || typeof val !== "number") return false;
      const lo = Number(f.value);
      const hi = Number(f.value2);
      return (
        Number.isFinite(lo) && Number.isFinite(hi) && val >= lo && val <= hi
      );
    }
    case "is_true":
      return present && val === true;
    case "is_false":
      return present && val === false;
    case "is_null":
      return present && (val === null || val === undefined);
    case "is_not_null":
      return present && val !== null && val !== undefined;
    case "field_missing":
      return !present;
    case "field_exists":
      return present;
    default:
      return true;
  }
}

/* ------------------------------------------------------------------ */
/*  Search                                                             */
/* ------------------------------------------------------------------ */

/**
 * Case-insensitive search across all visible cell values and column names.
 * Returns true if the row matches the query.
 */
export function rowMatchesSearch(row: MaterializedRow, query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  // Search column names
  for (const key of Object.keys(row.cells)) {
    if (key.toLowerCase().includes(q)) return true;
  }
  // Search values
  for (const val of Object.values(row.cells)) {
    if (val === null || val === undefined) continue;
    if (String(val).toLowerCase().includes(q)) return true;
  }
  // Search the raw line as well
  if (row.raw.toLowerCase().includes(q)) return true;
  return false;
}

/* ------------------------------------------------------------------ */
/*  Sorting                                                            */
/* ------------------------------------------------------------------ */

export type SortDir = "asc" | "desc";

export function sortRows(
  rows: MaterializedRow[],
  sortColumn: string | null,
  sortDir: SortDir,
): MaterializedRow[] {
  if (!sortColumn) return rows;
  const sign = sortDir === "asc" ? 1 : -1;
  const cmp = (a: unknown, b: unknown): number => {
    if (a === null || a === undefined) {
      if (b === null || b === undefined) return 0;
      return 1 * sign; // nulls last when asc
    }
    if (b === null || b === undefined) return -1 * sign;
    if (typeof a === "number" && typeof b === "number") return (a - b) * sign;
    return String(a).localeCompare(String(b)) * sign;
  };
  return [...rows].sort((r1, r2) =>
    cmp(r1.cells[sortColumn], r2.cells[sortColumn]),
  );
}

/* ------------------------------------------------------------------ */
/*  Export                                                             */
/* ------------------------------------------------------------------ */

/**
 * Export records as JSONL (one serialized JSON value per line).
 * Only valid records are exported.
 */
export function exportToJsonl(records: JsonlValidRecord[]): string {
  return records.map((r) => JSON.stringify(r.value)).join("\n") + "\n";
}

/**
 * CSV-escape a single cell value. Protects against spreadsheet formula
 * injection by prefixing dangerous leading characters with a single quote.
 */
function csvEscape(val: unknown): string {
  if (val === null || val === undefined) return "";
  let s: string;
  if (typeof val === "string") s = val;
  else if (typeof val === "boolean" || typeof val === "number") s = String(val);
  else {
    try {
      s = JSON.stringify(val);
    } catch {
      s = String(val);
    }
  }
  // Formula injection protection
  if (/^[=+\-@]/.test(s)) {
    s = "'" + s;
  }
  // Quote when needed
  if (/[",\n\r]/.test(s)) {
    s = '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

/**
 * Export records as CSV using the provided columns.
 */
export function exportToCsv(
  records: JsonlValidRecord[],
  columns: string[],
  flatten: boolean,
): string {
  const header = columns.map((c) => csvEscape(c)).join(",");
  const lines = records.map((rec) => {
    let cells: Record<string, unknown> = {};
    if (
      rec.value !== null &&
      typeof rec.value === "object" &&
      !Array.isArray(rec.value)
    ) {
      cells = flatten
        ? flattenObject(rec.value)
        : (rec.value as Record<string, unknown>);
    }
    return columns.map((col) => csvEscape(cells[col])).join(",");
  });
  return [header, ...lines].join("\n");
}

/**
 * Export an invalid-line report as CSV.
 */
export function exportErrorsCsv(invalid: JsonlInvalidLine[]): string {
  const header = ["line", "error", "position", "raw"].map(csvEscape).join(",");
  const lines = invalid.map((e) =>
    [
      String(e.line),
      e.error,
      e.position !== undefined ? String(e.position) : "",
      e.raw,
    ]
      .map(csvEscape)
      .join(","),
  );
  return [header, ...lines].join("\n");
}

/** Export an invalid-line report as plain text. */
export function exportErrorsText(invalid: JsonlInvalidLine[]): string {
  return invalid
    .map(
      (e) =>
        `Line ${e.line} — ${e.error}${e.position !== undefined ? ` (position ${e.position})` : ""}\n  ${e.raw}`,
    )
    .join("\n");
}

/* ------------------------------------------------------------------ */
/*  Misc                                                               */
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

/** Copy text to the clipboard without printing it to the console. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    // Fallback for non-secure contexts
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
