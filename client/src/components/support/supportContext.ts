"use client";

/**
 * What the assistant is told about where the visitor is.
 *
 * Support questions are nearly always about the page the person is looking
 * at — "why won't this open", "what's the limit here" — and an assistant that
 * has to ask "which viewer are you using?" first is worse than one that
 * already knows. So the widget sends a short description of the current
 * route.
 *
 * Two rules, both deliberate:
 *  - This is derived from the URL and the viewer registry only. It never
 *    includes anything about the visitor's actual file beyond what they have
 *    already typed, because their file is none of the server's business.
 *  - It is treated as untrusted text by the prompt builder, which fences it
 *    as context rather than instruction.
 */

import {
  getViewerByHref,
  getViewerById,
} from "@/config/viewerRegistry";

export interface PageContextInput {
  pathname: string;
  /** Set while a file is open in a viewer. */
  openFile?: {
    extension: string | null;
    /** Rounded, never exact, and never the filename. */
    sizeLabel: string;
  } | null;
  /** Set when the viewer reported a failure the visitor can see. */
  lastError?: string | null;
}

function describeRoute(pathname: string): string {
  if (pathname === "/") return "the home page";
  if (pathname.startsWith("/blog/")) return `a blog article (${pathname})`;
  if (pathname === "/blog") return "the blog index";
  if (pathname.startsWith("/account")) return "their account page";
  if (pathname === "/login" || pathname === "/signup") return "the sign-in page";
  if (pathname.startsWith("/embed/")) return "an embedded viewer";
  if (pathname.endsWith("-file-viewers") || pathname === "/categories") {
    return `a category listing page (${pathname})`;
  }
  return `the page ${pathname}`;
}

/** Build the short context string sent with each message. */
export function buildPageContext(input: PageContextInput): string {
  const { pathname, openFile, lastError } = input;

  const viewer =
    getViewerByHref(pathname) ??
    // Embed routes are /embed/<slug>, which is not a viewer href.
    (pathname.startsWith("/embed/")
      ? getViewerById(
          pathname.replace("/embed/", "").replace(/-viewer$/, ""),
        )
      : undefined);

  const lines: string[] = [];

  if (viewer) {
    lines.push(
      `They are on the ${viewer.name} page (${viewer.slug}), which opens ${viewer.extensions.join(", ")}.`,
    );
  } else {
    lines.push(`They are on ${describeRoute(pathname)}.`);
  }

  if (openFile) {
    lines.push(
      `They currently have a file open: a ${openFile.extension ?? "unknown"} file of about ${openFile.sizeLabel}. You do not know its name or contents.`,
    );
  }

  if (lastError) {
    lines.push(
      `The viewer last showed them this error: "${lastError.slice(0, 300)}"`,
    );
  }

  return lines.join("\n");
}
