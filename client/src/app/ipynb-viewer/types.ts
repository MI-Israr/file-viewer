
export type CellType = "markdown" | "code" | "raw";

export type OutputType = "stream" | "execute_result" | "display_data" | "error";

export interface MimeBundle {
  [mimeType: string]: string | string[] | Record<string, unknown>;
}

export interface StreamOutput {
  output_type: "stream";
  name: "stdout" | "stderr" | string;
  text: string | string[];
}

export interface ErrorOutput {
  output_type: "error";
  ename: string;
  evalue: string;
  traceback: string[];
}

export interface DataOutput {
  output_type: "execute_result" | "display_data";
  data: MimeBundle;
  metadata?: Record<string, unknown>;
  execution_count?: number | null;
}

export type NotebookOutput = StreamOutput | ErrorOutput | DataOutput;

export type CellSource = string | string[];

export interface CellAttachments {
  [filename: string]: MimeBundle;
}

export interface NotebookCell {
  index: number;
  cell_type: CellType | string;
  source: string;
  rawSource: CellSource;
  executionCount?: number | null;
  outputs?: NormalizedOutput[];
  metadata: Record<string, unknown>;
  attachments?: CellAttachments;
  id: string;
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
