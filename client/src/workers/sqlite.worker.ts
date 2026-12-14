import initSqlJs from "sql.js";

let SQL: Awaited<ReturnType<typeof initSqlJs>> | null = null;
let db: any = null;

addEventListener("message", async (e) => {
  const { type } = e.data;

  if (type === "load") {
    try {
      postMessage({ phase: "reading" });
      const { fileBuffer } = e.data;

      postMessage({ phase: "mounting" });
      if (!SQL) {
        SQL = await initSqlJs({ locateFile: () => "/wasm/sql-wasm.wasm" });
      }
      db = new SQL.Database(new Uint8Array(fileBuffer));

      const tables = extractSchema(db);
      postMessage({ status: "ok", tables });
    } catch (err) {
      postMessage({ status: "error", reason: humanizeError(err) });
    }
  }

  if (type === "query") {
    try {
      const { sql, queryId } = e.data;
      if (!db) {
        throw new Error("No active database mounted.");
      }

      const results = runQuery(db, sql);

      // Determine if this is a write query (modifying query)
      const trimmed = sql.trim().toUpperCase();
      const isWrite = !trimmed.startsWith("SELECT") &&
                      !trimmed.startsWith("PRAGMA") &&
                      !trimmed.startsWith("EXPLAIN");

      if (isWrite) {
        const tables = extractSchema(db);
        postMessage({ status: "ok", queryId, results, isWrite, tables });
      } else {
        postMessage({ status: "ok", queryId, results, isWrite });
      }
    } catch (err) {
      postMessage({ status: "error", queryId: e.data.queryId, reason: humanizeError(err) });
    }
  }

  if (type === "export") {
    try {
      if (!db) {
        throw new Error("No active database to export.");
      }
      const binaryDb = db.export();
      (postMessage as any)({ status: "exported", buffer: binaryDb.buffer }, [binaryDb.buffer]);
    } catch (err) {
      postMessage({ status: "error", reason: humanizeError(err) });
    }
  }

  if (type === "close") {
    try {
      db?.close();
      db = null;
      postMessage({ status: "closed" });
    } catch (err) {
      // Ignore close errors
    }
  }
});

function extractSchema(db: any) {
  const res = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
  const tableNames: string[] = res[0]?.values.map((row: any[]) => row[0]) ?? [];

  return tableNames.map((name) => {
    const countRes = db.exec(`SELECT COUNT(*) FROM "${name}"`);
    const rowCount = countRes[0]?.values?.[0]?.[0] ?? 0;
    return { name, rowCount };
  });
}

function runQuery(db: any, sql: string) {
  const res = db.exec(sql);
  if (res.length === 0) return { columns: [], rows: [] };
  const lastRes = res[res.length - 1];
  return { columns: lastRes.columns, rows: lastRes.values };
}

function humanizeError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("file is not a database")) {
    return "This file isn't a valid SQLite database, or it may be corrupted.";
  }
  if (msg.includes("syntax error")) {
    return "There's a syntax error in your SQL query. Check it and try again.";
  }
  if (msg.includes("readonly")) {
    return "Attempted to run a write query on a read-only database.";
  }
  return msg || "Something went wrong reading this database. It may be corrupted or use an unsupported SQLite feature.";
}
