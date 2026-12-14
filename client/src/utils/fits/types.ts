/**
 * Normalized FITS (Flexible Image Transport System) document types.
 *
 * These are the clean, UI-friendly types that the FITS worker returns to the
 * main thread. They are deliberately decoupled from any parser internals so
 * the React layer never depends on parser implementation details.
 *
 * All values are plain JSON-serializable types so they can cross the worker
 * boundary via structured clone.
 */

/** A single 80-character FITS header card. */
export interface FitsHeaderCard {
  /** Raw keyword (8 chars, blank-padded). */
  keyword: string;
  /** Parsed value (string, number, boolean, or null for commentary/blank cards). */
  value: string | number | boolean | null;
  /** Comment text (text after " / " separator), if any. */
  comment?: string;
  /** Whether this is a commentary card (COMMENT, HISTORY, or blank). */
  isCommentary: boolean;
  /** Raw 80-character card string. */
  raw: string;
}

/** HDU type classification. */
export type FitsHduType =
  | "primary"
  | "image"
  | "bintable"
  | "asciitable"
  | "unknown";

/** Metadata for a table HDU (BINTABLE or ASCII TABLE). */
export interface FitsTableColumn {
  /** Column name from TTYPEn. */
  name: string;
  /** TFORMn format code (e.g. "J", "E", "D", "8E", "A20"). */
  format: string;
  /** Unit from TUNITn, if present. */
  unit?: string;
  /** Display format from TDISPn, if present. */
  display?: string;
  /** Column number (1-based). */
  index: number;
}

/** Table metadata for BINTABLE / ASCII TABLE HDUs. */
export interface FitsTableMetadata {
  columns: FitsTableColumn[];
  rowCount: number;
  /** Total data size in bytes. */
  dataBytes: number;
}

/** Image preview metadata for image HDUs. */
export interface FitsImageMetadata {
  /** BITPIX value (8, 16, 32, 64, -32, -64). */
  bitpix: number;
  /** NAXIS value (number of dimensions). */
  naxis: number;
  /** Array dimensions (NAXIS1, NAXIS2, ...). */
  dimensions: number[];
  /** BSCALE value (default 1). */
  bscale: number;
  /** BZERO value (default 0). */
  bzero: number;
  /** BLANK value for integer data, if present. */
  blank?: number;
  /** Total number of pixels. */
  pixelCount: number;
  /** Total data size in bytes. */
  dataBytes: number;
  /** Whether this HDU has actual data (NAXIS > 0). */
  hasData: boolean;
}

/** A single HDU (Header Data Unit) in a FITS file. */
export interface FitsHdu {
  /** 0-based HDU index. */
  index: number;
  /** HDU type classification. */
  type: FitsHduType;
  /** EXTNAME value, if present. */
  extName?: string;
  /** EXTVER value, if present. */
  extVer?: number;
  /** EXTLEVEL value, if present. */
  extLevel?: number;
  /** All header cards in order. */
  header: FitsHeaderCard[];
  /** Parsed header as a keyword→value map (last value wins for duplicates). */
  headerMap: Record<string, string | number | boolean | null>;
  /** Image metadata, if this is an image HDU with data. */
  imageMetadata?: FitsImageMetadata;
  /** Table metadata, if this is a table HDU. */
  tableMetadata?: FitsTableMetadata;
  /** Approximate data size in bytes. */
  dataBytes: number;
  /** Byte offset of the data section within the file. */
  dataOffset: number;
  /** Byte offset of the header section within the file. */
  headerOffset: number;
}

/** File-level metadata. */
export interface FitsFileInfo {
  fileSize: number;
  /** Number of HDUs found. */
  hduCount: number;
  /** Whether the file is a valid FITS file (SIMPLE = T in primary header). */
  isValid: boolean;
  /** Whether the file conforms to the FITS standard. */
  conformsToStandard?: boolean;
  /** CHECKSUM value, if present. */
  checksum?: string;
  /** DATASUM value, if present. */
  datasum?: string;
}

/** WCS (World Coordinate System) metadata extracted from header. */
export interface FitsWcsInfo {
  /** Coordinate system type (e.g. "RA---TAN", "DEC--TAN"). */
  ctype1?: string;
  ctype2?: string;
  /** Reference pixel (1-based). */
  crpix1?: number;
  crpix2?: number;
  /** Reference pixel value (degrees). */
  crval1?: number;
  crval2?: number;
  /** Pixel scale (degrees/pixel). */
  cdelt1?: number;
  cdelt2?: number;
  /** Units. */
  cunit1?: string;
  cunit2?: string;
  /** CD matrix elements, if present. */
  cd1_1?: number;
  cd1_2?: number;
  cd2_1?: number;
  cd2_2?: number;
  /** PC matrix elements, if present. */
  pc1_1?: number;
  pc1_2?: number;
  pc2_1?: number;
  pc2_2?: number;
  /** Whether WCS metadata is present. */
  hasWcs: boolean;
}

/** Overview metadata extracted from common astronomy keywords. */
export interface FitsOverview {
  object?: string;
  telescope?: string;
  instrument?: string;
  observer?: string;
  dateObs?: string;
  exposureTime?: number;
  filter?: string;
  observer2?: string;
  bunit?: string;
  origin?: string;
}

/** A non-fatal warning encountered during parsing. */
export interface FitsWarning {
  message: string;
  hduIndex?: number;
  code?: string;
}

/**
 * The complete normalized FITS document returned by the worker.
 * Heavy pixel/table data is NOT included here — it is loaded on demand
 * via separate worker messages.
 */
export interface FitsDocument {
  fileInfo: FitsFileInfo;
  hdus: FitsHdu[];
  overview: FitsOverview;
  warnings: FitsWarning[];
  parseTimeMs: number;
}

/**
 * Image data payload for a specific HDU, loaded on demand.
 * Contains a 2D slice of pixel data as a Float32Array (physical values
 * after BSCALE/BZERO applied), plus min/max for display.
 */
export interface FitsImageData {
  hduIndex: number;
  /** 2D plane width. */
  width: number;
  /** 2D plane height. */
  height: number;
  /** Pixel values as Float32Array (physical values, BSCALE/BZERO applied). */
  pixels: Float32Array;
  /** Minimum physical value. */
  min: number;
  /** Maximum physical value. */
  max: number;
  /** BITPIX of the source data. */
  bitpix: number;
  /** Whether BLANK pixels were found. */
  hasBlank: boolean;
}

/**
 * Table data payload for a specific HDU, loaded on demand.
 * Contains paginated rows of cell values (stringified for display).
 */
export interface FitsTableData {
  hduIndex: number;
  columns: FitsTableColumn[];
  /** Total row count. */
  totalRows: number;
  /** Requested rows (values are stringified for display). */
  rows: string[][];
  /** Offset of the first returned row. */
  offset: number;
}

/** WCS info keyed by HDU index. */
export interface FitsWcsResult {
  hduIndex: number;
  wcs: FitsWcsInfo;
}
