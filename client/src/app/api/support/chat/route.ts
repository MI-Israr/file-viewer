import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  LLM_MODEL,
  MAX_CHARS_PER_MESSAGE,
  MAX_IMAGES_PER_MESSAGE,
  MAX_IMAGE_CHARS,
  MAX_TURNS,
  VISION_LLM_MODEL,
  isSupportChatConfigured,
} from "@/lib/support/config";
import {
  LlmError,
  streamChatCompletion,
  type ChatMessage,
} from "@/lib/support/llm";
import { buildSupportSystemPrompt } from "@/lib/support/prompt";
import {
  parseSupportReply,
  stripMarkersForStreaming,
} from "@/lib/support/parseReply";
import {
  SUGGESTED_QUESTIONS,
  relativeTime,
  type SupportAccountFacts,
} from "@/lib/support/knowledge";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/support/rateLimit";

export const dynamic = "force-dynamic";

const IMAGE_DATA_URI = /^data:image\/(png|jpe?g|webp|gif);base64,/;

interface IncomingTurn {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

/** Validate the client's thread without trusting any of it. */
function parseTurns(raw: unknown): IncomingTurn[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_TURNS) {
    return null;
  }

  const turns: IncomingTurn[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") return null;
    const { role, content, images } = entry as Record<string, unknown>;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string" || content.length > MAX_CHARS_PER_MESSAGE) {
      return null;
    }

    let checked: string[] | undefined;
    if (images !== undefined) {
      if (!Array.isArray(images) || images.length > MAX_IMAGES_PER_MESSAGE) {
        return null;
      }
      for (const image of images) {
        if (
          typeof image !== "string" ||
          image.length > MAX_IMAGE_CHARS ||
          !IMAGE_DATA_URI.test(image)
        ) {
          return null;
        }
      }
      checked = images as string[];
    }

    turns.push({ role, content, images: checked });
  }
  return turns;
}

/**
 * The signed-in visitor's real numbers, for the system prompt.
 *
 * Without these the assistant can describe how saving works but cannot answer
 * "how much storage am I using", which is the question where a guess is most
 * annoying. Returns null for anonymous visitors, who have no account to
 * describe, and null on failure — the chat still answers, just without
 * specifics.
 */
async function loadAccountFacts(
  userId: string,
  email: string,
): Promise<SupportAccountFacts | null> {
  try {
    const supabase = await getSupabaseServerClient();
    if (!supabase) return null;

    const [{ data: profile }, { data: records }] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, keep_history")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("file_records")
        .select(
          "is_saved, storage_path, size_bytes, share_visibility, embed_enabled, viewer_id, viewed_at",
        )
        .eq("user_id", userId)
        .order("viewed_at", { ascending: false })
        .limit(500),
    ]);

    const rows = records ?? [];
    const uploaded = rows.filter((r) => r.storage_path);

    return {
      email,
      displayName: profile?.display_name ?? null,
      filesOpened: rows.length,
      savedFiles: rows.filter((r) => r.is_saved).length,
      uploadedFiles: uploaded.length,
      sharedFiles: rows.filter(
        (r) => r.share_visibility !== "private" || r.embed_enabled,
      ).length,
      storageUsedBytes: uploaded.reduce(
        (sum, r) => sum + (Number(r.size_bytes) || 0),
        0,
      ),
      historyEnabled: profile?.keep_history ?? true,
      lastViewer: rows[0]?.viewer_id ?? null,
      lastViewerWhen: rows[0]?.viewed_at ? relativeTime(rows[0].viewed_at) : null,
    };
  } catch {
    return null;
  }
}

/**
 * POST /api/support/chat
 *
 * Streams one assistant turn as newline-delimited JSON events:
 *   {"type":"delta","text":"..."}      zero or more
 *   {"type":"done","needHuman":bool,"offTopic":bool,"suggestions":[],"reply":"..."}
 *   {"type":"error","message":"..."}
 *
 * NDJSON rather than SSE because the client only needs one-way delivery and
 * `fetch` + a stream reader is less machinery than EventSource, which cannot
 * POST a body at all.
 */
export async function POST(request: NextRequest) {
  if (!isSupportChatConfigured()) {
    return NextResponse.json(
      { error: "The assistant is not configured on this server." },
      { status: 503 },
    );
  }

  // 20 messages a minute per IP. Generous for a person, useless for a script.
  const limit = rateLimit(`support:chat:${clientIp(request)}`, 60_000, 20);
  if (!limit.ok) {
    return tooManyRequests(
      limit,
      "You are sending messages very quickly. Give it a moment.",
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const turns = parseTurns(body.messages);
  if (!turns) {
    return NextResponse.json(
      { error: "That conversation could not be read." },
      { status: 400 },
    );
  }

  const pageContext =
    typeof body.pageContext === "string"
      ? body.pageContext.slice(0, 4000)
      : null;

  // A session cookie is read even though this route is public, so a
  // signed-in visitor gets specific answers without the whole endpoint
  // requiring auth.
  let account: SupportAccountFacts | null = null;
  const supabase = await getSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) account = await loadAccountFacts(user.id, user.email ?? "");
  }

  const hasImages = turns.some((turn) => turn.images?.length);
  // The vision model only earns its cost when there is something to look at;
  // text-only turns go to the cheaper, faster text model.
  const model = hasImages ? VISION_LLM_MODEL : LLM_MODEL;

  const messages: ChatMessage[] = [
    { role: "system", content: buildSupportSystemPrompt({ account, pageContext }) },
    ...turns.map((turn): ChatMessage => {
      if (!turn.images?.length) {
        return { role: turn.role, content: turn.content };
      }
      // Multimodal turns use the content-parts array. Text first: models
      // follow the instruction more reliably when it precedes the image.
      return {
        role: turn.role,
        content: [
          { type: "text", text: turn.content || "What is wrong here?" },
          ...turn.images.map((url) => ({
            type: "image_url" as const,
            image_url: { url },
          })),
        ],
      };
    }),
  ];

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: unknown) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      let raw = "";
      let shown = "";

      try {
        for await (const delta of streamChatCompletion(messages, {
          model,
          temperature: 0.4,
          maxTokens: 600,
          signal: request.signal,
        })) {
          raw += delta;

          // Markers can straddle two deltas, so only the part that can no
          // longer be the start of a marker is released to the reader.
          const { safe } = stripMarkersForStreaming(raw);
          if (safe.length > shown.length) {
            send({ type: "delta", text: safe.slice(shown.length) });
            shown = safe;
          }
        }

        // The authoritative pass: strips markers and sweeps any surviving
        // claim of having contacted a person.
        const parsed = parseSupportReply(raw);

        send({
          type: "done",
          reply: parsed.reply || "I did not catch that. Could you rephrase?",
          needHuman: parsed.needHuman,
          offTopic: parsed.offTopic,
          suggestions: parsed.offTopic ? [...SUGGESTED_QUESTIONS] : [],
          usedVision: hasImages,
        });
      } catch (err) {
        // A degenerate or corrupt image makes some upstreams return a bare
        // 500 with no explanation, so the likely cause is named rather than
        // showing "Internal Server Error" to someone asking for help.
        const message =
          err instanceof LlmError && hasImages
            ? "I could not read that image. Try a PNG or JPEG screenshot of the whole window."
            : "The assistant is unavailable right now. Please try again in a moment.";
        send({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      // nginx buffers proxied responses by default, which would defeat
      // streaming entirely and deliver the whole answer at once.
      "X-Accel-Buffering": "no",
    },
  });
}
