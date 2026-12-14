/**
 * Export utilities for the geospatial viewers.
 *
 * Converts the normalized GeoDataset to:
 * - GeoJSON
 * - KML
 * - GPX (points and lines only)
 * - CSV (feature/property table)
 * - Warnings report (text)
 *
 * All exports are generated locally in the browser. The original file is
 * never overwritten. Blob URLs are revoked after download.
 *
 * CSV output is protected against spreadsheet formula injection.
 */

import type { GeoDataset, GeoFeature, GeoGeometry, GeoCoord } from "./geoTypes";
import { formatDistance, formatArea } from "./geoMath";

/* ------------------------------------------------------------------ */
/*  Download helper                                                    */
/* ------------------------------------------------------------------ */

export function downloadBlob(
  content: string | Blob,
  filename: string,
  mimeType: string,
): void {
  const blob =
    typeof content === "string"
      ? new Blob([content], { type: mimeType })
      : content;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revoke after a short delay to ensure download starts
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------------------------------------------ */
/*  GeoJSON export                                                     */
/* ------------------------------------------------------------------ */

export function exportGeoJson(
  dataset: GeoDataset,
  filename = "map-features.geojson",
): void {
  const geojson = datasetToGeoJson(dataset);
  downloadBlob(
    JSON.stringify(geojson, null, 2),
    filename,
    "application/geo+json",
  );
}

export function datasetToGeoJson(dataset: GeoDataset): unknown {
  const features = dataset.features
    .filter((f) => f.geometry !== null)
    .map((f) => ({
      type: "Feature" as const,
      geometry: geometryToGeoJson(f.geometry!),
      properties: {
        ...f.properties,
        ...(f.name ? { name: f.name } : {}),
        ...(f.description ? { description: f.description } : {}),
      },
    }));
  return {
    type: "FeatureCollection",
    features,
    ...(dataset.bbox ? { bbox: dataset.bbox } : {}),
  };
}

function geometryToGeoJson(geometry: GeoGeometry): unknown {
  if (geometry.type === "GeometryCollection") {
    return {
      type: "GeometryCollection",
      geometries: geometry.geometries?.map(geometryToGeoJson) || [],
    };
  }
  return {
    type: geometry.type,
    coordinates: geometry.coordinates,
  };
}

/* ------------------------------------------------------------------ */
/*  KML export                                                         */
/* ------------------------------------------------------------------ */

export function exportKml(
  dataset: GeoDataset,
  filename = "map-features.kml",
): void {
  const kml = datasetToKml(dataset);
  downloadBlob(kml, filename, "application/vnd.google-earth.kml+xml");
}

export function datasetToKml(dataset: GeoDataset): string {
  const placemarks = dataset.features
    .filter((f) => f.geometry !== null)
    .map((f) => featureToKmlPlacemark(f))
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
<name>FileViewerHub Export</name>
${placemarks}
</Document>
</kml>`;
}

function featureToKmlPlacemark(f: GeoFeature): string {
  const name = f.name ? `<name>${escapeXml(f.name)}</name>` : "";
  const desc = f.description
    ? `<description>${escapeXml(f.description)}</description>`
    : "";
  const style = featureToKmlStyle(f);
  const geometry = geometryToKml(f.geometry!);
  return `  <Placemark>
    ${name}${desc}${style}${geometry}
  </Placemark>`;
}

function featureToKmlStyle(f: GeoFeature): string {
  if (!f.style) return "";
  const parts: string[] = [];
  if (f.style.stroke || f.style.strokeWidth) {
    const color = f.style.stroke ? rgbaToKmlColor(f.style.stroke) : "ffffffff";
    const width = f.style.strokeWidth || 2;
    parts.push(
      `    <LineStyle><color>${color}</color><width>${width}</width></LineStyle>`,
    );
  }
  if (f.style.fill) {
    const color = rgbaToKmlColor(f.style.fill);
    parts.push(`    <PolyStyle><color>${color}</color></PolyStyle>`);
  }
  if (parts.length === 0) return "";
  return `    <Style>\n${parts.join("\n")}\n    </Style>`;
}

function geometryToKml(geometry: GeoGeometry): string {
  switch (geometry.type) {
    case "Point": {
      const c = geometry.coordinates as unknown as GeoCoord;
      return `    <Point><coordinates>${c[0]},${c[1]}${c.length > 2 ? "," + c[2] : ""}</coordinates></Point>`;
    }
    case "MultiPoint": {
      const coords = geometry.coordinates as unknown as GeoCoord[];
      return `    <MultiGeometry>${coords.map((c) => `<Point><coordinates>${c[0]},${c[1]}</coordinates></Point>`).join("")}</MultiGeometry>`;
    }
    case "LineString": {
      const coords = geometry.coordinates as unknown as GeoCoord[];
      const coordStr = coords
        .map((c) => `${c[0]},${c[1]}${c.length > 2 ? "," + c[2] : ""}`)
        .join(" ");
      return `    <LineString><coordinates>${coordStr}</coordinates></LineString>`;
    }
    case "MultiLineString": {
      const lines = geometry.coordinates as unknown as GeoCoord[][];
      return `    <MultiGeometry>${lines.map((coords) => `<LineString><coordinates>${coords.map((c) => `${c[0]},${c[1]}`).join(" ")}</coordinates></LineString>`).join("")}</MultiGeometry>`;
    }
    case "Polygon": {
      const rings = geometry.coordinates as unknown as GeoCoord[][];
      const outer = rings[0] || [];
      const outerStr = outer.map((c) => `${c[0]},${c[1]}`).join(" ");
      let inner = "";
      for (let i = 1; i < rings.length; i++) {
        const innerStr = rings[i].map((c) => `${c[0]},${c[1]}`).join(" ");
        inner += `<innerBoundaryIs><LinearRing><coordinates>${innerStr}</coordinates></LinearRing></innerBoundaryIs>`;
      }
      return `    <Polygon><outerBoundaryIs><LinearRing><coordinates>${outerStr}</coordinates></LinearRing></outerBoundaryIs>${inner}</Polygon>`;
    }
    case "MultiPolygon": {
      const polys = geometry.coordinates as unknown as GeoCoord[][][];
      return `    <MultiGeometry>${polys
        .map((rings) => {
          const outer = rings[0] || [];
          const outerStr = outer.map((c) => `${c[0]},${c[1]}`).join(" ");
          return `<Polygon><outerBoundaryIs><LinearRing><coordinates>${outerStr}</coordinates></LinearRing></outerBoundaryIs></Polygon>`;
        })
        .join("")}</MultiGeometry>`;
    }
    case "GeometryCollection": {
      const geoms = geometry.geometries || [];
      return `    <MultiGeometry>${geoms.map(geometryToKml).join("")}</MultiGeometry>`;
    }
    default:
      return "";
  }
}

/* ------------------------------------------------------------------ */
/*  GPX export (points and lines only)                                 */
/* ------------------------------------------------------------------ */

export function exportGpx(
  dataset: GeoDataset,
  filename = "map-features.gpx",
): void {
  const gpx = datasetToGpx(dataset);
  downloadBlob(gpx, filename, "application/gpx+xml");
}

export function datasetToGpx(dataset: GeoDataset): string {
  const wpts: string[] = [];
  const trks: string[] = [];
  const rtes: string[] = [];

  for (const f of dataset.features) {
    if (!f.geometry) continue;
    switch (f.geometry.type) {
      case "Point": {
        const c = f.geometry.coordinates as unknown as GeoCoord;
        wpts.push(
          `  <wpt lat="${c[1]}" lon="${c[0]}">${f.name ? `<name>${escapeXml(f.name)}</name>` : ""}${c.length > 2 ? `<ele>${c[2]}</ele>` : ""}</wpt>`,
        );
        break;
      }
      case "MultiPoint": {
        const coords = f.geometry.coordinates as unknown as GeoCoord[];
        for (const c of coords) {
          wpts.push(`  <wpt lat="${c[1]}" lon="${c[0]}"></wpt>`);
        }
        break;
      }
      case "LineString": {
        const coords = f.geometry.coordinates as unknown as GeoCoord[];
        const pts = coords
          .map(
            (c) =>
              `      <trkpt lat="${c[1]}" lon="${c[0]}">${c.length > 2 ? `<ele>${c[2]}</ele>` : ""}</trkpt>`,
          )
          .join("\n");
        trks.push(
          `  <trk>${f.name ? `<name>${escapeXml(f.name)}</name>` : ""}\n    <trkseg>\n${pts}\n    </trkseg>\n  </trk>`,
        );
        break;
      }
      case "MultiLineString": {
        const lines = f.geometry.coordinates as unknown as GeoCoord[][];
        const segs = lines
          .map(
            (coords) =>
              `    <trkseg>\n${coords.map((c) => `      <trkpt lat="${c[1]}" lon="${c[0]}"></trkpt>`).join("\n")}\n    </trkseg>`,
          )
          .join("\n");
        trks.push(
          `  <trk>${f.name ? `<name>${escapeXml(f.name)}</name>` : ""}\n${segs}\n  </trk>`,
        );
        break;
      }
      // Polygons and MultiPolygons are not exported to GPX
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="FileViewerHub" xmlns="http://www.topografix.com/GPX/1/1">
${wpts.join("\n")}
${trks.join("\n")}
${rtes.join("\n")}
</gpx>`;
}

/* ------------------------------------------------------------------ */
/*  CSV export (feature/property table)                                */
/* ------------------------------------------------------------------ */

export function exportCsv(
  dataset: GeoDataset,
  filename = "map-features.csv",
): void {
  const csv = datasetToCsv(dataset);
  downloadBlob(csv, filename, "text/csv");
}

export function datasetToCsv(dataset: GeoDataset): string {
  const columns = [
    "Feature",
    "Type",
    "Name",
    "Layer",
    "Point Count",
    "Distance",
    "Area",
    "Elevation Min",
    "Elevation Max",
    "Start Time",
    "End Time",
    "Property Count",
    "Status",
  ];
  const rows: string[] = [columns.map(csvEscape).join(",")];
  dataset.features.forEach((f, i) => {
    const elev = f.elevations || [];
    const elevMin = elev.length ? Math.min(...elev).toFixed(1) : "";
    const elevMax = elev.length ? Math.max(...elev).toFixed(1) : "";
    const row = [
      String(i + 1),
      f.geometryType,
      f.name || "",
      f.layer || "",
      String(f.pointCount),
      f.distance ? formatDistance(f.distance) : "",
      f.area ? formatArea(f.area) : "",
      elevMin,
      elevMax,
      f.timestamps && f.timestamps[0] ? f.timestamps[0] : "",
      f.timestamps && f.timestamps.length
        ? f.timestamps[f.timestamps.length - 1]
        : "",
      String(Object.keys(f.properties).length),
      f.warnings.length ? "Warning" : "OK",
    ];
    rows.push(row.map(csvEscape).join(","));
  });
  return rows.join("\n");
}

/** Escape a CSV value and protect against spreadsheet formula injection. */
function csvEscape(val: string | number): string {
  const str = String(val ?? "");
  // Protect against formula injection: prepend ' if starts with =, +, -, @, tab, CR
  let safe = str;
  if (/^[=+\-@\t\r]/.test(safe)) {
    safe = `'${safe}`;
  }
  // Quote if contains comma, quote, or newline
  if (/[",\n\r]/.test(safe)) {
    safe = `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/* ------------------------------------------------------------------ */
/*  Warnings report export                                              */
/* ------------------------------------------------------------------ */

export function exportWarningsReport(
  dataset: GeoDataset,
  filename = "warnings-report.txt",
): void {
  const lines: string[] = [
    "FileViewerHub Warnings Report",
    "=============================",
    "",
  ];
  if (dataset.warnings.length === 0) {
    lines.push("No warnings were generated during parsing.");
  } else {
    for (const w of dataset.warnings) {
      const ref = w.featureRef ? ` [${w.featureRef}]` : "";
      lines.push(`[${w.level.toUpperCase()}]${ref} ${w.message}`);
    }
  }
  downloadBlob(lines.join("\n"), filename, "text/plain");
}

/* ------------------------------------------------------------------ */
/*  XML escaping                                                       */
/* ------------------------------------------------------------------ */

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Convert CSS rgba() to KML ABGR color (aabbggrr). */
function rgbaToKmlColor(rgba: string): string {
  const match = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return "ffffffff";
  const r = parseInt(match[1]).toString(16).padStart(2, "0");
  const g = parseInt(match[2]).toString(16).padStart(2, "0");
  const b = parseInt(match[3]).toString(16).padStart(2, "0");
  const a = match[4]
    ? Math.round(parseFloat(match[4]) * 255)
        .toString(16)
        .padStart(2, "0")
    : "ff";
  return `${a}${b}${g}${r}`;
}
