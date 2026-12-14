import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getViewerByRoutingExtension } from "@/config/viewerRegistry";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/support/rateLimit";

export const dynamic = "force-dynamic";

const KINDS = new Set(["bug", "feature", "viewer_request", "praise", "other"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * POST /api/feedback
 *
 * Public, because the most useful feedback comes from people who have not
 * signed up. Kept separate from support tickets on purpose: a ticket is a
 * conversation somebody is waiting on, feedback is a backlog item. Mixing
 * them buries the people who actually need help behind feature requests that
 * never reach "resolved".
 */
export async function POST(request: NextRequest) {
  // Five an hour per IP. Enough for genuine use, not enough to spam a queue.
  const limit = rateLimit(`feedback:${clientIp(request)}`, 3_600_000, 5);
  if (!limit.ok) {
    return tooManyRequests(
      limit,
      "You have sent several messages already. Please wait a while before sending another.",
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 5 || message.length > 4000) {
    return NextResponse.json(
      { error: "Please say a little more about what you need." },
      { status: 400 },
    );
  }

  const kind =
    typeof body.kind === "string" && KINDS.has(body.kind) ? body.kind : "other";

  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (email && (!EMAIL.test(email) || email.length > 320)) {
    return NextResponse.json(
      { error: "That email address does not look right." },
      { status: 400 },
    );
  }

  // Only meaningful for a viewer request, and only when we do not already
  // support it — otherwise the "most requested formats" list is polluted
  // with formats that already work.
  let extension: string | null = null;
  if (kind === "viewer_request" && typeof body.extension === "string") {
    const cleaned = body.extension
      .replace(/^\./, "")
      .replace(/[^a-z0-9]/gi, "")
      .toLowerCase()
      .slice(0, 12);
    if (cleaned && !getViewerByRoutingExtension(cleaned)) extension = cleaned;
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Feedback is not available on this deployment." },
      { status: 503 },
    );
  }

  let userId: string | null = null;
  const supabase = await getSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  const { error } = await admin.from("feedback").insert({
    kind,
    message,
    email: email || null,
    user_id: userId,
    page_url: typeof body.pageUrl === "string" ? body.pageUrl.slice(0, 500) : null,
    user_agent: request.headers.get("user-agent")?.slice(0, 400) ?? null,
    extension,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    // No promise of a reply: none is sent, and saying otherwise would be a
    // broken promise the sender cannot detect.
    message: email
      ? "Thanks. We read everything, and will get in touch if we need more detail."
      : "Thanks. We read everything that comes in.",
  });
}
