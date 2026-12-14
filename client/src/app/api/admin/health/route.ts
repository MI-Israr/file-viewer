import { NextResponse } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import { SAVED_FILES_BUCKET, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  LLM_BASE_URL,
  LLM_MODEL,
  isSupportChatConfigured,
} from "@/lib/support/config";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/health
 *
 * Checks the things that actually break, by using them rather than by
 * reporting what is configured. A panel that says "Supabase: configured" is
 * worthless during an incident; what matters is whether a query returns.
 *
 * Each check is timed and isolated, so one failure does not hide the others.
 */

type Status = "ok" | "degraded" | "down" | "not-configured";

interface Check {
  name: string;
  status: Status;
  latencyMs: number | null;
  detail: string;
}

/** Anything slower than this is working but not healthy. */
const SLOW_MS = 1500;

async function timed<T>(work: () => Promise<T>): Promise<{
  ms: number;
  value?: T;
  error?: string;
}> {
  const started = Date.now();
  try {
    const value = await work();
    return { ms: Date.now() - started, value };
  } catch (err) {
    return {
      ms: Date.now() - started,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function rate(ms: number): Status {
  return ms > SLOW_MS ? "degraded" : "ok";
}

export async function GET() {
  const context = await getAdminContext();
  if (!context) return forbidden();

  const checks: Check[] = [];

  /* ---------------------------------------------------------- database */
  if (!isSupabaseConfigured()) {
    checks.push({
      name: "Database",
      status: "not-configured",
      latencyMs: null,
      detail: "No Supabase environment set.",
    });
  } else if (!context.admin) {
    checks.push({
      name: "Database",
      status: "degraded",
      latencyMs: null,
      detail: "SUPABASE_SECRET_KEY is not set, so aggregates are unavailable.",
    });
  } else {
    const result = await timed(async () => {
      const { error } = await context.admin!
        .from("profiles")
        .select("id", { count: "exact", head: true });
      if (error) throw new Error(error.message);
      return true;
    });
    checks.push({
      name: "Database",
      status: result.error ? "down" : rate(result.ms),
      latencyMs: result.ms,
      detail: result.error ?? `Query returned in ${result.ms}ms.`,
    });
  }

  /* ----------------------------------------------------------- storage */
  if (context.admin) {
    const result = await timed(async () => {
      const { error } = await context.admin!.storage
        .from(SAVED_FILES_BUCKET)
        .list("", { limit: 1 });
      if (error) throw new Error(error.message);
      return true;
    });
    checks.push({
      name: "File storage",
      status: result.error ? "down" : rate(result.ms),
      latencyMs: result.ms,
      detail: result.error ?? `Bucket "${SAVED_FILES_BUCKET}" reachable.`,
    });
  }

  /* --------------------------------------------------------------- llm */
  if (!isSupportChatConfigured()) {
    checks.push({
      name: "Support assistant",
      status: "not-configured",
      latencyMs: null,
      detail: "LLM_BASE_URL is not set, so the chat widget does not render.",
    });
  } else {
    // The models list is the cheapest call that proves the endpoint and key
    // both work. A chat completion would cost tokens on every page load of
    // this dashboard.
    const result = await timed(async () => {
      const response = await fetch(`${LLM_BASE_URL}/models`, {
        headers: process.env.LLM_API_KEY
          ? { Authorization: `Bearer ${process.env.LLM_API_KEY}` }
          : undefined,
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return true;
    });
    checks.push({
      name: "Support assistant",
      status: result.error ? "down" : rate(result.ms),
      latencyMs: result.ms,
      detail: result.error
        ? `${LLM_BASE_URL} did not answer: ${result.error}`
        : `${LLM_MODEL} via ${LLM_BASE_URL}.`,
    });
  }

  /* ------------------------------------------------------------- config */
  const missing: string[] = [];
  if (!process.env.NEXT_PUBLIC_SITE_URL) missing.push("NEXT_PUBLIC_SITE_URL");
  if (!process.env.SUPABASE_SECRET_KEY) missing.push("SUPABASE_SECRET_KEY");
  if (!process.env.CRON_SECRET) missing.push("CRON_SECRET");
  checks.push({
    name: "Configuration",
    status: missing.length ? "degraded" : "ok",
    latencyMs: null,
    detail: missing.length
      ? `Not set: ${missing.join(", ")}.`
      : "All expected variables are set.",
  });

  const worst: Status = checks.some((c) => c.status === "down")
    ? "down"
    : checks.some((c) => c.status === "degraded")
      ? "degraded"
      : "ok";

  return NextResponse.json({
    overall: worst,
    checkedAt: new Date().toISOString(),
    // Surfaced so an incident can be tied to a deployment.
    version: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GIT_COMMIT ?? null,
    nodeVersion: process.version,
    checks,
  });
}
