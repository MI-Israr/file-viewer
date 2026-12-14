import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  MAX_CHARS_PER_MESSAGE,
  MAX_CONVERSATIONS,
  MAX_IMAGES_PER_MESSAGE,
  MAX_STORED_TURNS,
} from "@/lib/support/config";

export const dynamic = "force-dynamic";

/**
 * Stored conversations, for signed-in users only.
 *
 * Anonymous visitors keep their thread in their own browser (IndexedDB) and
 * nothing reaches this route: persisting chats for people we cannot identify
 * would mean storing them against an IP address, which is a worse idea than
 * losing them on refresh.
 */

interface StoredTurn {
  role: "user" | "assistant";
  content: string;
  /** Attachment count. The images themselves are never stored. */
  images?: number;
  note?: boolean;
}

function parseStoredTurns(raw: unknown): StoredTurn[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_STORED_TURNS) return null;

  const turns: StoredTurn[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") return null;
    const { role, content, images, note } = entry as Record<string, unknown>;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string" || content.length > MAX_CHARS_PER_MESSAGE) {
      return null;
    }
    const turn: StoredTurn = { role, content };
    if (typeof images === "number") {
      turn.images = Math.max(0, Math.min(MAX_IMAGES_PER_MESSAGE, Math.trunc(images)));
    }
    if (note === true) turn.note = true;
    turns.push(turn);
  }
  return turns;
}

async function requireUser() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return { supabase: null, user: null } as const;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user } as const;
}

/** GET — the active (newest) conversation. */
export async function GET() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) {
    return NextResponse.json({ conversationId: null, messages: [] });
  }

  const { data } = await supabase
    .from("support_chats")
    .select("id, messages, updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return NextResponse.json({ conversationId: null, messages: [], updatedAt: null });
  }

  return NextResponse.json({
    conversationId: data.id,
    messages: data.messages ?? [],
    updatedAt: data.updated_at,
  });
}

/**
 * PUT — replace the active conversation with what the widget shows.
 *
 * A whole-thread write rather than per-turn appends: the client is the
 * authority on what the transcript looks like, and reconciling appends
 * against a widget that can also be reset is more moving parts than this is
 * worth.
 */
export async function PUT(request: NextRequest) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const messages = parseStoredTurns(body.messages);
  if (!messages) {
    return NextResponse.json({ error: "Invalid transcript" }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from("support_chats")
    .select("id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("support_chats")
      .update({ messages })
      .eq("id", existing.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ conversationId: existing.id });
  }

  const { data, error } = await supabase
    .from("support_chats")
    .insert({ user_id: user.id, messages })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ conversationId: data.id });
}

/**
 * POST — start a new conversation.
 *
 * Inserts an empty row rather than clearing the old one, so the previous
 * thread stays recoverable. Trims the oldest beyond MAX_CONVERSATIONS so this
 * cannot grow without bound.
 */
export async function POST() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { error } = await supabase
    .from("support_chats")
    .insert({ user_id: user.id, messages: [] });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: keep } = await supabase
    .from("support_chats")
    .select("id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(MAX_CONVERSATIONS);

  if (keep && keep.length === MAX_CONVERSATIONS) {
    const cutoff = keep[keep.length - 1]?.created_at;
    if (cutoff) {
      await supabase
        .from("support_chats")
        .delete()
        .eq("user_id", user.id)
        .lt("created_at", cutoff);
    }
  }

  return NextResponse.json({ ok: true });
}

/**
 * DELETE — remove every stored conversation for this user.
 *
 * A true delete, not the archive that POST performs. Once transcripts are
 * kept at all, someone has to be able to remove them, and "start a new chat"
 * quietly leaving the old one in the database is not that.
 */
export async function DELETE() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { error } = await supabase
    .from("support_chats")
    .delete()
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
