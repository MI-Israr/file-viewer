"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import type L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoDataset, GeoFeature, GeoCoord } from "@/utils/geo/geoTypes";
import { formatCoord } from "@/utils/geo/geoMath";

export type BasemapType = "blank" | "osm" | "topo";

interface MapWorkspaceProps {
  dataset: GeoDataset;
  selectedFeatureId: string | null;
  onSelectFeature: (id: string | null) => void;
  visibleLayerIds: Set<string>;
  basemap: BasemapType;
  onBasemapChange: (b: BasemapType) => void;
  showCoordinates: boolean;
}

const DEFAULT_STYLE = {
  color: "#2563eb",
  weight: 3,
  opacity: 0.8,
  fillColor: "#3b82f6",
  fillOpacity: 0.2,
};

const SELECTED_STYLE = {
  color: "#f97316",
  weight: 5,
  opacity: 1,
  fillColor: "#fb923c",
  fillOpacity: 0.4,
};

export default function MapWorkspace({
  dataset,
  selectedFeatureId,
  onSelectFeature,
  visibleLayerIds,
  basemap,
  onBasemapChange,
  showCoordinates,
}: MapWorkspaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const featureLayersRef = useRef<Map<string, L.Layer>>(new Map());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pointerCoord, setPointerCoord] = useState<string | null>(null);
  const [leafletLib, setLeafletLib] = useState<typeof L | null>(null);

  // Dynamically import Leaflet (client-side only)
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((mod) => {
      if (!cancelled) setLeafletLib(mod.default || mod);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize map
  useEffect(() => {
    if (!leafletLib || !containerRef.current || mapRef.current) return;
    const L = leafletLib;

    // Fix default icon paths
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl:
        "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl:
        "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });

    const map = L.map(containerRef.current, {
      center: [20, 0],
      zoom: 2,
      preferCanvas: true,
      worldCopyJump: true,
    });
    mapRef.current = map;

    layerGroupRef.current = L.layerGroup().addTo(map);

    // Mouse coordinate display
    map.on("mousemove", (e: L.LeafletMouseEvent) => {
      if (showCoordinates) {
        setPointerCoord(formatCoord([e.latlng.lng, e.latlng.lat]));
      }
    });
    map.on("mouseout", () => setPointerCoord(null));

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      featureLayersRef.current.clear();
    };
  }, [leafletLib, showCoordinates]);

  // Update basemap
  useEffect(() => {
    if (!leafletLib || !mapRef.current) return;
    const L = leafletLib;
    const map = mapRef.current;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    if (basemap === "osm") {
      tileLayerRef.current = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution: "© OpenStreetMap contributors",
        },
      ).addTo(map);
    } else if (basemap === "topo") {
      tileLayerRef.current = L.tileLayer(
        "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 17,
          attribution: "© OpenTopoMap (CC-BY-SA)",
        },
      ).addTo(map);
    }
    // "blank" → no tile layer
  }, [leafletLib, basemap]);

  // Render features
  useEffect(() => {
    if (!leafletLib || !mapRef.current || !layerGroupRef.current) return;
    const L = leafletLib;
    const group = layerGroupRef.current;

    group.clearLayers();
    featureLayersRef.current.clear();

    for (const feature of dataset.features) {
      // Check layer visibility
      const layer = dataset.layers.find((l) =>
        l.featureIds.includes(feature.id),
      );
      if (layer && !visibleLayerIds.has(layer.id)) continue;

      const isSelected = feature.id === selectedFeatureId;
      const style = isSelected ? SELECTED_STYLE : DEFAULT_STYLE;
      const featureStyle = feature.style
        ? {
            color: feature.style.stroke || style.color,
            weight: feature.style.strokeWidth || style.weight,
            opacity: feature.style.strokeOpacity ?? style.opacity,
            fillColor: feature.style.fill || style.fillColor,
            fillOpacity: feature.style.fillOpacity ?? style.fillOpacity,
          }
        : style;

      let layerObj: L.Layer | null = null;
      const geom = feature.geometry;
      if (!geom) continue;

      try {
        switch (geom.type) {
          case "Point": {
            const c = geom.coordinates as unknown as GeoCoord;
            const markerOptions: L.MarkerOptions = {};
            if (feature.style?.iconUrl) {
              markerOptions.icon = L.icon({
                iconUrl: feature.style.iconUrl,
                iconSize: [32, 32],
                iconAnchor: [16, 32],
              });
            }
            const marker = L.marker([c[1], c[0]], markerOptions);
            if (feature.name) marker.bindPopup(escapeText(feature.name));
            layerObj = marker;
            break;
          }
          case "MultiPoint": {
            const coords = geom.coordinates as unknown as GeoCoord[];
            const markers = coords.map((c) => L.marker([c[1], c[0]]));
            layerObj = L.layerGroup(markers);
            break;
          }
          case "LineString": {
            const coords = geom.coordinates as unknown as GeoCoord[];
            layerObj = L.polyline(
              coords.map((c) => [c[1], c[0]] as [number, number]),
              featureStyle,
            );
            break;
          }
          case "MultiLineString": {
            const lines = geom.coordinates as unknown as GeoCoord[][];
            layerObj = L.polyline(
              lines.map((line) =>
                line.map((c) => [c[1], c[0]] as [number, number]),
              ) as any,
              featureStyle,
            );
            break;
          }
          case "Polygon": {
            const rings = geom.coordinates as unknown as GeoCoord[][];
            layerObj = L.polygon(
              rings.map((ring) =>
                ring.map((c) => [c[1], c[0]] as [number, number]),
              ) as any,
              featureStyle,
            );
            break;
          }
          case "MultiPolygon": {
            const polys = geom.coordinates as unknown as GeoCoord[][][];
            layerObj = L.polygon(
              polys.map(
                (poly) =>
                  poly.map((ring) =>
                    ring.map((c) => [c[1], c[0]] as [number, number]),
                  ) as any,
              ) as any,
              featureStyle,
            );
            break;
          }
          case "GeometryCollection": {
            const subLayers: L.Layer[] = [];
            for (const sub of geom.geometries || []) {
              const subFeature: GeoFeature = { ...feature, geometry: sub };
              const subLayer = createLeafletLayer(L, subFeature, featureStyle);
              if (subLayer) subLayers.push(subLayer);
            }
            layerObj = subLayers.length ? L.layerGroup(subLayers) : null;
            break;
          }
        }
      } catch {
        // Skip invalid geometry
      }

      if (layerObj) {
        layerObj.on("click", () => onSelectFeature(feature.id));
        group.addLayer(layerObj);
        featureLayersRef.current.set(feature.id, layerObj);
      }
    }
  }, [
    leafletLib,
    dataset,
    selectedFeatureId,
    visibleLayerIds,
    onSelectFeature,
  ]);

  // Fit to bounds when dataset changes
  useEffect(() => {
    if (!leafletLib || !mapRef.current || !dataset.bbox) return;
    const L = leafletLib;
    const [west, south, east, north] = dataset.bbox;
    if (west === east && south === north) {
      mapRef.current.setView([south, east], 14);
    } else {
      mapRef.current.fitBounds(
        [
          [south, west],
          [north, east],
        ],
        { padding: [40, 40] },
      );
    }
  }, [leafletLib, dataset.bbox]);

  // Zoom to selected feature
  useEffect(() => {
    if (!leafletLib || !mapRef.current || !selectedFeatureId) return;
    const layer = featureLayersRef.current.get(selectedFeatureId);
    if (!layer) return;
    const L = leafletLib;
    if ((layer as any).getBounds) {
      mapRef.current.fitBounds((layer as any).getBounds(), {
        padding: [40, 40],
        maxZoom: 16,
      });
    } else if ((layer as any).getLatLng) {
      mapRef.current.setView((layer as any).getLatLng(), 16);
    }
  }, [leafletLib, selectedFeatureId]);

  // Map controls
  const handleZoomIn = useCallback(() => mapRef.current?.zoomIn(), []);
  const handleZoomOut = useCallback(() => mapRef.current?.zoomOut(), []);
  const handleFitAll = useCallback(() => {
    if (mapRef.current && dataset.bbox) {
      const [west, south, east, north] = dataset.bbox;
      mapRef.current.fitBounds(
        [
          [south, west],
          [north, east],
        ],
        { padding: [40, 40] },
      );
    }
  }, [dataset.bbox]);
  const handleReset = useCallback(() => {
    mapRef.current?.setView([20, 0], 2);
  }, []);
  const handleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current
        .requestFullscreen?.()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen?.()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  }, []);

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full min-h-[300px] rounded-lg overflow-hidden bg-surface-container"
        role="application"
        aria-label="Interactive map showing geospatial features"
        style={{ zIndex: 0 }}
      />

      {/* Map controls overlay */}
      <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1.5">
        <button
          onClick={handleZoomIn}
          className="w-9 h-9 rounded-lg bg-surface-bright border border-outline-variant shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
          aria-label="Zoom in"
          title="Zoom in"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <button
          onClick={handleZoomOut}
          className="w-9 h-9 rounded-lg bg-surface-bright border border-outline-variant shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
          aria-label="Zoom out"
          title="Zoom out"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <button
          onClick={handleFitAll}
          className="w-9 h-9 rounded-lg bg-surface-bright border border-outline-variant shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
          aria-label="Fit all features"
          title="Fit all features"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 7V5a2 2 0 0 1 2-2h2" />
            <path d="M17 3h2a2 2 0 0 1 2 2v2" />
            <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
            <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
          </svg>
        </button>
        <button
          onClick={handleReset}
          className="w-9 h-9 rounded-lg bg-surface-bright border border-outline-variant shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
          aria-label="Reset view"
          title="Reset view"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>
        <button
          onClick={handleFullscreen}
          className="w-9 h-9 rounded-lg bg-surface-bright border border-outline-variant shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
          aria-label="Toggle fullscreen"
          title="Toggle fullscreen"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3H5a2 2 0 0 0-2 2v3" />
            <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
            <path d="M3 16v3a2 2 0 0 0 2 2h3" />
            <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
          </svg>
        </button>
      </div>

      {/* Basemap selector */}
      <div className="absolute bottom-3 left-3 z-[1000] flex items-center gap-1.5 bg-surface-bright/90 backdrop-blur-sm rounded-lg border border-outline-variant shadow-sm px-2 py-1.5">
        <label className="text-xs font-semibold text-on-surface-variant whitespace-nowrap">
          Basemap:
        </label>
        <select
          value={basemap}
          onChange={(e) => onBasemapChange(e.target.value as BasemapType)}
          className="text-xs bg-surface-container border border-outline-variant rounded px-1.5 py-1 text-on-surface cursor-pointer focus:outline-none focus:border-primary"
          aria-label="Select basemap"
        >
          <option value="blank">Blank (private)</option>
          <option value="osm">OpenStreetMap</option>
          <option value="topo">Topographic</option>
        </select>
      </div>

      {/* Coordinate display */}
      {showCoordinates && pointerCoord && (
        <div className="absolute bottom-14 md:bottom-3 right-3 z-[1000] bg-surface-bright/90 backdrop-blur-sm rounded-lg border border-outline-variant shadow-sm px-2.5 py-1.5 text-xs font-mono text-on-surface-variant">
          {pointerCoord}
        </div>
      )}

      {/* Scale indicator */}
      <div className="absolute top-3 left-3 z-[1000] bg-surface-bright/90 backdrop-blur-sm rounded-lg border border-outline-variant shadow-sm px-2.5 py-1.5 text-xs font-mono text-on-surface-variant">
        {dataset.features.length} features
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function createLeafletLayer(
  L: typeof import("leaflet"),
  feature: GeoFeature,
  style: any,
): L.Layer | null {
  const geom = feature.geometry;
  if (!geom) return null;
  switch (geom.type) {
    case "Point": {
      const c = geom.coordinates as unknown as GeoCoord;
      const markerOptions: L.MarkerOptions = {};
      if (feature.style?.iconUrl) {
        markerOptions.icon = L.icon({
          iconUrl: feature.style.iconUrl,
          iconSize: [32, 32],
          iconAnchor: [16, 32],
        });
      }
      return L.marker([c[1], c[0]], markerOptions);
    }
    case "LineString": {
      const coords = geom.coordinates as unknown as GeoCoord[];
      return L.polyline(
        coords.map((c) => [c[1], c[0]] as [number, number]),
        style,
      );
    }
    case "Polygon": {
      const rings = geom.coordinates as unknown as GeoCoord[][];
      return L.polygon(
        rings.map((ring) =>
          ring.map((c) => [c[1], c[0]] as [number, number]),
        ) as any,
        style,
      );
    }
    default:
      return null;
  }
}

function escapeText(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
