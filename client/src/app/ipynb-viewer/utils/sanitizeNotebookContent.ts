/* ------------------------------------------------------------------ */
/*  Security sanitization for notebook content                         */
/*  Treats every uploaded notebook as untrusted.                       */
/* ------------------------------------------------------------------ */

import DOMPurify from "dompurify";

/**
 * Sanitize Markdown HTML output using DOMPurify.
 * Strips scripts, event handlers, iframes, objects, embeds, forms,
 * unsafe styles, and blocks dangerous URL schemes.
 */
export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined") return html;
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "p",
      "br",
      "hr",
      "strong",
      "em",
      "b",
      "i",
      "u",
      "s",
      "del",
      "ins",
      "mark",
      "sub",
      "sup",
      "span",
      "div",
      "ul",
      "ol",
      "li",
      "blockquote",
      "pre",
      "code",
      "a",
      "img",
      "table",
      "thead",
      "tbody",
      "tfoot",
      "tr",
      "th",
      "td",
      "caption",
      "col",
      "colgroup",
      "dl",
      "dt",
      "dd",
      "figure",
      "figcaption",
      "abbr",
      "cite",
      "kbd",
      "samp",
      "var",
      "time",
      "details",
      "summary",
    ],
    ALLOWED_ATTR: [
      "href",
      "src",
      "alt",
      "title",
      "class",
      "id",
      "width",
      "height",
      "colspan",
      "rowspan",
      "target",
      "rel",
      "datetime",
      "open",
    ],
    FORBID_TAGS: [
      "script",
      "style",
      "iframe",
      "object",
      "embed",
      "form",
      "input",
      "button",
      "textarea",
      "select",
      "option",
      "link",
      "meta",
      "base",
    ],
    FORBID_ATTR: [
      "onerror",
      "onload",
      "onclick",
      "onmouseover",
      "onmouseout",
      "onfocus",
      "onblur",
      "onchange",
      "onsubmit",
      "onreset",
      "onkeydown",
      "onkeyup",
      "onkeypress",
      "oninput",
      "onabort",
      "oncanplay",
      "oncuechange",
      "ondurationchange",
      "onemptied",
      "onended",
      "onloadeddata",
      "onloadedmetadata",
      "onloadstart",
      "onpause",
      "onplay",
      "onplaying",
      "onprogress",
      "onratechange",
      "onseeked",
      "onseeking",
      "onstalled",
      "onsuspend",
      "ontimeupdate",
      "onvolumechange",
      "onwaiting",
      "onwheel",
      "oncopy",
      "oncut",
      "onpaste",
      "oncontextmenu",
      "ontoggle",
      "onscroll",
      "onresize",
      "onpointerdown",
      "onpointerup",
      "onpointermove",
      "onpointerover",
      "onpointerout",
      "onpointerenter",
      "onpointerleave",
      "onpointercancel",
      "onauxclick",
      "ondblclick",
      "ondrag",
      "ondragend",
      "ondragenter",
      "ondragleave",
      "ondragover",
      "ondragstart",
      "ondrop",
      "onanimationstart",
      "onanimationend",
      "onanimationiteration",
      "ontransitionend",
      "ontransitionstart",
      "ontransitioncancel",
      "onbeforeprint",
      "onafterprint",
      "onbeforeunload",
      "onhashchange",
      "onmessage",
      "onoffline",
      "ononline",
      "onpagehide",
      "onpageshow",
      "onpopstate",
      "onstorage",
      "onunload",
    ],
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    ALLOWED_URI_REGEXP:
      /^(?:(?:https?|mailto|tel):|[^a-z]|data:image\/(?:png|jpeg|gif|webp);base64,)/i,
  });
}

/**
 * Sanitize SVG output using DOMPurify.
 * Strips scripts, event handlers, foreign objects, external resources,
 * embedded HTML, and unsafe links.
 */
export function sanitizeSvg(svg: string): string {
  if (typeof window === "undefined") return svg;
  return DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ["script", "foreignObject", "iframe", "object", "embed"],
    FORBID_ATTR: [
      "onload",
      "onerror",
      "onclick",
      "onmouseover",
      "onbegin",
      "onend",
      "onrepeat",
      "onfocusin",
      "onfocusout",
      "onactivate",
      "onmousedown",
      "onmouseup",
      "onmousemove",
      "onmouseout",
    ],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|data):|[^a-z])/i,
    FORBID_CONTENTS: ["script", "foreignObject"],
  });
}

/**
 * Escape HTML special characters for safe text rendering.
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Check if a URL is a remote resource (not a blob: or data: URL).
 */
export function isRemoteUrl(url: string): boolean {
  return /^(?:https?:)?\/\//i.test(url.trim());
}

/**
 * Check if a URL uses a dangerous scheme.
 */
export function isDangerousUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return /^(?:javascript:|vbscript:|data:text\/html|file:)/i.test(trimmed);
}

/**
 * Add rel="noopener noreferrer" and target="_blank" to external links
 * in sanitized HTML. This operates on already-sanitized HTML.
 */
export function safeExternalLinks(html: string): string {
  if (typeof window === "undefined") return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const links = doc.querySelectorAll("a[href]");
  links.forEach((link) => {
    const href = link.getAttribute("href") || "";
    if (isRemoteUrl(href)) {
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    }
  });
  return doc.body.innerHTML;
}

/**
 * Block remote images in sanitized HTML by replacing them with a placeholder.
 * Local attachment images (attachment:) and blob: URLs are allowed.
 */
export function blockRemoteImages(
  html: string,
  placeholderText: string,
): string {
  if (typeof window === "undefined") return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const images = doc.querySelectorAll("img[src]");
  images.forEach((img) => {
    const src = img.getAttribute("src") || "";
    if (isRemoteUrl(src)) {
      // Replace with a text placeholder
      const placeholder = doc.createElement("p");
      placeholder.className = "remote-image-blocked";
      placeholder.style.cssText =
        "padding:0.75rem;border:1px dashed;border-radius:0.5rem;color:inherit;opacity:0.7;font-size:0.85rem;text-align:center;";
      placeholder.textContent = placeholderText;
      img.replaceWith(placeholder);
    }
  });
  return doc.body.innerHTML;
}

/**
 * Resolve attachment:// references in Markdown HTML to blob URLs.
 * Returns the modified HTML and a list of created blob URLs for cleanup.
 */
export function resolveAttachments(
  html: string,
  attachments: Record<string, Record<string, string>> | undefined,
): { html: string; blobUrls: string[] } {
  if (!attachments || typeof window === "undefined") {
    return { html, blobUrls: [] };
  }
  const blobUrls: string[] = [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const images = doc.querySelectorAll("img[src]");
  images.forEach((img) => {
    const src = img.getAttribute("src") || "";
    // Match attachment:filename
    const match = src.match(/^attachment:(.+)$/);
    if (match) {
      const filename = match[1];
      const attachment = attachments[filename];
      if (attachment) {
        // Find the first image MIME type in the attachment
        for (const [mime, data] of Object.entries(attachment)) {
          if (mime.startsWith("image/")) {
            const url = createAttachmentBlobUrl(data, mime);
            if (url) {
              img.setAttribute("src", url);
              blobUrls.push(url);
              break;
            }
          }
        }
      }
    }
  });
  return { html: doc.body.innerHTML, blobUrls };
}

function createAttachmentBlobUrl(
  base64Data: string,
  mimeType: string,
): string | null {
  try {
    const byteString = atob(base64Data);
    const bytes = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) {
      bytes[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
