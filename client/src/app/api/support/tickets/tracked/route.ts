import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/support/rateLimit";

export const dynamic = "force-dynamic";

const MAX_TRACKED = 3;

interface TrackedRef {
  ticketId: string;
  accessKey: string;
}

function parseRefs(raw: unknown): TrackedRef[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, MAX_TRACKED)
    .filter(
      (entry): entry is TrackedRef =>
        Boolean(entry) &&
        typeof entry === "object" &&
        typeof (entry as TrackedRef).ticketId === "string" &&
        typeof (entry as TrackedRef).accessKey === "string" &&
        (entry as TrackedRef).accessKey.length <= 64,
    )
    .map((entry) => ({
      ticketId: entry.ticketId,
      accessKey: entry.accessKey,
    }));
}

/** Constant-time comparison, so a timing difference cannot leak the key. */
function keysMatch(a: string | null, b: string): boolean {
  if (!a) return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * POST /api/support/tickets/tracked
 *
 * Replies on tickets a visitor is tracking locally. Public, because the
 * ticket may have been raised without an account: the access key is the whole
 * authorisation, so a wrong or missing key returns nothing rather than an
 * error that would confirm the ticket exists.
 */
export async function POST(request: NextRequest) {
  const limit = rateLimit(`support:tracked:${clientIp(request)}`, 60_000, 60);
  if (!limit.ok) return tooManyRequests(limit, "Too many requests.");

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ tickets: [] });
  }

  const refs = parseRefs(body.tickets);
  if (refs.length === 0) return NextResponse.json({ tickets: [] });

  const admin = getSupabaseAdminClient();
  if (!admin) return NextResponse.json({ tickets: [] });

  const { data } = await admin
    .from("support_tickets")
    .select("id, subject, status, replies, unread_for_customer, access_key")
    .in(
      "id",
      refs.map((r) => r.ticketId),
    );

  // Keys are matched in application code rather than in the query, so the
  // database cannot be probed for which ids exist.
  const tickets = (data ?? [])
    .filter((row) => {
      const asked = refs.find((r) => r.ticketId === row.id);
      return Boolean(asked) && keysMatch(row.access_key, asked!.accessKey);
    })
    // The key never travels back out; the caller already has it.
    .map((row) => ({
      id: row.id,
      subject: row.subject,
      status: row.status,
      replies: row.replies ?? [],
      unread: row.unread_for_customer ?? 0,
    }));

  return NextResponse.json({ tickets });
}

/**
 * PATCH /api/support/tickets/tracked
 *
 * Clear the unread flag, or add the customer's reply. Works for an anonymous
 * visitor holding a valid access key, and for a signed-in owner.
 */
export async function PATCH(request: NextRequest) {
  const limit = rateLimit(`support:trackedw:${clientIp(request)}`, 60_000, 30);
  if (!limit.ok) return tooManyRequests(limit, "Too many requests.");

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const ticketId = typeof body.ticketId === "string" ? body.ticketId : "";
  const accessKey = typeof body.accessKey === "string" ? body.accessKey : "";
  const reply = typeof body.reply === "string" ? body.reply.trim() : "";
  const markRead = body.markRead === true;

  if (!ticketId) {
    return NextResponse.json({ error: "ticketId is required" }, { status: 400 });
  }
  if (reply && reply.length > 4000) {
    return NextResponse.json({ error: "That reply is too long." }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const { data: ticket } = await admin
    .from("support_tickets")
    .select("id, user_id, access_key, replies, status")
    .eq("id", ticketId)
    .maybeSingle();

  if (!ticket) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Authorised either by holding the access key, or by owning the ticket.
  let authorised = accessKey ? keysMatch(ticket.access_key, accessKey) : false;
  if (!authorised && ticket.user_id) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      authorised = Boolean(user && user.id === ticket.user_id);
    }
  }
  if (!authorised) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  if (markRead) updates.unread_for_customer = 0;

  if (reply) {
    updates.replies = [
      ...((ticket.replies as unknown[]) ?? []),
      { from: "customer", content: reply, at: new Date().toISOString() },
    ];
    // A customer replying to a resolved ticket reopens it.
    if (ticket.status === "resolved") updates.status = "open";
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const { error } = await admin
    .from("support_tickets")
    .update(updates)
    .eq("id", ticket.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
