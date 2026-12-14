/**
 * What the support assistant knows about FileViewerHub.
 *
 * The important half of this file is generated, not written. FileViewerHub's
 * viewer registry is already the single source of truth for every viewer's
 * name, extensions, size limit, capabilities and sample file, and it is
 * deliberately free of React so other code can read it. So the assistant's
 * knowledge of "which formats can this site open" is derived from that
 * registry on every request.
 *
 * That is what makes the assistant self-maintaining: when anyone adds a
 * viewer to the registry, the assistant can answer questions about it on the
 * next message. No rebuild, no prompt edit, no second list to keep in sync.
 * A hand-written list would be wrong within a week on a codebase where
 * viewers are still being added.
 *
 * Only genuinely human knowledge is hand-written below: privacy guarantees,
 * troubleshooting and traps. Those cannot be derived from a data structure.
 */

import {
  getLiveViewers,
  getSoonViewers,
  getLiveCategories,
  getViewersByCategory,
} from "@/config/viewerRegistry";
import type { ViewerRegistryItem } from "@/config/viewerRegistryData";
import { getPublishedPosts } from "@/lib/blog/blogLoader";
import { MAX_UPLOAD_BYTES } from "@/lib/supabase/config";

/** Markers the model appends so the app can act rather than just talk. */
export const REPLY_MARKERS = {
  /** A person is needed. The widget opens the contact form. */
  needHuman: "[[NEED_HUMAN]]",
  /** Nothing to do with FileViewerHub. The widget offers example questions. */
  offTopic: "[[OFF_TOPIC]]",
} as const;

function formatMb(bytes?: number): string {
  if (!bytes) return "10MB";
  return `${Math.round(bytes / (1024 * 1024))}MB`;
}

/** One viewer rendered as a line of prompt text. */
function describeViewer(viewer: ViewerRegistryItem): string {
  const extensions = viewer.extensions.join(", ");
  const limit = formatMb(viewer.limits?.maxSizeBytes);
  const parts = [
    `- ${viewer.name} (${viewer.slug}) opens ${extensions}. Max ${limit}.`,
  ];
  if (viewer.capabilities?.length) {
    parts.push(`  It can: ${viewer.capabilities.join("; ")}.`);
  } else if (viewer.purpose) {
    parts.push(`  ${viewer.purpose}`);
  }
  if (viewer.sampleFile) {
    parts.push(`  A sample file is available on the page.`);
  }
  return parts.join("\n");
}

/**
 * Every live viewer, grouped by category.
 *
 * Grouped rather than a flat list because most questions are of the form
 * "can you open my email archive", which is a category question. The model
 * answers those better when related formats sit together.
 */
export function buildViewerCatalogue(): string {
  const lines: string[] = [];

  for (const category of getLiveCategories()) {
    const viewers = getViewersByCategory(category.id).filter(
      (v) => v.status === "live",
    );
    if (viewers.length === 0) continue;
    lines.push(`${category.label}:`);
    for (const viewer of viewers) lines.push(describeViewer(viewer));
    lines.push("");
  }

  // Any live viewer whose category is not in the live category list would
  // otherwise be invisible to the assistant.
  const covered = new Set(
    getLiveCategories().flatMap((c) =>
      getViewersByCategory(c.id).map((v) => v.id),
    ),
  );
  const orphans = getLiveViewers().filter((v) => !covered.has(v.id));
  if (orphans.length) {
    lines.push("Other viewers:");
    for (const viewer of orphans) lines.push(describeViewer(viewer));
    lines.push("");
  }

  return lines.join("\n").trim();
}

/** Formats that are announced but not built yet. */
export function buildComingSoonList(): string {
  const soon = getSoonViewers();
  if (soon.length === 0) return "";
  const names = soon
    .map((v) => `${v.name} (${v.extensions.join(", ")})`)
    .join(", ");
  return [
    `Announced but NOT available yet: ${names}.`,
    `If someone asks for one of these, say it is planned but not ready, and do not describe how to use it.`,
  ].join("\n");
}

/**
 * Every extension the site can open, for "can you open .x" questions.
 *
 * Grouped by extension so a collision is visible rather than being two
 * unrelated-looking lines. `.fit` is the live example: Garmin activity files
 * and astronomy FITS images share it, and the site tells them apart by
 * reading the file. Listed flat, the model would pick one viewer and could
 * send an astronomer to a fitness-tracker viewer.
 */
export function buildExtensionIndex(): string {
  const byExtension = new Map<string, string[]>();
  for (const viewer of getLiveViewers()) {
    for (const ext of viewer.extensions) {
      const key = ext.toLowerCase();
      const names = byExtension.get(key) ?? [];
      names.push(`${viewer.name} (${viewer.slug})`);
      byExtension.set(key, names);
    }
  }

  const lines = [...byExtension.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ext, viewers]) =>
      viewers.length === 1
        ? `${ext} -> ${viewers[0]}`
        : `${ext} -> depends on the file's contents: ${viewers.join(" or ")}. The site reads the file and picks the right one automatically, so tell the visitor to just drop it in rather than guessing which.`,
    );

  return [
    `Extension to viewer map. If an extension is not in this list, the site cannot open it yet:`,
    lines.join("\n"),
  ].join("\n");
}

/** Published guides, so the assistant can point at real reading. */
export function buildGuideIndex(limit = 40): string {
  try {
    const posts = getPublishedPosts().slice(0, limit);
    if (posts.length === 0) return "";
    return [
      `Published guides on the blog (link as /blog/<slug>):`,
      ...posts.map((p) => `- ${p.title} -> /blog/${p.slug}`),
    ].join("\n");
  } catch {
    // The blog is read from disk; if that fails the assistant still works.
    return "";
  }
}

/**
 * The privacy model, stated precisely.
 *
 * This is the single most important thing for the assistant to get right.
 * It is the product's main claim, users ask about it constantly, and a vague
 * or wrong answer here does real damage.
 */
export const PRIVACY_MODEL = `
How FileViewerHub handles files (this matters more than anything else here):
- Files are opened and parsed entirely inside the visitor's own browser, using
  JavaScript and WebAssembly. The file is NOT uploaded to a server to be viewed.
- This is true whether or not they have an account, and true for every viewer.
- No signup is required to use any viewer.
- There is exactly one case where a file leaves the device: a signed-in user
  explicitly choosing "Save to my account", which uploads a copy so they can
  open it on another device or embed it. It is opt-in per file and never
  automatic.
- "Save on this device" keeps the file in the browser's own storage
  (IndexedDB). Those bytes never reach us, and are only on that one browser.
- For signed-in users we record a history entry per file opened: name,
  extension, size, which viewer, and when. Never the contents. It can be
  turned off in account settings, and cleared at any time.
- Shared and embedded files are opt-in per file, off by default, and can be
  password protected, given an expiry, or revoked by rotating the link.
`.trim();

/** Account features, so the assistant can explain them without guessing. */
export const ACCOUNT_FEATURES = `
Accounts (optional):
- Sign in with Google, Apple, or email and password. There is a password reset
  flow at /forgot-password.
- Signed in, a visitor gets: a history of files they opened, the ability to
  save files, and per-file sharing and embedding.
- The account page is /account, with tabs for Recent files, Saved files and
  Settings.
- Saving a file offers two choices: "Save on this device" (browser storage) or
  "Save to my account" (uploads a copy).
- Upload limits: ${formatMb(MAX_UPLOAD_BYTES)} per file, and a total storage
  allowance per account shown on the Settings tab.
- Embedding: any viewer can be embedded as a blank widget for visitors to drop
  their own files into (/embed/<viewer>-viewer). A specific saved file can only
  be embedded if it was saved to the account, because there has to be something
  to serve.
`.trim();

/** Traps worth warning about, which cannot be derived from the registry. */
export const GOTCHAS = `
Known traps worth warning about:
- Every viewer enforces a maximum file size, listed per viewer above. A file
  over the limit is refused with a message naming the limit; it is not a bug.
- Extension and content are both checked. A .db file that is not really a
  SQLite database is refused even though the extension looks right, and the
  message says so.
- Very large files are limited by the visitor's own device memory, because the
  parsing happens in their browser. On a phone, a file that works on a desktop
  may fail. Suggest a desktop browser for large files.
- Processing happens in a Web Worker. A browser with workers disabled, or a
  very old browser, cannot run the viewers.
- Files saved with "Save on this device" only exist in that one browser. They
  are not on the visitor's phone, not in another browser, and are lost if they
  clear site data. Only "Save to my account" follows them around.
- A private or incognito window may block browser storage entirely, in which
  case saving on the device silently keeps only the file's details.
- Password-protected or encrypted files generally cannot be opened; the viewer
  cannot guess a password.
`.trim();

/**
 * Questions the assistant can answer well.
 *
 * Offered as one-tap chips when a question is off topic, which teaches the
 * visitor what this thing is for instead of only refusing.
 */
export const SUGGESTED_QUESTIONS = [
  "What file formats can you open?",
  "Are my files uploaded anywhere?",
  "Why won't my file open?",
  "How do I embed a viewer on my website?",
  "What is the maximum file size?",
  "How do I save a file to my account?",
] as const;

/** Facts about the signed-in visitor, so answers can be specific. */
export interface SupportAccountFacts {
  email: string;
  displayName: string | null;
  filesOpened: number;
  savedFiles: number;
  uploadedFiles: number;
  sharedFiles: number;
  storageUsedBytes: number;
  historyEnabled: boolean;
  /** The viewer they used most recently, if any. */
  lastViewer?: string | null;
  lastViewerWhen?: string | null;
}

/** "3 days ago" rather than a timestamp, which reads badly inside a prompt. */
export function relativeTime(when: Date | string): string {
  const then = new Date(when).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins} minutes ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
