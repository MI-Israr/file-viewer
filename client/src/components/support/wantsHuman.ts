/**
 * Detects a request for a person, from the visitor's own words.
 *
 * A heuristic on the message rather than asking the model to classify it.
 * Two reasons: the reply is free text, so a machine-readable signal would
 * have to be parsed back out of prose, and a second model call to classify
 * would double the latency of every message to catch a minority of them.
 *
 * This exists because relying on the model alone failed in practice: asked
 * "is there any way to contact support", it answered that the question was
 * outside what it covers — the single worst response available, since the
 * visitor was asking for the one thing the widget can actually do. Matching
 * here short-circuits before the model is called at all, so the form appears
 * immediately and no tokens are spent.
 *
 * Being a heuristic it will miss phrasings, which is why the prompt also
 * treats this as a [[NEED_HUMAN]] case and the footer keeps a permanent
 * "Talk to a person" button. Three layers, because the cost of missing is a
 * visitor who thinks nobody will help them.
 *
 * Ported from the AIVideo assistant, with FileViewerHub phrasings added.
 */

const HANDOFF_PATTERNS: RegExp[] = [
  /\b(real|actual|human|live)\s+(person|human|agent|someone|support|rep)\b/i,
  /\b(talk|speak|chat|connect)\s+(me\s+)?(to|with)\s+(a|an|the\s+)?\s*(someone|somebody|human|person|agent|admin|support|staff|team|rep)\b/i,
  /\b(contact|reach|email|message)\s+(a\s+|the\s+)?(support|admin|team|human|someone|somebody|customer service)\b/i,
  // "can someone from support contact me" — the other direction, but only
  // when it is a person being asked for, so "email me the link" is left alone.
  /\b(someone|somebody|support|admin|a human|a person|the team)\b[^.?!]{0,40}\b(contact|email|call|reach)\s+me\b/i,
  /\b(raise|open|file|submit)\s+(a\s+)?(ticket|request|complaint|case)\b/i,
  /\bcustomer (service|support)\b/i,
  /\b(is|are)\s+(there|any)\s+(a\s+)?(human|person|someone)\b/i,
  /\b(not|isn.?t|no)\s+helping\b|\byou.?re\s+(not\s+)?(useless|no help)\b/i,
  /\bescalate\b/i,
  /\bspeak to (a|the) (manager|owner|admin)\b/i,
  /\bhuman\s*\?/i,

  /*
   * FileViewerHub additions.
   *
   * "how do I contact support" is asked here far more than in a paid product,
   * because there is no billing page to look for first.
   *
   * `co+n+ta?c+t` tolerates the typos people actually make. The message that
   * exposed the original bug was "is there any way to coontact support" — a
   * doubled letter, which a literal spelling misses entirely while the model
   * was no help either. Matches contact, coontact, contct, conntact.
   */
  /\bhow (do|can) i\s+(co+n+ta?c+t|reach|get in touch|speak)\b/i,
  /\b(co+n+ta?c+t|reach|speak to|talk to)\s+(you|the\s+)?(support|team|owner|developer|admin)\b/i,
  /\bany\s+(way|chance)\s+to\s+(co+n+ta?c+t|reach|speak|talk)\b/i,
  /\b(report|tell you about)\s+(a\s+)?(bug|problem|issue)\b/i,
];

/**
 * Phrases that look like a handoff but are not.
 *
 * "does it support psd files" is the important one: it contains "support" and
 * reads like a question about help, but it is a product question the
 * assistant answers well. Opening a contact form there would be a worse
 * failure than the one this module fixes.
 */
const NOT_A_HANDOFF: RegExp[] = [
  /\b(does|do|can|will|is)\b[^.?!]{0,30}\bsupport\b[^.?!]{0,30}\b(file|format|extension|viewer|\.\w{2,5})\b/i,
  /\bsupported\s+(file\s+)?(formats?|types?|extensions?)\b/i,
  /\b(what|which)\s+(file\s+)?(formats?|types?|extensions?)\b/i,
];

export function wantsHuman(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 4) return false;
  if (NOT_A_HANDOFF.some((re) => re.test(trimmed))) return false;
  return HANDOFF_PATTERNS.some((re) => re.test(trimmed));
}
