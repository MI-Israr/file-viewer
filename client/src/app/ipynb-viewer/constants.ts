/* ------------------------------------------------------------------ */
/*  IPYNB Viewer constants and configurable safety limits              */
/* ------------------------------------------------------------------ */

/** Maximum file size before showing a memory warning (50 MB). */
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

/** Maximum file size before hard rejection (100 MB). */
export const HARD_MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;

/** Maximum length of a single text output before truncation (500 KB). */
export const MAX_TEXT_OUTPUT_LENGTH = 500 * 1024;

/** Maximum decoded image size in bytes (10 MB). */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** Maximum image dimensions in pixels. */
export const MAX_IMAGE_DIMENSION = 4096;

/** Maximum metadata nesting depth for JSON tree rendering. */
export const MAX_METADATA_DEPTH = 25;

/** Maximum number of nodes in the metadata JSON tree. */
export const MAX_METADATA_NODES = 5000;

/** Maximum rendered traceback length (100 KB). */
export const MAX_TRACEBACK_LENGTH = 100 * 1024;

/** Maximum number of cells rendered immediately (progressive rendering). */
export const MAX_IMMEDIATE_CELLS = 60;

/** Maximum HTML output size before collapsing (200 KB). */
export const MAX_HTML_OUTPUT_SIZE = 200 * 1024;

/** Maximum SVG output size before collapsing (200 KB). */
export const MAX_SVG_OUTPUT_SIZE = 200 * 1024;

/** Supported notebook format major version. */
export const SUPPORTED_NBFORMAT = 4;

/** Supported notebook format minor version range. */
export const SUPPORTED_NBFORMAT_MINOR_MIN = 0;
export const SUPPORTED_NBFORMAT_MINOR_MAX = 5;

/** Recognized cell types. */
export const RECOGNIZED_CELL_TYPES: string[] = ["markdown", "code", "raw"];

/** Recognized output types. */
export const RECOGNIZED_OUTPUT_TYPES: string[] = [
  "stream",
  "execute_result",
  "display_data",
  "error",
];

/**
 * Safe MIME types that are allowed for rendering.
 * Keys are the MIME type, values describe how they are rendered.
 */
export const SAFE_MIME_TYPES: Record<
  string,
  "image" | "text" | "markdown" | "json" | "html" | "svg" | "blocked"
> = {
  "text/plain": "text",
  "text/markdown": "markdown",
  "application/json": "json",
  "application/geo+json": "json",
  "image/png": "image",
  "image/jpeg": "image",
  "image/gif": "image",
  "image/webp": "image",
  "image/svg+xml": "svg",
  "text/html": "html",
  "application/javascript": "blocked",
  "text/javascript": "blocked",
  "application/vnd.jupyter.widget-view+json": "blocked",
  "application/vnd.plotly.v1+json": "blocked",
  "application/vnd.bokehjs_load.v0+json": "blocked",
  "application/vnd.vega.v5+json": "blocked",
  "application/vnd.vegalite.v5+json": "blocked",
  "application/vnd.vega.v4+json": "blocked",
  "application/vnd.vegalite.v4+json": "blocked",
  "application/vnd.vega.v3+json": "blocked",
  "application/vnd.vegalite.v3+json": "blocked",
};

/**
 * Preferred MIME-type rendering order. When a MIME bundle contains
 * multiple types, the first match in this list is selected.
 */
export const MIME_PREFERENCE: string[] = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "text/markdown",
  "application/json",
  "application/geo+json",
  "text/plain",
  "text/html",
  "image/svg+xml",
];

/** Supported image MIME types for base64 decoding. */
export const IMAGE_MIME_TYPES: string[] = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
];

/** Blocked interactive MIME types that are never executed. */
export const BLOCKED_MIME_TYPES: string[] = [
  "application/javascript",
  "text/javascript",
  "application/vnd.jupyter.widget-view+json",
  "application/vnd.plotly.v1+json",
  "application/vnd.bokehjs_load.v0+json",
  "application/vnd.vega.v5+json",
  "application/vnd.vegalite.v5+json",
  "application/vnd.vega.v4+json",
  "application/vnd.vegalite.v4+json",
  "application/vnd.vega.v3+json",
  "application/vnd.vegalite.v3+json",
];

/** Map of programming language names to file extensions for code export. */
export const LANGUAGE_FILE_EXTENSIONS: Record<string, string> = {
  python: "py",
  r: "r",
  julia: "jl",
  sql: "sql",
  javascript: "js",
  typescript: "ts",
  scala: "scala",
  bash: "sh",
  shell: "sh",
  java: "java",
  c: "c",
  "c++": "cpp",
  cpp: "cpp",
  go: "go",
  rust: "rs",
  ruby: "rb",
  perl: "pl",
  matlab: "m",
  haskell: "hs",
  kotlin: "kt",
  swift: "swift",
};

/** Map of programming language names to highlight.js language identifiers. */
export const LANGUAGE_HIGHLIGHT_MAP: Record<string, string> = {
  python: "python",
  r: "r",
  julia: "julia",
  sql: "sql",
  javascript: "javascript",
  js: "javascript",
  typescript: "typescript",
  ts: "typescript",
  scala: "scala",
  bash: "bash",
  shell: "bash",
  sh: "bash",
  java: "java",
  c: "c",
  cpp: "cpp",
  "c++": "cpp",
  go: "go",
  rust: "rust",
  ruby: "ruby",
  perl: "perl",
  matlab: "matlab",
  haskell: "haskell",
  kotlin: "kotlin",
  swift: "swift",
};

/** Safety notice displayed in the viewer. */
export const SAFETY_NOTICE =
  "Read-only preview. Notebook code and active outputs are never executed.";

/** Remote image blocked placeholder text. */
export const REMOTE_IMAGE_BLOCKED_TEXT =
  "Remote image blocked to protect your privacy.";

/** HTML output warning text. */
export const HTML_OUTPUT_WARNING =
  "This notebook contains saved HTML output. FileViewerHub displays a sanitized static preview and does not execute scripts.";

/** JavaScript output blocked text. */
export const JS_OUTPUT_BLOCKED_TEXT =
  "Interactive JavaScript output was blocked for safety.";

/** Widget output blocked text. */
export const WIDGET_OUTPUT_BLOCKED_TEXT =
  "Interactive Jupyter widget output is not executed in this read-only viewer.";

/** Interactive visualization blocked text. */
export const INTERACTIVE_OUTPUT_BLOCKED_TEXT =
  "This interactive output requires JavaScript and is not executed by FileViewerHub.";

/** Unsupported notebook version message. */
export const UNSUPPORTED_VERSION_MESSAGE =
  "This notebook uses an older or unsupported notebook format. FileViewerHub can display its raw structure, but some cells or outputs may not render correctly.";
