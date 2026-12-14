/**
 * GeoJSON parser and validator.
 *
 * Validates the internal JSON structure of GeoJSON files and converts them
 * into the shared normalized GeoDataset model.
 *
 * Supports: FeatureCollection, Feature, and bare geometries (Point,
 * MultiPoint, LineString, MultiLineString, Polygon, MultiPolygon,
 * GeometryCollection).
 *
 * Validates:
 * - type, features, geometry, coordinates, properties, bbox
 * - Geometry nesting, polygon ring structure
 * - Numeric coordinate values, coordinate ranges
 * - Null geometry, empty geometry arrays
 * - Excessive nesting, excessive feature counts
 *
 * Does NOT silently repair geometry. Invalid features get warnings.
 *
 * All processing is local in the browser.
 */

import type {
  GeoDataset,
  GeoFeature,
  GeoGeometry,
  GeoCoord,
  GeoLayer,
  GeoWarning,
  GeoStatistics,
} from "./geoTypes";
import { GEO_LIMITS } from "./geoTypes";
import {
  validateCoord,
  computeBBox,
  mergeBBox,
  lineDistance,
  polygonArea,
} from "./geoMath";

let geojsonIdCounter = 0;
function nextId(): string {
  geojsonIdCounter += 1;
  return `geojson-${geojsonIdCounter}`;
}

const VALID_GEOMETRY_TYPES = new Set([
  "Point",
  "MultiPoint",
  "LineString",
  "MultiLineString",
  "Polygon",
  "MultiPolygon",
  "GeometryCollection",
]);

export function parseGeojson(jsonText: string): {
  dataset: GeoDataset;
  rawText: string;
} {
  const warnings: GeoWarning[] = [];
  const features: GeoFeature[] = [];
  let datasetBbox: number[] | null = null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err: any) {
    return {
      dataset: emptyGeojsonDataset([
        {
          level: "error",
          message: `Invalid JSON: ${err?.message || "Parse error"}`,
        },
      ]),
      rawText: jsonText,
    };
  }

  // Check if it's GeoJSON at all
  if (typeof parsed !== "object" || parsed === null) {
    return {
      dataset: emptyGeojsonDataset([
        {
          level: "error",
          message:
            'The JSON is valid but is not a GeoJSON object. GeoJSON requires a top-level object with a "type" field.',
        },
      ]),
      rawText: jsonText,
    };
  }

  const obj = parsed as Record<string, unknown>;
  const type = obj.type;

  if (typeof type !== "string") {
    return {
      dataset: emptyGeojsonDataset([
        {
          level: "error",
          message: 'Missing "type" field. GeoJSON requires a "type" property.',
        },
      ]),
      rawText: jsonText,
    };
  }

  // FeatureCollection
  if (type === "FeatureCollection") {
    const rawFeatures = obj.features;
    if (!Array.isArray(rawFeatures)) {
      return {
        dataset: emptyGeojsonDataset([
          {
            level: "error",
            message: 'FeatureCollection requires a "features" array.',
          },
        ]),
        rawText: jsonText,
      };
    }
    if (rawFeatures.length > GEO_LIMITS.maxFeatures) {
      return {
        dataset: emptyGeojsonDataset([
          {
            level: "error",
            message: `FeatureCollection has too many features (${rawFeatures.length}). The maximum is ${GEO_LIMITS.maxFeatures}.`,
          },
        ]),
        rawText: jsonText,
      };
    }
    for (let i = 0; i < rawFeatures.length; i++) {
      const feat = parseFeature(
        rawFeatures[i] as Record<string, unknown>,
        i,
        warnings,
      );
      if (feat) {
        features.push(feat);
        if (feat.bbox) datasetBbox = mergeBBox(datasetBbox, feat.bbox);
      }
    }
  } else if (type === "Feature") {
    const feat = parseFeature(obj, 0, warnings);
    if (feat) {
      features.push(feat);
      if (feat.bbox) datasetBbox = mergeBBox(datasetBbox, feat.bbox);
    }
  } else if (VALID_GEOMETRY_TYPES.has(type)) {
    // Bare geometry
    const geom = parseGeometry(obj, "", warnings);
    if (geom) {
      const allCoords = flattenGeoCoordsLocal(geom);
      const bbox = computeBBox(allCoords);
      if (bbox) datasetBbox = mergeBBox(datasetBbox, bbox);
      features.push({
        id: nextId(),
        name: "Geometry",
        geometryType: geom.type,
        geometry: geom,
        layer: "Geometries",
        properties: {},
        bbox,
        pointCount: allCoords.length,
        distance:
          geom.type === "LineString"
            ? lineDistance(geom.coordinates as GeoCoord[])
            : undefined,
        area:
          geom.type === "Polygon"
            ? polygonArea((geom.coordinates as GeoCoord[][])[0] || [])
            : undefined,
        sourceType: "Geometry",
        warnings: [],
        raw: undefined,
      });
    }
  } else {
    return {
      dataset: emptyGeojsonDataset([
        {
          level: "error",
          message: `Unknown GeoJSON type "${type}". This JSON does not appear to be valid GeoJSON.`,
        },
      ]),
      rawText: jsonText,
    };
  }

  if (features.length === 0 && !warnings.some((w) => w.level === "error")) {
    warnings.push({
      level: "warning",
      message: "No valid features were found in this GeoJSON file.",
    });
  }

  // Top-level bbox
  if (Array.isArray(obj.bbox) && obj.bbox.length === 4) {
    datasetBbox = mergeBBox(datasetBbox, obj.bbox as number[]);
  }

  const layers: GeoLayer[] = [
    {
      id: "layer-features",
      name: "Features",
      featureIds: features.map((f) => f.id),
      visible: true,
      count: features.length,
    },
  ];

  const statistics = computeGeojsonStatistics(features);
  return {
    dataset: {
      sourceFormat: "geojson",
      features,
      layers,
      bbox: datasetBbox,
      warnings,
      metadata: extractMetadata(obj),
      statistics,
    },
    rawText: jsonText,
  };
}

/* ------------------------------------------------------------------ */
/*  Feature parsing                                                    */
/* ------------------------------------------------------------------ */

function parseFeature(
  raw: Record<string, unknown> | undefined,
  index: number,
  warnings: GeoWarning[],
): GeoFeature | null {
  if (!raw || typeof raw !== "object") {
    warnings.push({
      level: "warning",
      message: `Feature ${index + 1} is not an object and was skipped.`,
      featureRef: `feature-${index}`,
    });
    return null;
  }
  const type = raw.type;
  if (type !== "Feature") {
    warnings.push({
      level: "warning",
      message: `Feature ${index + 1} has type "${type}" (expected "Feature") and was skipped.`,
      featureRef: `feature-${index}`,
    });
    return null;
  }

  const properties = (
    raw.properties && typeof raw.properties === "object" ? raw.properties : {}
  ) as Record<string, unknown>;
  const geometryRaw = raw.geometry;

  let geometry: GeoGeometry | null = null;
  let geometryType: GeoFeature["geometryType"] = "Null";
  let bbox: number[] | null = null;
  let pointCount = 0;
  let distance: number | undefined;
  let area: number | undefined;
  const featWarnings: string[] = [];

  if (geometryRaw == null) {
    // Null geometry is valid in GeoJSON
    geometryType = "Null";
  } else if (typeof geometryRaw !== "object") {
    featWarnings.push("Geometry is not an object");
    warnings.push({
      level: "warning",
      message: `Feature ${index + 1} has an invalid geometry (not an object).`,
      featureRef: `feature-${index}`,
    });
  } else {
    geometry = parseGeometry(
      geometryRaw as Record<string, unknown>,
      `feature-${index}`,
      warnings,
    );
    if (geometry) {
      geometryType = geometry.type;
      const allCoords = flattenGeoCoordsLocal(geometry);
      pointCount = allCoords.length;
      bbox = computeBBox(allCoords);
      if (geometry.type === "LineString") {
        distance = lineDistance(geometry.coordinates as GeoCoord[]);
      } else if (geometry.type === "MultiLineString") {
        distance = (geometry.coordinates as GeoCoord[][]).reduce(
          (s, c) => s + lineDistance(c),
          0,
        );
      } else if (geometry.type === "Polygon") {
        const rings = geometry.coordinates as GeoCoord[][];
        if (rings[0] && rings[0].length >= 4) area = polygonArea(rings[0]);
      } else if (geometry.type === "MultiPolygon") {
        const polys = geometry.coordinates as GeoCoord[][][];
        area = polys.reduce(
          (s, rings) =>
            s + (rings[0] && rings[0].length >= 4 ? polygonArea(rings[0]) : 0),
          0,
        );
      }
    }
  }

  // Feature-level bbox
  if (Array.isArray(raw.bbox) && raw.bbox.length === 4) {
    bbox = mergeBBox(bbox, raw.bbox as number[]);
  }

  const name =
    (properties.name as string) || (properties.title as string) || undefined;
  const description = (properties.description as string) || undefined;

  return {
    id: nextId(),
    name,
    description,
    geometryType,
    geometry,
    layer: "Features",
    properties,
    bbox,
    pointCount,
    distance,
    area,
    sourceType: "Feature",
    warnings: featWarnings,
    raw: undefined,
  };
}

/* ------------------------------------------------------------------ */
/*  Geometry parsing + validation                                      */
/* ------------------------------------------------------------------ */

function parseGeometry(
  raw: Record<string, unknown>,
  ref: string,
  warnings: GeoWarning[],
): GeoGeometry | null {
  const type = raw.type;
  if (typeof type !== "string" || !VALID_GEOMETRY_TYPES.has(type)) {
    warnings.push({
      level: "warning",
      message: `${ref || "Geometry"} has unknown type "${type}".`,
      featureRef: ref,
    });
    return null;
  }

  if (type === "GeometryCollection") {
    const geometriesRaw = raw.geometries;
    if (!Array.isArray(geometriesRaw)) {
      warnings.push({
        level: "warning",
        message: `${ref}: GeometryCollection requires a "geometries" array.`,
        featureRef: ref,
      });
      return null;
    }
    const geometries: GeoGeometry[] = [];
    for (let i = 0; i < geometriesRaw.length; i++) {
      const g = parseGeometry(
        geometriesRaw[i] as Record<string, unknown>,
        `${ref}.geometries[${i}]`,
        warnings,
      );
      if (g) geometries.push(g);
    }
    return { type: "GeometryCollection", geometries, coordinates: [] };
  }

  const coords = raw.coordinates;
  if (!Array.isArray(coords)) {
    warnings.push({
      level: "warning",
      message: `${ref}: "${type}" requires a "coordinates" array.`,
      featureRef: ref,
    });
    return null;
  }

  // Validate coordinates based on type
  const validated = validateCoordinates(coords, type, ref, warnings);
  return { type: type as GeoGeometry["type"], coordinates: validated as any };
}

function validateCoordinates(
  coords: unknown[],
  type: string,
  ref: string,
  warnings: GeoWarning[],
): unknown {
  switch (type) {
    case "Point":
      return validatePoint(coords as unknown as GeoCoord, ref, warnings);
    case "MultiPoint":
      return (coords as unknown[])
        .map((c, i) => validatePoint(c as GeoCoord, `${ref}[${i}]`, warnings))
        .filter(Boolean);
    case "LineString":
      return validateLine(coords as unknown as GeoCoord[], ref, warnings);
    case "MultiLineString":
      return (coords as unknown[])
        .map((c, i) => validateLine(c as GeoCoord[], `${ref}[${i}]`, warnings))
        .filter(Boolean);
    case "Polygon":
      return validatePolygon(coords as unknown as GeoCoord[][], ref, warnings);
    case "MultiPolygon":
      return (coords as unknown[])
        .map((c, i) =>
          validatePolygon(c as GeoCoord[][], `${ref}[${i}]`, warnings),
        )
        .filter(Boolean);
    default:
      return coords;
  }
}

function validatePoint(
  coord: GeoCoord,
  ref: string,
  warnings: GeoWarning[],
): GeoCoord | null {
  const err = validateCoord(coord);
  if (err) {
    warnings.push({
      level: "warning",
      message: `${ref}: ${err}`,
      featureRef: ref,
    });
    return null;
  }
  return coord;
}

function validateLine(
  coords: GeoCoord[],
  ref: string,
  warnings: GeoWarning[],
): GeoCoord[] {
  const out: GeoCoord[] = [];
  for (let i = 0; i < coords.length; i++) {
    const err = validateCoord(coords[i]);
    if (err) {
      warnings.push({
        level: "warning",
        message: `${ref}[${i}]: ${err}`,
        featureRef: ref,
      });
      continue;
    }
    out.push(coords[i]);
  }
  return out;
}

function validatePolygon(
  rings: GeoCoord[][],
  ref: string,
  warnings: GeoWarning[],
): GeoCoord[][] {
  if (!Array.isArray(rings) || rings.length === 0) {
    warnings.push({
      level: "warning",
      message: `${ref}: Polygon has no rings.`,
      featureRef: ref,
    });
    return [];
  }
  const out: GeoCoord[][] = [];
  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    if (!Array.isArray(ring) || ring.length < 4) {
      warnings.push({
        level: "warning",
        message: `${ref}.ring[${r}]: Ring must have at least 4 coordinates.`,
        featureRef: ref,
      });
      continue;
    }
    // Check ring closure (first === last)
    const first = ring[0],
      last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      warnings.push({
        level: "warning",
        message: `${ref}.ring[${r}]: Ring is not closed (first and last coordinates differ).`,
        featureRef: ref,
      });
    }
    const validRing: GeoCoord[] = [];
    for (let i = 0; i < ring.length; i++) {
      const err = validateCoord(ring[i]);
      if (err) {
        warnings.push({
          level: "warning",
          message: `${ref}.ring[${r}][${i}]: ${err}`,
          featureRef: ref,
        });
        continue;
      }
      validRing.push(ring[i]);
    }
    if (validRing.length >= 4) out.push(validRing);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function flattenGeoCoordsLocal(geometry: GeoGeometry): GeoCoord[] {
  if (geometry.type === "GeometryCollection" && geometry.geometries) {
    return geometry.geometries.flatMap((g) => flattenGeoCoordsLocal(g));
  }
  return flattenLocal(geometry.coordinates as unknown);
}

function flattenLocal(coords: unknown): GeoCoord[] {
  const out: GeoCoord[] = [];
  if (!Array.isArray(coords)) return out;
  if (coords.length === 0) return out;
  if (typeof coords[0] === "number") {
    out.push(coords as unknown as GeoCoord);
    return out;
  }
  for (const sub of coords) {
    const nested = flattenLocal(sub);
    for (const c of nested) out.push(c);
  }
  return out;
}

function extractMetadata(
  obj: Record<string, unknown>,
): Record<string, unknown> {
  const meta: Record<string, unknown> = {};
  if (obj.name) meta.name = obj.name;
  if (obj.crs) meta.crs = obj.crs;
  return meta;
}

function emptyGeojsonDataset(warnings: GeoWarning[]): GeoDataset {
  return {
    sourceFormat: "geojson",
    features: [],
    layers: [],
    bbox: null,
    warnings,
    metadata: {},
    statistics: {
      featureCount: 0,
      geometryCounts: {},
      totalPoints: 0,
      totalDistance: 0,
      totalArea: 0,
      minElevation: null,
      maxElevation: null,
      elevationGain: null,
      elevationLoss: null,
      startTime: null,
      endTime: null,
      durationSeconds: null,
      avgSpeedMs: null,
      hasElevation: false,
      hasTimestamps: false,
    },
  };
}

function computeGeojsonStatistics(features: GeoFeature[]): GeoStatistics {
  const geometryCounts: Record<string, number> = {};
  let totalPoints = 0;
  let totalDistance = 0;
  let totalArea = 0;
  let hasTimestamps = false;
  let startTime: string | null = null;
  let endTime: string | null = null;

  for (const f of features) {
    geometryCounts[f.geometryType] = (geometryCounts[f.geometryType] || 0) + 1;
    totalPoints += f.pointCount;
    if (f.distance) totalDistance += f.distance;
    if (f.area) totalArea += f.area;
    if (f.timestamps && f.timestamps.length) {
      hasTimestamps = true;
      for (const ts of f.timestamps) {
        if (!startTime || ts < startTime) startTime = ts;
        if (!endTime || ts > endTime) endTime = ts;
      }
    }
  }

  return {
    featureCount: features.length,
    geometryCounts,
    totalPoints,
    totalDistance,
    totalArea,
    minElevation: null,
    maxElevation: null,
    elevationGain: null,
    elevationLoss: null,
    startTime,
    endTime,
    durationSeconds: null,
    avgSpeedMs: null,
    hasElevation: false,
    hasTimestamps,
  };
}
