/**
 * Shared normalized geospatial model for FileViewerHub map viewers.
 *
 * All format parsers (GPX, KML, KMZ, GeoJSON) convert their source data into
 * this common model so the map workspace, feature table, property inspector,
 * search, filters, measurements and exports can be shared across every viewer.
 *
 * Uploaded file contents are never sent to a server. Everything here is
 * processed locally in the browser.
 */

/* ------------------------------------------------------------------ */
/*  Geometry                                                           */
/* ------------------------------------------------------------------ */

export type GeoGeometryType =
  | "Point"
  | "MultiPoint"
  | "LineString"
  | "MultiLineString"
  | "Polygon"
  | "MultiPolygon"
  | "GeometryCollection";

/** A single coordinate: [longitude, latitude, elevation?] */
export type GeoCoord = number[];

/** A ring is an array of coordinates. A polygon is an array of rings. */
export type GeoRing = GeoCoord[];

export interface GeoGeometry {
  type: GeoGeometryType;
  coordinates: GeoCoord[] | GeoCoord[][] | GeoCoord[][][] | GeoCoord[][][][];
  /** When type === GeometryCollection, geometries holds child geometries. */
  geometries?: GeoGeometry[];
}

/* ------------------------------------------------------------------ */
/*  Feature                                                            */
/* ------------------------------------------------------------------ */

export interface GeoStyle {
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
  fill?: string;
  fillOpacity?: number;
  /** Icon URL (resolved to a blob: URL for KMZ embedded icons). */
  iconUrl?: string;
  iconScale?: number;
}

export interface GeoFeature {
  /** Stable unique id within the dataset. */
  id: string;
  /** Display name from the source file (placemark name, waypoint name, etc). */
  name?: string;
  /** Description text (treated as untrusted — rendered as text, not HTML). */
  description?: string;
  /** Geometry type shortcut for table/filter use. */
  geometryType: GeoGeometryType | "Track" | "Route" | "Waypoint" | "Null";
  /** Normalized geometry. May be null when the source has null geometry. */
  geometry: GeoGeometry | null;
  /** Layer / folder path the feature belongs to. */
  layer?: string;
  /** Folder hierarchy path (KML/KMZ). */
  folderPath?: string;
  /** Original properties from the source file, preserved verbatim. */
  properties: Record<string, unknown>;
  /** Style information where safely supported. */
  style?: GeoStyle;
  /** ISO timestamp string(s) where available. */
  timestamps?: string[];
  /** Elevation values (metres) where available. */
  elevations?: number[];
  /** Bounding box [west, south, east, north]. */
  bbox?: number[] | null;
  /** Point count (track points, polygon vertices, etc). */
  pointCount: number;
  /** Calculated distance in metres (lines/tracks/routes). */
  distance?: number;
  /** Calculated area in square metres (polygons). */
  area?: number;
  /** Source-format-specific label (e.g. "wpt", "trk", "Placemark"). */
  sourceType?: string;
  /** Warnings specific to this feature. */
  warnings: string[];
  /** Raw source object preserved for the Raw Data tab. Kept compact. */
  raw?: unknown;
}

/* ------------------------------------------------------------------ */
/*  Layer                                                              */
/* ------------------------------------------------------------------ */

export interface GeoLayer {
  id: string;
  name: string;
  /** Folder path for KML/KMZ hierarchy. */
  path?: string;
  /** Feature ids belonging to this layer. */
  featureIds: string[];
  visible: boolean;
  /** Number of features (for display). */
  count: number;
}

/* ------------------------------------------------------------------ */
/*  Dataset                                                            */
/* ------------------------------------------------------------------ */

export interface GeoWarning {
  level: "warning" | "error";
  message: string;
  /** Feature index or id the warning relates to. */
  featureRef?: string;
}

export interface GeoDataset {
  /** Source format: "gpx" | "kml" | "kmz" | "geojson" */
  sourceFormat: string;
  /** Normalized features. */
  features: GeoFeature[];
  /** Layers / folders. */
  layers: GeoLayer[];
  /** Dataset bounding box [west, south, east, north]. */
  bbox: number[] | null;
  /** Dataset-level warnings (coordinate issues, blocked resources, etc). */
  warnings: GeoWarning[];
  /** Metadata from the source file (name, desc, author, time, etc). */
  metadata: Record<string, unknown>;
  /** KMZ archive inventory (KMZ only). */
  archive?: GeoArchiveInfo;
  /** Statistics summary. */
  statistics: GeoStatistics;
}

export interface GeoArchiveInfo {
  entryCount: number;
  kmlFileCount: number;
  imageCount: number;
  compressedSize: number;
  uncompressedSize: number;
  mainKml: string | null;
  unsupportedResourceCount: number;
  entries: GeoArchiveEntry[];
}

export interface GeoArchiveEntry {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  isKml: boolean;
  isImage: boolean;
  blocked: boolean;
  reason?: string;
}

/* ------------------------------------------------------------------ */
/*  Statistics                                                         */
/* ------------------------------------------------------------------ */

export interface GeoStatistics {
  featureCount: number;
  geometryCounts: Record<string, number>;
  totalPoints: number;
  totalDistance: number;
  totalArea: number;
  minElevation: number | null;
  maxElevation: number | null;
  elevationGain: number | null;
  elevationLoss: number | null;
  startTime: string | null;
  endTime: string | null;
  durationSeconds: number | null;
  avgSpeedMs: number | null;
  hasElevation: boolean;
  hasTimestamps: boolean;
}

/* ------------------------------------------------------------------ */
/*  Parse result (worker → main thread)                                */
/* ------------------------------------------------------------------ */

export interface GeoParseResult {
  dataset: GeoDataset;
  /** Raw text for the Raw Data tab (truncated for very large files). */
  rawText: string;
  /** Original filename. */
  filename: string;
  /** File size in bytes. */
  filesize: number;
  /** Whether parsing completed with warnings. */
  hasWarnings: boolean;
}

/* ------------------------------------------------------------------ */
/*  Limits                                                             */
/* ------------------------------------------------------------------ */

export const GEO_LIMITS = {
  maxFileSize: 100 * 1024 * 1024, // 100 MB
  maxFeatures: 100_000,
  maxCoordinatesPerGeometry: 500_000,
  maxArchiveEntries: 5_000,
  maxUncompressedArchiveSize: 500 * 1024 * 1024, // 500 MB
  maxCompressionRatio: 200,
  maxEmbeddedImageSize: 50 * 1024 * 1024, // 50 MB
  maxRawTextLength: 500_000,
  maxPropertyDepth: 20,
  maxPolygonVertices: 100_000,
} as const;
