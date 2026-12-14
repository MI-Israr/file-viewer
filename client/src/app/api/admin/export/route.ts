import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import { recordAudit } from "@/lib/admin/audit";
import { toCsv } from "@/lib/admin/csv";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/export?dataset=viewers&days=30
 *
 * CSV, because that is how these numbers actually get used: pasted into a
 * spreadsheet and sent to somebody. Streaming a file is not worth it at
 * these row counts, so this builds the whole thing in memory with a hard
 * row cap.
 */

const MAX_ROWS = 10_000;

type Dataset =
  | "viewers"
  | "errors"
  | "searches"
  | "formats"
  | "blog"
  | "browsers"
  | "users"
  | "tickets"
  | "feedback"
  | "audit";

const DATASETS = new Set<Dataset>([
  "viewers",
  "errors",
  "searches",
  "formats",
  "blog",
  "browsers",
  "users",
  "tickets",
  "feedback",
  "audit",
]);

export async function GET(request: NextRequest) {
  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const { searchParams } = request.nextUrl;
  const dataset = searchParams.get("dataset") as Dataset | null;
  if (!dataset || !DATASETS.has(dataset)) {
    return NextResponse.json(
      { error: `dataset must be one of: ${[...DATASETS].join(", ")}` },
      { status: 400 },
    );
  }

  const days = Math.min(
    Math.max(Number(searchParams.get("days")) || 30, 1),
    365,
  );

  let rows: Array<Record<string, unknown>> = [];

  try {
    switch (dataset) {
      case "viewers": {
        const { data } = await context.admin.rpc("admin_viewer_stats", {
          p_days: days,
          p_limit: 200,
        });
        rows = data ?? [];
        break;
      }
      case "errors": {
        const { data } = await context.admin.rpc("admin_error_log", {
          p_days: days,
          p_limit: 500,
        });
        rows = data ?? [];
        break;
      }
      case "searches": {
        const { data } = await context.admin.rpc("admin_search_stats", {
          p_days: days,
        });
        rows = data ?? [];
        break;
      }
      case "formats": {
        const { data } = await context.admin.rpc("admin_requested_formats", {
          p_days: days,
          p_limit: 500,
        });
        rows = data ?? [];
        break;
      }
      case "blog": {
        const { data } = await context.admin.rpc("admin_blog_stats", {
          p_days: days,
        });
        rows = data ?? [];
        break;
      }
      case "browsers": {
        const { data } = await context.admin.rpc("admin_browser_stats", {
          p_days: days,
        });
        rows = data ?? [];
        break;
      }
      case "users": {
        // Paged, because listUsers caps at 1000 per call.
        const collected: Array<Record<string, unknown>> = [];
        for (let page = 1; page <= 10; page += 1) {
          const { data } = await context.admin.auth.admin.listUsers({
            page,
            perPage: 200,
          });
          if (!data?.users?.length) break;
          for (const user of data.users) {
            collected.push({
              id: user.id,
              email: user.email,
              provider: user.app_metadata?.provider ?? "email",
              confirmed: Boolean(user.email_confirmed_at),
              created_at: user.created_at,
              last_sign_in_at: user.last_sign_in_at ?? "",
            });
          }
          if (data.users.length < 200) break;
        }
        rows = collected;
        break;
      }
      case "tickets": {
        const { data } = await context.admin
          .from("support_tickets")
          .select(
            "id, email, subject, status, unread_for_customer, created_at, updated_at",
          )
          .order("created_at", { ascending: false })
          .limit(MAX_ROWS);
        rows = data ?? [];
        break;
      }
      case "feedback": {
        const { data } = await context.admin
          .from("feedback")
          .select("id, kind, status, extension, email, message, created_at")
          .order("created_at", { ascending: false })
          .limit(MAX_ROWS);
        rows = data ?? [];
        break;
      }
      case "audit": {
        const { data } = await context.admin
          .from("admin_audit_log")
          .select("id, admin_email, action, target_type, target_id, created_at")
          .order("created_at", { ascending: false })
          .limit(MAX_ROWS);
        rows = data ?? [];
        break;
      }
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "That dataset could not be exported.",
      },
      { status: 500 },
    );
  }

  await recordAudit(context, "export", {
    targetType: "dataset",
    targetId: dataset,
    detail: { rows: rows.length, days },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(rows.slice(0, MAX_ROWS)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fileviewerhub-${dataset}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
