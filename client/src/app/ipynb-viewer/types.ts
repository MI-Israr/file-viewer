/* ------------------------------------------------------------------ */
/*  IPYNB (Jupyter Notebook) type definitions                          */
/*  Format 4 reference: https://nbformat.readthedocs.io/              */
/* ------------------------------------------------------------------ */

/** Recognized Jupyter notebook cell types. */
export type CellType = "markdown" | "code" | "raw";

/** Recognized output types for code cells. */
export type OutputType = "stream" | "execute_result" | "display_data" | "error";

/** A MIME bundle maps MIME-type strings to data (string or string[]). */
export interface MimeBundle {
  [mimeType: string]: string | string[] | Record<string, unknown>;
}

/** Stream output (stdout / stderr). */
export interface StreamOutput {
  output_type: "stream";
  name: "stdout" | "stderr" | string;
  text: string | string[];
}

/** Error / traceback output. */
export interface ErrorOutput {
  output_type: "error";
  ename: string;
  evalue: string;
  traceback: string[];
}

/** Execution result or display data output. */
export interface DataOutput {
  output_type: "execute_result" | "display_data";
  data: MimeBundle;
  metadata?: Record<string, unknown>;
  execution_count?: number | null;
}

/** Union of all recognized output shapes. */
export type NotebookOutput = StreamOutput | ErrorOutput | DataOutput;

/** Raw cell source can be a string or an array of strings. */
export type CellSource = string | string[];

/** Cell attachments (for Markdown inline images). */
export interface CellAttachments {
  [filename: string]: MimeBundle;
}

/** A normalized notebook cell. */
export interface NotebookCell {
  /** Zero-based position in the original cell array. */
  index: number;
  cell_type: CellType | string;
  /** Normalized single-string source for display. */
  source: string;
  /** Original raw source value (string or string[]). */
  rawSource: CellSource;
  /** Execution count for code cells (may be null). */
  executionCount?: number | null;
  /** Normalized outputs for code cells. */
  outputs?: NormalizedOutput[];
  /** Cell-level metadata. */
  metadata: Record<string, unknown>;
  /** Attachments (Markdown inline images). */
  attachments?: CellAttachments;
  /** Stable DOM-safe id for outline linking. */
  id: string;
  /** Warnings collected during normalization. */
  warnings: string[];
}

/** A normalized output ready for rendering. */
export interface NormalizedOutput {
  output_type: OutputType | string;
  /** For stream outputs. */
  name?: string;
  text?: string;
  /** For error outputs. */
  ename?: string;
  evalue?: string;
  traceback?: string[];
  /** For execute_result / display_data. */
  data?: MimeBundle;
  metadata?: Record<string, unknown>;
  executionCount?: number | null;
  /** Warnings collected during normalization. */
  warnings: string[];
  /** Whether this output was truncated. */
  truncated?: boolean;
}

/** Kernel specification metadata. */
export interface KernelSpec {
  name?: string;
  display_name?: string;
  language?: string;
}

/** Language information metadata. */
export interface LanguageInfo {
  name?: string;
  version?: string;
  mimetype?: string;
  file_extension?: string;
  pygments_lexer?: string;
  codemirror_mode?: string | Record<string, unknown>;
}

/** Top-level notebook metadata. */
export interface NotebookMetadata {
  kernelspec?: KernelSpec;
  language_info?: LanguageInfo;
  title?: string;
  authors?: unknown[];
  tags?: unknown[];
  widgets?: Record<string, unknown>;
  [key: string]: unknown;
}

/** The fully parsed and normalized notebook. */
export interface ParsedNotebook {
  nbformat: number;
  nbformat_minor: number;
  metadata: NotebookMetadata;
  cells: NotebookCell[];
  /** Warnings collected during parsing/validation. */
  warnings: string[];
  /** Whether the notebook format version is fully supported. */
  versionSupported: boolean;
  /** Raw parsed JSON object (for Raw JSON view). */
  raw: unknown;
}

/** Summary statistics computed after parsing. */
export interface NotebookSummary {
  fileName: string;
  fileSize: number;
  nbformat: number;
  nbformatMinor: number;
  kernelName: string;
  language: string;
  languageVersion: string;
  totalCells: number;
  markdownCells: number;
  codeCells: number;
  rawCells: number;
  cellsWithOutputs: number;
  totalOutputs: number;
  cellsWithErrors: number;
  embeddedImageCount: number;
  warnings: string[];
  processingTimeMs: number;
}

/** Result returned from the Web Worker. */
export interface IpynbParseResult {
  notebook: ParsedNotebook;
  summary: NotebookSummary;
}

/** Worker error message. */
export interface IpynbWorkerError {
  status: "error";
  reason: string;
}

/** Worker progress message. */
export interface IpynbWorkerProgress {
  phase: "reading" | "parsing" | "validating" | "normalizing";
  percent: number;
}
