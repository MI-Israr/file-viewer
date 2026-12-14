import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/support/rateLimit";

export const dynamic = "force-dynamic";

const MAX_TRANSCRIPT_TURNS = 40;

interface TranscriptTurn {
  role: "user" | "assistant";
  content: string;
}

function parseTranscript(raw: unknown): TranscriptTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-MAX_TRANSCRIPT_TURNS)
    .filter(
      (entry): entry is TranscriptTurn =>
        Boolean(entry) &&
        typeof entry === "object" &&
        ((entry as TranscriptTurn).role === "user" ||
          (entry as TranscriptTurn).role === "assistant") &&
        typeof (entry as TranscriptTurn).content === "string",
    )
    // Text only. Images are excluded so a ticket cannot become an
    // attachment store.
    .map((entry) => ({
      role: entry.role,
      content: entry.content.slice(0, 4000),
    }));
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * POST /api/support/tickets — raise a request for a person.
 *
 * Public, because a visitor evaluating the product is exactly the person most
 * likely to want a human. A signed-in user gets their account attached so an
 * admin does not have to go looking for it.
 */
export async function POST(request: NextRequest) {
  // Three an hour per IP. Enough for a genuine back and forth, not enough to
  // be worth using as a mailer.
  const limit = rateLimit(
    `support:ticket:${clientIp(request)}`,
    3_600_000,
    3,
  );
  if (!limit.ok) {
    return tooManyRequests(
      limit,
      "You have raised several requests already. Please wait before sending another.",
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!EMAIL.test(email) || email.length > 320) {
    return NextResponse.json(
      { error: "Please enter a valid email address so a reply can reach you." },
      { status: 400 },
    );
  }
  if (subject.length < 3 || subject.length > 200) {
    return NextResponse.json(
      { error: "Please give the request a short subject." },
      { status: 400 },
    );
  }
  if (message.length < 10 || message.length > 4000) {
    return NextResponse.json(
      { error: "Please describe the problem in a little more detail." },
      { status: 400 },
    );
  }

  // Writing a ticket needs to work for an anonymous visitor, whom RLS gives
  // no insert path, so this goes through the service role after validation.
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Contacting a person is not available on this deployment." },
      { status: 503 },
    );
  }

  const supabase = await getSupabaseServerClient();
  let userId: string | null = null;
  let accountSummary = "no account (anonymous visitor)";
  let name = typeof body.name === "string" ? body.name.slice(0, 255) : null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      userId = user.id;
      name = name ?? (user.user_metadata?.full_name as string | undefined) ?? null;

      const { data: records } = await supabase
        .from("file_records")
        .select("is_saved, storage_path, size_bytes, viewer_id")
        .eq("user_id", user.id)
        .limit(500);

      const rows = records ?? [];
      const uploaded = rows.filter((r) => r.storage_path);
      accountSummary = [
        `signed in as ${user.email}`,
        `${rows.length} files opened`,
        `${rows.filter((r) => r.is_saved).length} saved`,
        `${uploaded.length} uploaded`,
        `${(uploaded.reduce((s, r) => s + (Number(r.size_bytes) || 0), 0) / 1048576).toFixed(1)}MB stored`,
      ].join(", ");
    }
  }

  // An anonymous visitor has nothing to poll by, so this key — kept in their
  // browser — is what lets the reply reach them in the widget.
  const accessKey = userId ? null : randomUUID();

  const { data, error } = await admin
    .from("support_tickets")
    .insert({
      user_id: userId,
      access_key: accessKey,
      email,
      name,
      subject,
      message,
      transcript: parseTranscript(body.transcript),
      page_url:
        typeof body.pageUrl === "string" ? body.pageUrl.slice(0, 500) : null,
      account_summary: accountSummary,
      user_agent: request.headers.get("user-agent")?.slice(0, 400) ?? null,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    /** Present only for anonymous tickets; the widget stores it locally. */
    tracking: accessKey ? { ticketId: data.id, accessKey } : null,
    // No email is sent from this deployment, so the promise is only about
    // what actually happens: the reply appears in the widget.
    message:
      "Thanks. A person will pick this up and reply right here in this chat, so keep an eye on it.",
  });
}

/** GET /api/support/tickets — the signed-in user's tickets and any replies. */
export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return NextResponse.json({ tickets: [] });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ tickets: [] });

  const { data } = await supabase
    .from("support_tickets")
    .select(
      "id, subject, status, replies, unread_for_customer, created_at, updated_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  return NextResponse.json({
    tickets: (data ?? []).map((row) => ({
      id: row.id,
      subject: row.subject,
      status: row.status,
      replies: row.replies ?? [],
      unread: row.unread_for_customer ?? 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
  });
}
