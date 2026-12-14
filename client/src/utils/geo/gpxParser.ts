/**
 * GPX (GPS Exchange Format) parser.
 *
 * Parses GPX XML into the shared normalized GeoDataset model.
 * Supports: tracks (trk/trkseg/trkpt), routes (rte/rtept), waypoints (wpt),
 * metadata, elevation, timestamps, and vendor extensions (preserved raw).
 *
 * Security: uses safe XML parsing (no XXE, no DTD, no external entities).
 * All processing is local in the browser.
 */

import type {
  GeoDataset,
  GeoFeature,
  GeoGeometry,
  GeoLayer,
  GeoWarning,
  GeoStatistics,
  GeoCoord,
} from "./geoTypes";
import {
  parseXmlSafe,
  getText,
  getChildren,
  getDescendants,
  parseNumber,
  parseTimestamp,
} from "./xmlUtils";
import {
  validateCoord,
  computeBBox,
  mergeBBox,
  lineDistance,
  countGeometryPoints,
  computeElevationStats,
} from "./geoMath";

let gpxIdCounter = 0;
function nextId(prefix: string): string {
  gpxIdCounter += 1;
  return `${prefix}-${gpxIdCounter}`;
}

export function parseGpx(xmlText: string): {
  dataset: GeoDataset;
  rawText: string;
} {
  const warnings: GeoWarning[] = [];
  const features: GeoFeature[] = [];
  const layers: GeoLayer[] = [];
  let datasetBbox: number[] | null = null;

  const result = parseXmlSafe(xmlText);
  if (!result.ok || !result.doc) {
    return {
      dataset: emptyGpxDataset(
        warnings.concat([
          { level: "error", message: result.error || "Invalid GPX XML" },
        ]),
      ),
      rawText: xmlText,
    };
  }

  const doc = result.doc;
  const gpxRoot = doc.getElementsByTagName("gpx")[0];
  if (!gpxRoot) {
    warnings.push({
      level: "error",
      message: "No <gpx> root element found. This is not a valid GPX file.",
    });
    return { dataset: emptyGpxDataset(warnings), rawText: xmlText };
  }

  // Metadata
  const metadata: Record<string, unknown> = {};
  const metaEl = gpxRoot.getElementsByTagName("metadata")[0];
  if (metaEl) {
    const name = getText(metaEl, "name");
    const desc = getText(metaEl, "desc");
    const time = getText(metaEl, "time");
    const authorEl = metaEl.getElementsByTagName("author")[0];
    const authorName = authorEl ? getText(authorEl, "name") : undefined;
    if (name) metadata.name = name;
    if (desc) metadata.description = desc;
    if (time) metadata.time = parseTimestamp(time);
    if (authorName) metadata.author = authorName;
  }
  // GPX version / creator
  const version = gpxRoot.getAttribute("version");
  const creator = gpxRoot.getAttribute("creator");
  if (version) metadata.version = version;
  if (creator) metadata.creator = creator;

  /* ── Waypoints (wpt) ── */
  const wptLayerIds: string[] = [];
  const wptEls = getDescendants(gpxRoot, "wpt");
  for (let i = 0; i < wptEls.length; i++) {
    const wpt = wptEls[i];
    const lat = parseNumber(wpt.getAttribute("lat"));
    const lon = parseNumber(wpt.getAttribute("lon"));
    if (lat == null || lon == null) {
      warnings.push({
        level: "warning",
        message: `Waypoint ${i + 1} is missing lat/lon attributes and was skipped.`,
        featureRef: `wpt-${i}`,
      });
      continue;
    }
    const coord: GeoCoord = [lon, lat];
    const coordErr = validateCoord(coord);
    if (coordErr) {
      warnings.push({
        level: "warning",
        message: `Waypoint ${i + 1}: ${coordErr}`,
        featureRef: `wpt-${i}`,
      });
      continue;
    }
    const name = getText(wpt, "name");
    const desc = getText(wpt, "desc");
    const cmt = getText(wpt, "cmt");
    const sym = getText(wpt, "sym");
    const type = getText(wpt, "type");
    const ele = parseNumber(getText(wpt, "ele"));
    const time = parseTimestamp(getText(wpt, "time"));
    const props: Record<string, unknown> = {};
    if (name) props.name = name;
    if (desc) props.description = desc;
    if (cmt) props.comment = cmt;
    if (sym) props.symbol = sym;
    if (type) props.type = type;
    if (ele != null) props.elevation = ele;
    if (time) props.time = time;

    // Preserve extensions raw
    const extEl = wpt.getElementsByTagName("extensions")[0];
    if (extEl) {
      props.extensions = extEl.innerHTML;
    }

    const geometry: GeoGeometry = { type: "Point", coordinates: coord as any };
    const bbox = computeBBox([coord]);
    datasetBbox = mergeBBox(datasetBbox, bbox);
    const id = nextId("wpt");
    wptLayerIds.push(id);
    features.push({
      id,
      name,
      description: desc,
      geometryType: "Waypoint",
      geometry,
      layer: "Waypoints",
      properties: props,
      elevations: ele != null ? [ele] : undefined,
      timestamps: time ? [time] : undefined,
      bbox,
      pointCount: 1,
      sourceType: "wpt",
      warnings: [],
      raw: undefined,
    });
  }
  if (wptLayerIds.length) {
    layers.push({
      id: "layer-wpt",
      name: "Waypoints",
      featureIds: wptLayerIds,
      visible: true,
      count: wptLayerIds.length,
    });
  }

  /* ── Routes (rte) ── */
  const rteLayerIds: string[] = [];
  const rteEls = getDescendants(gpxRoot, "rte");
  for (let i = 0; i < rteEls.length; i++) {
    const rte = rteEls[i];
    const name = getText(rte, "name");
    const desc = getText(rte, "desc");
    const cmt = getText(rte, "cmt");
    const number = parseNumber(getText(rte, "number"));
    const rteptEls = getChildren(rte, "rtept");
    const coords: GeoCoord[] = [];
    const elevations: number[] = [];
    const timestamps: string[] = [];
    const ptWarnings: string[] = [];
    for (let j = 0; j < rteptEls.length; j++) {
      const pt = rteptEls[j];
      const lat = parseNumber(pt.getAttribute("lat"));
      const lon = parseNumber(pt.getAttribute("lon"));
      if (lat == null || lon == null) {
        ptWarnings.push(`Route point ${j + 1} missing lat/lon`);
        continue;
      }
      const coord: GeoCoord = [lon, lat];
      const err = validateCoord(coord);
      if (err) {
        ptWarnings.push(`Route point ${j + 1}: ${err}`);
        continue;
      }
      coords.push(coord);
      const ele = parseNumber(getText(pt, "ele"));
      if (ele != null) elevations.push(ele);
      const time = parseTimestamp(getText(pt, "time"));
      if (time) timestamps.push(time);
    }
    if (!coords.length) {
      warnings.push({
        level: "warning",
        message: `Route ${i + 1} has no valid route points and was skipped.`,
        featureRef: `rte-${i}`,
      });
      continue;
    }
    const geometry: GeoGeometry = { type: "LineString", coordinates: coords };
    const bbox = computeBBox(coords);
    datasetBbox = mergeBBox(datasetBbox, bbox);
    const distance = lineDistance(coords);
    const props: Record<string, unknown> = {};
    if (name) props.name = name;
    if (desc) props.description = desc;
    if (cmt) props.comment = cmt;
    if (number != null) props.number = number;
    const extEl = rte.getElementsByTagName("extensions")[0];
    if (extEl) props.extensions = extEl.innerHTML;

    const id = nextId("rte");
    rteLayerIds.push(id);
    features.push({
      id,
      name,
      description: desc,
      geometryType: "Route",
      geometry,
      layer: "Routes",
      properties: props,
      elevations: elevations.length ? elevations : undefined,
      timestamps: timestamps.length ? timestamps : undefined,
      bbox,
      pointCount: coords.length,
      distance,
      sourceType: "rte",
      warnings: ptWarnings,
      raw: undefined,
    });
  }
  if (rteLayerIds.length) {
    layers.push({
      id: "layer-rte",
      name: "Routes",
      featureIds: rteLayerIds,
      visible: true,
      count: rteLayerIds.length,
    });
  }

  /* ── Tracks (trk) ── */
  const trkLayerIds: string[] = [];
  const trkEls = getDescendants(gpxRoot, "trk");
  for (let i = 0; i < trkEls.length; i++) {
    const trk = trkEls[i];
    const name = getText(trk, "name");
    const desc = getText(trk, "desc");
    const type = getText(trk, "type");
    const number = parseNumber(getText(trk, "number"));
    const trksegEls = getChildren(trk, "trkseg");

    if (!trksegEls.length) {
      warnings.push({
        level: "warning",
        message: `Track ${i + 1} has no track segments and was skipped.`,
        featureRef: `trk-${i}`,
      });
      continue;
    }

    // If multiple segments, create one feature per segment
    for (let s = 0; s < trksegEls.length; s++) {
      const seg = trksegEls[s];
      const trkptEls = getChildren(seg, "trkpt");
      const coords: GeoCoord[] = [];
      const elevations: number[] = [];
      const timestamps: string[] = [];
      const ptWarnings: string[] = [];
      for (let j = 0; j < trkptEls.length; j++) {
        const pt = trkptEls[j];
        const lat = parseNumber(pt.getAttribute("lat"));
        const lon = parseNumber(pt.getAttribute("lon"));
        if (lat == null || lon == null) {
          ptWarnings.push(`Track point ${j + 1} missing lat/lon`);
          continue;
        }
        const coord: GeoCoord = [lon, lat];
        const err = validateCoord(coord);
        if (err) {
          ptWarnings.push(`Track point ${j + 1}: ${err}`);
          continue;
        }
        coords.push(coord);
        const ele = parseNumber(getText(pt, "ele"));
        if (ele != null) elevations.push(ele);
        const time = parseTimestamp(getText(pt, "time"));
        if (time) timestamps.push(time);
      }
      if (!coords.length) {
        warnings.push({
          level: "warning",
          message: `Track ${i + 1} segment ${s + 1} has no valid track points and was skipped.`,
          featureRef: `trk-${i}-seg-${s}`,
        });
        continue;
      }
      const segName =
        trksegEls.length > 1 ? `${name || "Track"} (Segment ${s + 1})` : name;
      const geometry: GeoGeometry = { type: "LineString", coordinates: coords };
      const bbox = computeBBox(coords);
      datasetBbox = mergeBBox(datasetBbox, bbox);
      const distance = lineDistance(coords);
      const props: Record<string, unknown> = {};
      if (name) props.name = name;
      if (desc) props.description = desc;
      if (type) props.type = type;
      if (number != null) props.number = number;
      props.segmentIndex = s;
      props.totalSegments = trksegEls.length;
      const extEl = trk.getElementsByTagName("extensions")[0];
      if (extEl) props.extensions = extEl.innerHTML;

      const id = nextId("trk");
      trkLayerIds.push(id);
      features.push({
        id,
        name: segName,
        description: desc,
        geometryType: "Track",
        geometry,
        layer: "Tracks",
        properties: props,
        elevations: elevations.length ? elevations : undefined,
        timestamps: timestamps.length ? timestamps : undefined,
        bbox,
        pointCount: coords.length,
        distance,
        sourceType: "trk",
        warnings: ptWarnings,
        raw: undefined,
      });
    }
  }
  if (trkLayerIds.length) {
    layers.push({
      id: "layer-trk",
      name: "Tracks",
      featureIds: trkLayerIds,
      visible: true,
      count: trkLayerIds.length,
    });
  }

  if (features.length === 0) {
    warnings.push({
      level: "warning",
      message: "No tracks, routes or waypoints were found in this GPX file.",
    });
  }

  const statistics = computeGpxStatistics(features);
  return {
    dataset: {
      sourceFormat: "gpx",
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

function emptyGpxDataset(warnings: GeoWarning[]): GeoDataset {
  return {
    sourceFormat: "gpx",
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

function computeGpxStatistics(features: GeoFeature[]): GeoStatistics {
  const geometryCounts: Record<string, number> = {};
  let totalPoints = 0;
  let totalDistance = 0;
  let allElevations: number[] = [];
  let startTime: string | null = null;
  let endTime: string | null = null;
  let hasTimestamps = false;

  for (const f of features) {
    geometryCounts[f.geometryType] = (geometryCounts[f.geometryType] || 0) + 1;
    totalPoints += f.pointCount;
    if (f.distance) totalDistance += f.distance;
    if (f.elevations) allElevations = allElevations.concat(f.elevations);
    if (f.timestamps && f.timestamps.length) {
      hasTimestamps = true;
      const first = f.timestamps[0];
      const last = f.timestamps[f.timestamps.length - 1];
      if (!startTime || (first && first < startTime)) startTime = first;
      if (!endTime || (last && last > endTime)) endTime = last;
    }
  }

  const elevStats = computeElevationStats(allElevations);
  let durationSeconds: number | null = null;
  let avgSpeedMs: number | null = null;
  if (startTime && endTime) {
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    durationSeconds = (end - start) / 1000;
    if (durationSeconds > 0 && totalDistance > 0) {
      avgSpeedMs = totalDistance / durationSeconds;
    }
  }

  return {
    featureCount: features.length,
    geometryCounts,
    totalPoints,
    totalDistance,
    totalArea: 0,
    minElevation: elevStats.min,
    maxElevation: elevStats.max,
    elevationGain: elevStats.gain,
    elevationLoss: elevStats.loss,
    startTime,
    endTime,
    durationSeconds,
    avgSpeedMs,
    hasElevation: allElevations.length > 0,
    hasTimestamps,
  };
}
