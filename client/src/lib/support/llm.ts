/**
 * Minimal OpenAI-compatible chat client.
 *
 * Works with Ollama Cloud, a local Ollama, OpenAI, OpenRouter, LM Studio —
 * anything exposing `/chat/completions`. Only the two shapes this app needs
 * are implemented: a buffered call and a streamed one.
 *
 * Streaming is the main difference from the AIVideo implementation, whose own
 * comment notes it could not stream because tRPC's batch link has no
 * streaming transport. A Next.js route handler streams natively, so the same
 * model's tokens can reach the reader as they are produced.
 */

import {
  LLM_API_KEY,
  LLM_BASE_URL,
  LLM_MODEL,
  LLM_TIMEOUT_MS,
} from "./config";

/** A text part or an image part, as the OpenAI content-parts array. */
export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | ContentPart[];
}

export interface ChatOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}

export class LlmError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "LlmError";
    this.status = status;
  }
}

function endpoint(): string {
  if (!LLM_BASE_URL) {
    throw new LlmError("LLM_BASE_URL is not set", 503);
  }
  return `${LLM_BASE_URL}/chat/completions`;
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  // A local Ollama needs no key; Ollama Cloud and OpenAI do.
  if (LLM_API_KEY) h.Authorization = `Bearer ${LLM_API_KEY}`;
  return h;
}

/**
 * Combine the caller's abort signal with a timeout, so a stalled upstream
 * cannot hold a request handler open indefinitely.
 */
function withTimeout(signal?: AbortSignal): {
  signal: AbortSignal;
  done: () => void;
} {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  return {
    signal: controller.signal,
    done: () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    },
  };
}

async function readError(response: Response): Promise<string> {
  try {
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      return json?.error?.message || json?.error || text.slice(0, 300);
    } catch {
      return text.slice(0, 300);
    }
  } catch {
    return `HTTP ${response.status}`;
  }
}

/** One buffered completion. Used where the whole reply is needed at once. */
export async function chatCompletion(
  messages: ChatMessage[],
  options: ChatOptions = {},
): Promise<string> {
  const { signal, done } = withTimeout(options.signal);
  try {
    const response = await fetch(endpoint(), {
      method: "POST",
      headers: headers(),
      signal,
      body: JSON.stringify({
        model: options.model || LLM_MODEL,
        temperature: options.temperature ?? 0.4,
        max_tokens: options.maxTokens ?? 600,
        messages,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new LlmError(await readError(response), response.status);
    }

    const body = await response.json();
    const content = body?.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
      throw new LlmError("The model returned no content", 502);
    }
    return content;
  } finally {
    done();
  }
}

/**
 * Stream a completion, yielding text deltas as they arrive.
 *
 * Parses the OpenAI SSE framing: `data: {json}` lines terminated by
 * `data: [DONE]`. Chunk boundaries can split a line, so a buffer is carried
 * between reads rather than assuming each chunk is whole.
 */
export async function* streamChatCompletion(
  messages: ChatMessage[],
  options: ChatOptions = {},
): AsyncGenerator<string, void, unknown> {
  const { signal, done } = withTimeout(options.signal);
  try {
    const response = await fetch(endpoint(), {
      method: "POST",
      headers: headers(),
      signal,
      body: JSON.stringify({
        model: options.model || LLM_MODEL,
        temperature: options.temperature ?? 0.4,
        max_tokens: options.maxTokens ?? 600,
        messages,
        stream: true,
      }),
    });

    if (!response.ok) {
      throw new LlmError(await readError(response), response.status);
    }
    if (!response.body) {
      throw new LlmError("The model returned no stream", 502);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    for (;;) {
      const { done: finished, value } = await reader.read();
      if (finished) break;

      buffer += decoder.decode(value, { stream: true });

      // Complete lines only; the remainder stays in the buffer.
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data:")) continue;

        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") return;

        try {
          const parsed = JSON.parse(payload);
          const delta = parsed?.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta) yield delta;
        } catch {
          // A malformed frame is skipped rather than aborting the answer.
        }
      }
    }
  } finally {
    done();
  }
}
