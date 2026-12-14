/**
 * Support assistant configuration.
 *
 * Deliberately the same shape as the AIVideo project's LLM settings: an
 * OpenAI-compatible base URL plus a model name. Pointing this at the same
 * Ollama Cloud endpoint and model gives identical answers and identical
 * latency, because the quality comes from the model, not from this app.
 *
 * Nothing here throws when unset — the widget hides itself and the rest of
 * the site is unaffected.
 */

/** e.g. https://ollama.com/v1 (Ollama Cloud) or http://localhost:11434/v1 */
export const LLM_BASE_URL = (process.env.LLM_BASE_URL ?? "").replace(
  /\/+$/,
  "",
);
export const LLM_API_KEY = process.env.LLM_API_KEY ?? "";

/** Text model. gpt-oss:120b is a good free default on Ollama Cloud. */
export const LLM_MODEL = process.env.LLM_MODEL || "gpt-oss:120b";

/**
 * Vision model, used only when the visitor attaches a screenshot. Text-only
 * turns go to the cheaper, faster text model.
 */
export const VISION_LLM_MODEL =
  process.env.VISION_LLM_MODEL || process.env.LLM_MODEL || "gpt-oss:120b";

/** Upstream call budget. A support answer that takes longer has failed. */
export const LLM_TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS) || 60_000;

/** Conversation limits, mirrored on the client so it can trim before sending. */
export const MAX_TURNS = 16;
export const MAX_CHARS_PER_MESSAGE = 4000;
export const MAX_IMAGES_PER_MESSAGE = 3;
/** ~8MB of base64 is about 6MB of image. Above that the upstream call stalls. */
export const MAX_IMAGE_CHARS = 8_000_000;

/** How much of a thread is persisted for a signed-in user. */
export const MAX_STORED_TURNS = 60;
/** Conversations kept per user before the oldest are dropped. */
export const MAX_CONVERSATIONS = 20;
/** Stored transcripts are purged after this many days. */
export const CHAT_RETENTION_DAYS = 90;

/** True when the assistant can answer at all. */
export function isSupportChatConfigured(): boolean {
  return Boolean(LLM_BASE_URL);
}

/** True when screenshots can be interpreted. */
export function isSupportVisionConfigured(): boolean {
  return Boolean(LLM_BASE_URL && VISION_LLM_MODEL);
}
