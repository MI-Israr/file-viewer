/**
 * KML (Keyhole Markup Language) parser.
 *
 * Parses KML XML into the shared normalized GeoDataset model.
 * Supports: Document, Folder hierarchy, Placemarks (Point, LineString, Polygon,
 * MultiGeometry), ExtendedData, Styles, TimeStamp/TimeSpan.
 *
 * Security:
 * - Safe XML parsing (no XXE, no DTD, no external entities).
 * - NetworkLink URLs are NOT fetched — blocked with a warning.
 * - External icon URLs are NOT loaded — blocked with a warning.
 * - GroundOverlay remote images are NOT loaded.
 * - All text content treated as untrusted.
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
  GeoStyle,
} from "./geoTypes";
import {
  parseXmlSafe,
  getText,
  getChildren,
  parseNumber,
  parseTimestamp,
  stripHtml,
} from "./xmlUtils";
import {
  validateCoord,
  computeBBox,
  mergeBBox,
  lineDistance,
  polygonArea,
  countGeometryPoints,
} from "./geoMath";

let kmlIdCounter = 0;
function nextId(prefix: string): string {
  kmlIdCounter += 1;
  return `${prefix}-${kmlIdCounter}`;
}

export function parseKml(
  xmlText: string,
  options?: { embeddedResources?: Map<string, string> },
): { dataset: GeoDataset; rawText: string } {
  const warnings: GeoWarning[] = [];
  const features: GeoFeature[] = [];
  const layers: GeoLayer[] = [];
  let datasetBbox: number[] | null = null;
  const embedded = options?.embeddedResources;

  const result = parseXmlSafe(xmlText);
  if (!result.ok || !result.doc) {
    return {
      dataset: emptyKmlDataset(
        warnings.concat([
          { level: "error", message: result.error || "Invalid KML XML" },
        ]),
      ),
      rawText: xmlText,
    };
  }

  const doc = result.doc;
  const kmlRoot = doc.getElementsByTagName("kml")[0];
  if (!kmlRoot) {
    warnings.push({
      level: "error",
      message: "No <kml> root element found. This is not a valid KML file.",
    });
    return { dataset: emptyKmlDataset(warnings), rawText: xmlText };
  }

  // Metadata from Document
  const metadata: Record<string, unknown> = {};
  const docEl = kmlRoot.getElementsByTagName("Document")[0];
  if (docEl) {
    const name = getText(docEl, "name");
    const desc = getText(docEl, "description");
    if (name) metadata.name = name;
    if (desc) metadata.description = desc;
  }

  // Collect style map
  const styleMap = collectStyles(kmlRoot, embedded, warnings);

  // Parse Document / Folder hierarchy
  const rootLayer = parseContainer(
    docEl || kmlRoot,
    "",
    styleMap,
    warnings,
    features,
    embedded,
  );
  if (rootLayer) layers.push(rootLayer);

  // Also parse top-level Placemarks directly under <kml>
  const topLevelPlacemarks = getChildren(kmlRoot, "Placemark");
  if (topLevelPlacemarks.length) {
    const layerIds: string[] = [];
    for (const pm of topLevelPlacemarks) {
      const feat = parsePlacemark(
        pm,
        "",
        "Top-level",
        styleMap,
        warnings,
        embedded,
      );
      if (feat) {
        features.push(feat);
        layerIds.push(feat.id);
        if (feat.bbox) datasetBbox = mergeBBox(datasetBbox, feat.bbox);
      }
    }
    if (layerIds.length) {
      layers.push({
        id: "layer-toplevel",
        name: "Placemarks",
        featureIds: layerIds,
        visible: true,
        count: layerIds.length,
      });
    }
  }

  // Compute dataset bbox from features
  for (const f of features) {
    if (f.bbox) datasetBbox = mergeBBox(datasetBbox, f.bbox);
  }

  if (features.length === 0) {
    warnings.push({
      level: "warning",
      message: "No placemarks or geometries were found in this KML file.",
    });
  }

  const statistics = computeKmlStatistics(features);
  return {
    dataset: {
      sourceFormat: "kml",
      features,
      layers,
      bbox: datasetBbox,
      warnings,
      metadata,
      statistics,
    },
    rawText: xmlText,
  };
}

/* ------------------------------------------------------------------ */
/*  Style collection                                                   */
/* ------------------------------------------------------------------ */

interface KmlStyle {
  id: string;
  iconUrl?: string;
  iconScale?: number;
  color?: string;
  width?: number;
  fillColor?: string;
  fillOpacity?: number;
  lineColor?: string;
  lineOpacity?: number;
  labelColor?: string;
}

function collectStyles(
  root: Element,
  embedded: Map<string, string> | undefined,
  warnings: GeoWarning[],
): Map<string, KmlStyle> {
  const styles = new Map<string, KmlStyle>();

  // <Style> elements
  const styleEls = root.getElementsByTagName("Style");
  for (const styleEl of Array.from(styleEls)) {
    const id = styleEl.getAttribute("id") || "";
    if (!id) continue;
    const style = parseStyleElement(styleEl, embedded, warnings);
    style.id = id;
    styles.set(id, style);
  }

  // <StyleMap> elements
  const styleMapEls = root.getElementsByTagName("StyleMap");
  for (const smEl of Array.from(styleMapEls)) {
    const id = smEl.getAttribute("id") || "";
    if (!id) continue;
    // Find the "normal" pair
    const pairs = getChildren(smEl, "Pair");
    for (const pair of pairs) {
      const key = getText(pair, "key");
      if (key === "normal") {
        const styleUrl = getText(pair, "styleUrl");
        if (styleUrl) {
          const ref = styleUrl.replace(/^#/, "");
          const resolved = styles.get(ref);
          if (resolved) {
            styles.set(id, { ...resolved, id });
          }
        }
      }
    }
  }

  return styles;
}

function parseStyleElement(
  styleEl: Element,
  embedded: Map<string, string> | undefined,
  warnings: GeoWarning[],
): KmlStyle {
  const style: KmlStyle = { id: "" };

  const iconStyle = styleEl.getElementsByTagName("IconStyle")[0];
  if (iconStyle) {
    const iconEl = iconStyle.getElementsByTagName("Icon")[0];
    const href = iconEl ? getText(iconEl, "href") : undefined;
    if (href) {
      const resolved = resolveIconUrl(href, embedded, warnings);
      if (resolved) style.iconUrl = resolved;
    }
    const scale = parseNumber(getText(iconStyle, "scale"));
    if (scale != null) style.iconScale = scale;
    const color = getText(iconStyle, "color");
    if (color) style.color = kmlColorToRgba(color);
  }

  const lineStyle = styleEl.getElementsByTagName("LineStyle")[0];
  if (lineStyle) {
    const color = getText(lineStyle, "color");
    if (color) {
      style.lineColor = kmlColorToRgba(color, true);
      style.lineOpacity = parseInt(color.substring(0, 2), 16) / 255;
    }
    const width = parseNumber(getText(lineStyle, "width"));
    if (width != null) style.width = width;
  }

  const polyStyle = styleEl.getElementsByTagName("PolyStyle")[0];
  if (polyStyle) {
    const color = getText(polyStyle, "color");
    if (color) {
      style.fillColor = kmlColorToRgba(color, true);
      style.fillOpacity = parseInt(color.substring(0, 2), 16) / 255;
    }
  }

  return style;
}

function resolveIconUrl(
  href: string,
  embedded: Map<string, string> | undefined,
  warnings: GeoWarning[],
): string | undefined {
  // Block remote URLs
  if (/^https?:\/\//i.test(href)) {
    warnings.push({
      level: "warning",
      message: `External icon "${href}" was blocked to protect your privacy.`,
    });
    return undefined;
  }
  if (embedded) {
    const normalized = normalizeArchivePath(href);
    const blobUrl = embedded.get(normalized);
    if (blobUrl) return blobUrl;
  }
  if (!href.startsWith("data:")) {
    warnings.push({
      level: "warning",
      message: `Icon reference "${href}" could not be resolved and was blocked.`,
    });
    return undefined;
  }
  if (!/^data:image\//i.test(href)) {
    warnings.push({
      level: "warning",
      message: `Non-image data URL in icon was blocked.`,
    });
    return undefined;
  }
  return href;
}
function kmlColorToRgba(abgr: string, lineMode = false): string {
  if (!abgr || abgr.length < 8) return lineMode ? "#ffffff" : "#ff0000";
  const a = parseInt(abgr.substring(0, 2), 16) / 255;
  const b = parseInt(abgr.substring(2, 4), 16);
  const g = parseInt(abgr.substring(4, 6), 16);
  const r = parseInt(abgr.substring(6, 8), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/* ------------------------------------------------------------------ */
/*  Container (Document / Folder) parsing                              */
/* ------------------------------------------------------------------ */

function parseContainer(
  container: Element,
  parentPath: string,
  styleMap: Map<string, KmlStyle>,
  warnings: GeoWarning[],
  features: GeoFeature[],
  embedded: Map<string, string> | undefined,
): GeoLayer | null {
  const name = getText(container, "name") || container.tagName;
  const path = parentPath ? `${parentPath} / ${name}` : name;
  const featureIds: string[] = [];

  // Parse child Folders
  const folders = getChildren(container, "Folder");
  for (const folder of folders) {
    const subLayer = parseContainer(
      folder,
      path,
      styleMap,
      warnings,
      features,
      embedded,
    );
    if (subLayer) {
    }
  }

  const docs = getChildren(container, "Document");
  for (const d of docs) {
    parseContainer(d, path, styleMap, warnings, features, embedded);
  }

  // Parse Placemarks in this container
  const placemarks = getChildren(container, "Placemark");
  for (const pm of placemarks) {
    const feat = parsePlacemark(pm, path, name, styleMap, warnings, embedded);
    if (feat) {
      features.push(feat);
      featureIds.push(feat.id);
    }
  }

  if (!featureIds.length && !folders.length && !docs.length) return null;
  return {
    id: nextId("layer"),
    name,
    path,
    featureIds,
    visible: true,
    count: featureIds.length,
  };
}

/* ------------------------------------------------------------------ */
/*  Placemark parsing                                                  */
/* ------------------------------------------------------------------ */

function parsePlacemark(
  pm: Element,
  folderPath: string,
  layerName: string,
  styleMap: Map<string, KmlStyle>,
  warnings: GeoWarning[],
  embedded: Map<string, string> | undefined,
): GeoFeature | null {
  const name = getText(pm, "name");
  const description = getText(pm, "description");
  // Strip HTML from description for safe display
  const safeDesc = description ? stripHtml(description) : undefined;

  // Style resolution
  let style: GeoStyle | undefined;
  const styleUrl = getText(pm, "styleUrl");
  const inlineStyle = pm.getElementsByTagName("Style")[0];
  let kmlStyle: KmlStyle | undefined;
  if (styleUrl) {
    kmlStyle = styleMap.get(styleUrl.replace(/^#/, ""));
  }
  if (inlineStyle) {
    kmlStyle = {
      ...kmlStyle,
      ...parseStyleElement(inlineStyle, embedded, warnings),
    };
  }
  if (kmlStyle) {
    style = {};
    if (kmlStyle.iconUrl) style.iconUrl = kmlStyle.iconUrl;
    if (kmlStyle.iconScale) style.iconScale = kmlStyle.iconScale;
    if (kmlStyle.lineColor) style.stroke = kmlStyle.lineColor;
    if (kmlStyle.lineOpacity != null)
      style.strokeOpacity = kmlStyle.lineOpacity;
    if (kmlStyle.width != null) style.strokeWidth = kmlStyle.width;
    if (kmlStyle.fillColor) style.fill = kmlStyle.fillColor;
    if (kmlStyle.fillOpacity != null) style.fillOpacity = kmlStyle.fillOpacity;
  }

  // ExtendedData
  const props: Record<string, unknown> = {};
  const extData = pm.getElementsByTagName("ExtendedData")[0];
  if (extData) {
    const dataEls = extData.getElementsByTagName("Data");
    for (const dataEl of Array.from(dataEls)) {
      const dName = dataEl.getAttribute("name");
      const dValue = getText(dataEl, "value");
      if (dName && dValue != null) props[dName] = dValue;
    }
    const simpleDataEls = extData.getElementsByTagName("SimpleData");
    for (const sdEl of Array.from(simpleDataEls)) {
      const dName = sdEl.getAttribute("name");
      const dValue = sdEl.textContent;
      if (dName && dValue) props[dName] = dValue;
    }
  }

  // Time metadata
  const timestamps: string[] = [];
  const timeStamp = getText(pm, "TimeStamp");
  if (timeStamp) {
    const ts = parseTimestamp(timeStamp);
    if (ts) timestamps.push(ts);
  }
  const timeSpan = pm.getElementsByTagName("TimeSpan")[0];
  if (timeSpan) {
    const begin = parseTimestamp(getText(timeSpan, "begin"));
    const end = parseTimestamp(getText(timeSpan, "end"));
    if (begin) timestamps.push(begin);
    if (end) timestamps.push(end);
  }

  // Geometry — check for MultiGeometry first, then individual geometry types
  const multiGeo = pm.getElementsByTagName("MultiGeometry")[0];
  if (multiGeo) {
    const geometries: GeoGeometry[] = [];
    const subFeatures: GeoFeature[] = [];
    // Parse Point, LineString, Polygon children
    const points = multiGeo.getElementsByTagName("Point");
    const lines = multiGeo.getElementsByTagName("LineString");
    const polys = multiGeo.getElementsByTagName("Polygon");

    if (points.length > 1) {
      const coords: GeoCoord[] = [];
      for (const pt of Array.from(points)) {
        const c = parsePoint(pt, warnings);
        if (c) coords.push(c);
      }
      if (coords.length) {
        geometries.push({ type: "MultiPoint", coordinates: coords as any });
      }
    } else if (points.length === 1) {
      const c = parsePoint(points[0], warnings);
      if (c) geometries.push({ type: "Point", coordinates: c as any });
    }
    if (lines.length) {
      const lineCoords: GeoCoord[][] = [];
      for (const ln of Array.from(lines)) {
        const c = parseLineString(ln, warnings);
        if (c && c.length) lineCoords.push(c);
      }
      if (lineCoords.length === 1) {
        geometries.push({ type: "LineString", coordinates: lineCoords[0] });
      } else if (lineCoords.length > 1) {
        geometries.push({ type: "MultiLineString", coordinates: lineCoords });
      }
    }
    if (polys.length) {
      const polyRings: GeoCoord[][][] = [];
      for (const poly of Array.from(polys)) {
        const rings = parsePolygon(poly, warnings);
        if (rings) polyRings.push(rings);
      }
      if (polyRings.length === 1) {
        geometries.push({ type: "Polygon", coordinates: polyRings[0] });
      } else if (polyRings.length > 1) {
        geometries.push({ type: "MultiPolygon", coordinates: polyRings });
      }
    }

    if (!geometries.length) {
      warnings.push({
        level: "warning",
        message: `Placemark "${name || "unnamed"}" has a MultiGeometry with no valid geometries.`,
      });
      return null;
    }

    const geometry: GeoGeometry = {
      type: "GeometryCollection",
      geometries,
      coordinates: [],
    };
    const allCoords = geometries.flatMap((g) => flattenGeoCoordsLocal(g));
    const bbox = computeBBox(allCoords);
    const pointCount = allCoords.length;
    const distance = geometries.reduce((sum, g) => {
      if (g.type === "LineString")
        return sum + lineDistance(g.coordinates as GeoCoord[]);
      if (g.type === "MultiLineString")
        return (
          sum +
          (g.coordinates as GeoCoord[][]).reduce(
            (s, c) => s + lineDistance(c),
            0,
          )
        );
      return sum;
    }, 0);
    return {
      id: nextId("pm"),
      name,
      description: safeDesc,
      geometryType: "GeometryCollection",
      geometry,
      layer: layerName,
      folderPath,
      properties: props,
      style,
      timestamps: timestamps.length ? timestamps : undefined,
      bbox,
      pointCount,
      distance: distance > 0 ? distance : undefined,
      sourceType: "Placemark",
      warnings: [],
      raw: undefined,
    };
  }

  // Single geometry
  const pointEl = pm.getElementsByTagName("Point")[0];
  const lineEl = pm.getElementsByTagName("LineString")[0];
  const polyEl = pm.getElementsByTagName("Polygon")[0];

  let geometry: GeoGeometry | null = null;
  let geometryType: GeoFeature["geometryType"] = "Null";
  let distance: number | undefined;
  let area: number | undefined;

  if (pointEl) {
    const coord = parsePoint(pointEl, warnings);
    if (coord) {
      geometry = { type: "Point", coordinates: coord as any };
      geometryType = "Point";
    }
  } else if (lineEl) {
    const coords = parseLineString(lineEl, warnings);
    if (coords && coords.length) {
      geometry = { type: "LineString", coordinates: coords as any };
      geometryType = "LineString";
      distance = lineDistance(coords);
    }
  } else if (polyEl) {
    const rings = parsePolygon(polyEl, warnings);
    if (rings) {
      geometry = { type: "Polygon", coordinates: rings };
      geometryType = "Polygon";
      if (rings[0] && rings[0].length >= 4) {
        area = polygonArea(rings[0]);
      }
    }
  }

  // Check for NetworkLink — block
  const networkLink = pm.getElementsByTagName("NetworkLink")[0];
  if (networkLink) {
    const hrefEl = networkLink.getElementsByTagName("href")[0];
    const href = (hrefEl ? getText(hrefEl, "href") : undefined) || "unknown";
    warnings.push({
      level: "warning",
      message: `NetworkLink to "${href}" was blocked. Remote KML resources are not loaded.`,
    });
    if (!geometry) {
      return null;
    }
  }

  if (!geometry) {
    warnings.push({
      level: "warning",
      message: `Placemark "${name || "unnamed"}" has no supported geometry and was skipped.`,
    });
    return null;
  }

  const allCoords = flattenGeoCoordsLocal(geometry);
  const bbox = computeBBox(allCoords);
  return {
    id: nextId("pm"),
    name,
    description: safeDesc,
    geometryType,
    geometry,
    layer: layerName,
    folderPath,
    properties: props,
    style,
    timestamps: timestamps.length ? timestamps : undefined,
    bbox,
    pointCount: allCoords.length,
    distance,
    area,
    sourceType: "Placemark",
    warnings: [],
    raw: undefined,
  };
}

/* ------------------------------------------------------------------ */
/*  Geometry parsing                                                   */
/* ------------------------------------------------------------------ */

function parsePoint(el: Element, warnings: GeoWarning[]): GeoCoord | null {
  const coordsText = getText(el, "coordinates");
  if (!coordsText) return null;
  const parts = coordsText.trim().split(/[,\s]+/);
  const lon = parseNumber(parts[0]);
  const lat = parseNumber(parts[1]);
  const ele = parts.length > 2 ? parseNumber(parts[2]) : undefined;
  if (lon == null || lat == null) return null;
  const coord: GeoCoord = ele != null ? [lon, lat, ele] : [lon, lat];
  const err = validateCoord(coord);
  if (err) {
    warnings.push({
      level: "warning",
      message: `Point coordinate skipped: ${err}`,
    });
    return null;
  }
  return coord;
}

function parseLineString(
  el: Element,
  warnings: GeoWarning[],
): GeoCoord[] | null {
  const coordsText = getText(el, "coordinates");
  if (!coordsText) return null;
  const coords: GeoCoord[] = [];
  const tuples = coordsText.trim().split(/\s+/);
  for (let i = 0; i < tuples.length; i++) {
    const parts = tuples[i].split(",");
    const lon = parseNumber(parts[0]);
    const lat = parseNumber(parts[1]);
    const ele = parts.length > 2 ? parseNumber(parts[2]) : undefined;
    if (lon == null || lat == null) continue;
    const coord: GeoCoord = ele != null ? [lon, lat, ele] : [lon, lat];
    const err = validateCoord(coord);
    if (err) {
      warnings.push({
        level: "warning",
        message: `LineString point ${i + 1} skipped: ${err}`,
      });
      continue;
    }
    coords.push(coord);
  }
  return coords.length ? coords : null;
}

function parsePolygon(
  el: Element,
  warnings: GeoWarning[],
): GeoCoord[][] | null {
  const outerBoundary = el.getElementsByTagName("outerBoundaryIs")[0];
  if (!outerBoundary) return null;
  const linearRing = outerBoundary.getElementsByTagName("LinearRing")[0];
  if (!linearRing) return null;
  const coordsText = getText(linearRing, "coordinates");
  if (!coordsText) return null;
  const outer: GeoCoord[] = [];
  const tuples = coordsText.trim().split(/\s+/);
  for (let i = 0; i < tuples.length; i++) {
    const parts = tuples[i].split(",");
    const lon = parseNumber(parts[0]);
    const lat = parseNumber(parts[1]);
    if (lon == null || lat == null) continue;
    const coord: GeoCoord = [lon, lat];
    const err = validateCoord(coord);
    if (err) {
      warnings.push({
        level: "warning",
        message: `Polygon vertex ${i + 1} skipped: ${err}`,
      });
      continue;
    }
    outer.push(coord);
  }
  if (outer.length < 4) {
    warnings.push({
      level: "warning",
      message: "Polygon has fewer than 4 vertices and was skipped.",
    });
    return null;
  }
  // Inner rings
  const rings: GeoCoord[][] = [outer];
  const innerBoundaries = el.getElementsByTagName("innerBoundaryIs");
  for (const ib of Array.from(innerBoundaries)) {
    const ring = ib.getElementsByTagName("LinearRing")[0];
    if (!ring) continue;
    const innerCoordsText = getText(ring, "coordinates");
    if (!innerCoordsText) continue;
    const inner: GeoCoord[] = [];
    const innerTuples = innerCoordsText.trim().split(/\s+/);
    for (const t of innerTuples) {
      const parts = t.split(",");
      const lon = parseNumber(parts[0]);
      const lat = parseNumber(parts[1]);
      if (lon == null || lat == null) continue;
      const coord: GeoCoord = [lon, lat];
      const err = validateCoord(coord);
      if (err) continue;
      inner.push(coord);
    }
    if (inner.length >= 4) rings.push(inner);
  }
  return rings;
}

function flattenGeoCoordsLocal(geometry: GeoGeometry): GeoCoord[] {
  if (geometry.type === "GeometryCollection" && geometry.geometries) {
    return geometry.geometries.flatMap((g) => flattenGeoCoordsLocal(g));
  }
  const coords = geometry.coordinates as unknown;
  return flattenLocal(coords);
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

function normalizeArchivePath(p: string): string {
  return p
    .replace(/^\.?\//, "")
    .replace(/\\/g, "/")
    .toLowerCase();
}

/* ------------------------------------------------------------------ */
/*  Statistics                                                         */
/* ------------------------------------------------------------------ */

function emptyKmlDataset(warnings: GeoWarning[]): GeoDataset {
  return {
    sourceFormat: "kml",
    features: [],
    layers: [],
    bbox: null,
    warnings,
    metadata: {},
    statistics: emptyStatistics(),
  };
}

function emptyStatistics(): GeoStatistics {
  return {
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
  };
}

function computeKmlStatistics(features: GeoFeature[]): GeoStatistics {
  const geometryCounts: Record<string, number> = {};
  let totalPoints = 0;
  let totalDistance = 0;
  let totalArea = 0;
  let startTime: string | null = null;
  let endTime: string | null = null;
  let hasTimestamps = false;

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
