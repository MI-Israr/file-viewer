/**
 * Coordinate validation and geographic measurement utilities.
 *
 * All functions are pure and run locally in the browser. No coordinates are
 * ever sent to a server.
 */

import type { GeoCoord, GeoGeometry } from "./geoTypes";

/* ------------------------------------------------------------------ */
/*  Coordinate validation                                              */
/* ------------------------------------------------------------------ */

export function isValidLongitude(lon: number): boolean {
  return (
    typeof lon === "number" && Number.isFinite(lon) && lon >= -180 && lon <= 180
  );
}

export function isValidLatitude(lat: number): boolean {
  return (
    typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90
  );
}

/** Validate a [lon, lat, ele?] coordinate. Returns null if valid, error string if not. */
export function validateCoord(coord: GeoCoord): string | null {
  if (!Array.isArray(coord) || coord.length < 2) {
    return "Coordinate is not an array of at least 2 values";
  }
  const lon = coord[0];
  const lat = coord[1];
  if (typeof lon !== "number" || typeof lat !== "number") {
    return `Non-numeric coordinate: [${lon}, ${lat}]`;
  }
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    return `Non-finite coordinate: [${lon}, ${lat}]`;
  }
  if (!isValidLongitude(lon)) {
    return `Longitude out of range: ${lon} (must be -180 to 180)`;
  }
  if (!isValidLatitude(lat)) {
    return `Latitude out of range: ${lat} (must be -90 to 90)`;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Bounding box                                                       */
/* ------------------------------------------------------------------ */

export function computeBBox(coords: GeoCoord[]): number[] | null {
  if (!coords.length) return null;
  let minLon = Infinity,
    minLat = Infinity,
    maxLon = -Infinity,
    maxLat = -Infinity;
  for (const c of coords) {
    if (!Array.isArray(c) || c.length < 2) continue;
    const lon = c[0],
      lat = c[1];
    if (!isValidLongitude(lon) || !isValidLatitude(lat)) continue;
    if (lon < minLon) minLon = lon;
    if (lat < minLat) minLat = lat;
    if (lon > maxLon) maxLon = lon;
    if (lat > maxLat) maxLat = lat;
  }
  if (minLon === Infinity) return null;
  return [minLon, minLat, maxLon, maxLat];
}

/** Merge two bounding boxes. */
export function mergeBBox(
  a: number[] | null,
  b: number[] | null,
): number[] | null {
  if (!a) return b;
  if (!b) return a;
  return [
    Math.min(a[0], b[0]),
    Math.min(a[1], b[1]),
    Math.max(a[2], b[2]),
    Math.max(a[3], b[3]),
  ];
}

/* ------------------------------------------------------------------ */
/*  Distance — Haversine formula                                       */
/* ------------------------------------------------------------------ */

const EARTH_RADIUS_M = 6_371_008.8;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Haversine distance between two [lon, lat] points in metres. */
export function haversineDistance(a: GeoCoord, b: GeoCoord): number {
  const lon1 = a[0],
    lat1 = a[1],
    lon2 = b[0],
    lat2 = b[1];
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * sinDLon * sinDLon;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Total distance along a line of coordinates in metres. */
export function lineDistance(coords: GeoCoord[]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    total += haversineDistance(coords[i - 1], coords[i]);
  }
  return total;
}

/* ------------------------------------------------------------------ */
/*  Area — spherical polygon area                                      */
/* ------------------------------------------------------------------ */

/** Spherical excess area of a polygon ring in square metres. */
export function polygonArea(ring: GeoCoord[]): number {
  if (!ring || ring.length < 4) return 0;
  let total = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const p1 = ring[i],
      p2 = ring[i + 1];
    total +=
      toRad(p2[0] - p1[0]) *
      (2 + Math.sin(toRad(p1[1])) + Math.sin(toRad(p2[1])));
  }
  return Math.abs((total * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
}

/* ------------------------------------------------------------------ */
/*  Geometry helpers                                                   */
/* ------------------------------------------------------------------ */

/** Flatten all coordinates from any geometry into a single array. */
export function flattenGeometryCoords(
  geometry: GeoGeometry | null,
): GeoCoord[] {
  if (!geometry) return [];
  const { type, coordinates, geometries } = geometry;
  if (type === "GeometryCollection" && geometries) {
    return geometries.flatMap((g) => flattenGeometryCoords(g));
  }
  return flattenCoords(coordinates as unknown);
}

function flattenCoords(coords: unknown): GeoCoord[] {
  const out: GeoCoord[] = [];
  if (!Array.isArray(coords)) return out;
  if (coords.length === 0) return out;
  // If first element is a number, this is a single coordinate
  if (typeof coords[0] === "number") {
    out.push(coords as unknown as GeoCoord);
    return out;
  }
  for (const sub of coords) {
    const nested = flattenCoords(sub);
    for (const c of nested) out.push(c);
  }
  return out;
}

/** Count all coordinate points in a geometry. */
export function countGeometryPoints(geometry: GeoGeometry | null): number {
  return flattenGeometryCoords(geometry).length;
}

/* ------------------------------------------------------------------ */
/*  Elevation statistics                                               */
/* ------------------------------------------------------------------ */

export interface ElevationStats {
  min: number | null;
  max: number | null;
  gain: number | null;
  loss: number | null;
}

export function computeElevationStats(elevations: number[]): ElevationStats {
  const valid = elevations.filter(
    (e) => typeof e === "number" && Number.isFinite(e),
  );
  if (!valid.length) return { min: null, max: null, gain: null, loss: null };
  let min = valid[0],
    max = valid[0],
    gain = 0,
    loss = 0;
  for (let i = 1; i < valid.length; i++) {
    const diff = valid[i] - valid[i - 1];
    if (diff > 0) gain += diff;
    else loss += Math.abs(diff);
    if (valid[i] < min) min = valid[i];
    if (valid[i] > max) max = valid[i];
  }
  return { min, max, gain, loss };
}

/* ------------------------------------------------------------------ */
/*  Formatting                                                         */
/* ------------------------------------------------------------------ */

export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres)} m`;
  return `${(metres / 1000).toFixed(2)} km`;
}

export function formatArea(sqMetres: number): string {
  if (sqMetres < 10_000) return `${Math.round(sqMetres)} m²`;
  if (sqMetres < 1_000_000) return `${(sqMetres / 10_000).toFixed(2)} ha`;
  return `${(sqMetres / 1_000_000).toFixed(2)} km²`;
}

export function formatElevation(metres: number | null | undefined): string {
  if (metres == null || !Number.isFinite(metres)) return "—";
  return `${Math.round(metres)} m`;
}

export function formatDuration(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatSpeed(ms: number | null): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return "—";
  const kmh = ms * 3.6;
  return `${kmh.toFixed(1)} km/h`;
}

export function formatCoord(coord: GeoCoord): string {
  if (!coord || coord.length < 2) return "—";
  const lon = coord[0],
    lat = coord[1];
  const lonH = lon >= 0 ? "E" : "W";
  const latH = lat >= 0 ? "N" : "S";
  return `${Math.abs(lat).toFixed(6)}°${latH}, ${Math.abs(lon).toFixed(6)}°${lonH}`;
}
