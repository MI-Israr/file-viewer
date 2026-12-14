"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
// @ts-ignore - react-window ships its own types
import { FixedSizeList as List } from "react-window";
import ViewerShell from "../shared/ViewerShell";
import MapWorkspace, { type BasemapType } from "./geo/MapWorkspace";
import type { GeoParseResult } from "@/utils/geo/geoTypes";
import type { GeoFeature } from "@/utils/geo/geoTypes";
import {
  formatDistance,
  formatArea,
  formatElevation,
  formatDuration,
  formatSpeed,
  formatCoord,
} from "@/utils/geo/geoMath";
import {
  exportGeoJson,
  exportKml,
  exportGpx,
  exportCsv,
  exportWarningsReport,
} from "@/utils/geo/geoExport";
import {
  MdDownload,
  MdExpandMore,
  MdContentCopy,
  MdWarning,
  MdCheckCircle,
  MdLayers,
  MdSearch,
  MdFilterList,
  MdClose,
  MdInfo,
  MdShield,
} from "react-icons/md";

interface GeoViewerDashboardProps {
  data: GeoParseResult;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
  workerRef?: React.RefObject<Worker | null>;
}

type MainTab =
  | "map"
  | "features"
  | "properties"
  | "statistics"
  | "raw"
  | "warnings";

export default function GeoViewerDashboard({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
}: GeoViewerDashboardProps) {
  const { dataset } = data;
  const [activeTab, setActiveTab] = useState<MainTab>("map");
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [geometryFilter, setGeometryFilter] = useState<string>("all");
  const [layerFilter, setLayerFilter] = useState<string>("all");
  const [basemap, setBasemap] = useState<BasemapType>("osm");
  const [showCoordinates, setShowCoordinates] = useState(true);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Visible layers
  const [visibleLayerIds, setVisibleLayerIds] = useState<Set<string>>(
    () => new Set(dataset.layers.map((l) => l.id)),
  );

  // Cleanup blob URLs on unmount
  useEffect(() => {
    const blobUrls = (data as any)._blobUrls as string[] | undefined;
    return () => {
      if (blobUrls) {
        for (const url of blobUrls) URL.revokeObjectURL(url);
      }
    };
  }, [data]);

  // Close export menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Filtered features
  const filteredFeatures = useMemo(() => {
    const q = debouncedSearch.toLowerCase().trim();
    return dataset.features.filter((f) => {
      if (geometryFilter !== "all" && f.geometryType !== geometryFilter)
        return false;
      if (layerFilter !== "all" && f.layer !== layerFilter) return false;
      if (!q) return true;
      // Search name, description, layer, properties
      if (f.name?.toLowerCase().includes(q)) return true;
      if (f.description?.toLowerCase().includes(q)) return true;
      if (f.layer?.toLowerCase().includes(q)) return true;
      if (f.folderPath?.toLowerCase().includes(q)) return true;
      for (const [key, val] of Object.entries(f.properties)) {
        if (key.toLowerCase().includes(q)) return true;
        if (String(val).toLowerCase().includes(q)) return true;
      }
      return false;
    });
  }, [dataset.features, debouncedSearch, geometryFilter, layerFilter]);

  const selectedFeature = useMemo(
    () => dataset.features.find((f) => f.id === selectedFeatureId) || null,
    [dataset.features, selectedFeatureId],
  );

  const handleSelectFeature = useCallback((id: string | null) => {
    setSelectedFeatureId(id);
    setMobilePanelOpen(true);
  }, []);

  const handleToggleLayer = useCallback((layerId: string) => {
    setVisibleLayerIds((prev) => {
      const next = new Set(prev);
      if (next.has(layerId)) next.delete(layerId);
      else next.add(layerId);
      return next;
    });
  }, []);

  const handleCopy = useCallback((text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopyFeedback(`Copied ${label}`);
      setTimeout(() => setCopyFeedback(null), 2000);
    });
  }, []);

  const handleExport = useCallback(
    (format: "geojson" | "kml" | "gpx" | "csv" | "warnings") => {
      setExportMenuOpen(false);
      const baseName = filename.replace(/\.[^.]+$/, "") || "map-features";
      switch (format) {
        case "geojson":
          exportGeoJson(dataset, `${baseName}-export.geojson`);
          break;
        case "kml":
          exportKml(dataset, `${baseName}-export.kml`);
          break;
        case "gpx":
          exportGpx(dataset, `${baseName}-export.gpx`);
          break;
        case "csv":
          exportCsv(dataset, `${baseName}.csv`);
          break;
        case "warnings":
          exportWarningsReport(dataset, `${baseName}-warnings.txt`);
          break;
      }
    },
    [dataset, filename],
  );

  const geometryTypes = useMemo(() => {
    const types = new Set<string>();
    dataset.features.forEach((f) => types.add(f.geometryType));
    return Array.from(types);
  }, [dataset.features]);

  const layerNames = useMemo(() => {
    const names = new Set<string>();
    dataset.features.forEach((f) => {
      if (f.layer) names.add(f.layer);
    });
    return Array.from(names);
  }, [dataset.features]);

  const stats = dataset.statistics;
  const hasWarnings = dataset.warnings.length > 0;

  const exportMenuContent = (
    <div className="flex flex-col">
      <button
        onClick={() => handleExport("geojson")}
        className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high cursor-pointer border-0 bg-transparent"
      >
        Export GeoJSON
      </button>
      <button
        onClick={() => handleExport("kml")}
        className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high cursor-pointer border-0 bg-transparent"
      >
        Export KML
      </button>
      <button
        onClick={() => handleExport("gpx")}
        className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high cursor-pointer border-0 bg-transparent"
      >
        Export GPX (points & lines)
      </button>
      <button
        onClick={() => handleExport("csv")}
        className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high cursor-pointer border-0 bg-transparent"
      >
        Export CSV (feature table)
      </button>
      {hasWarnings && (
        <button
          onClick={() => handleExport("warnings")}
          className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high cursor-pointer border-0 bg-transparent"
        >
          Export warnings report
        </button>
      )}
    </div>
  );

  const sidebarContent = (
    <div className="space-y-4 p-4">
      {/* Layers */}
      <div>
        <h3 className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <MdLayers className="text-base" /> Layers
        </h3>
        <div className="space-y-1">
          {dataset.layers.map((layer) => (
            <label
              key={layer.id}
              className="flex items-center gap-2 text-sm text-on-surface cursor-pointer"
            >
              <input
                type="checkbox"
                checked={visibleLayerIds.has(layer.id)}
                onChange={() => handleToggleLayer(layer.id)}
                className="cursor-pointer"
              />
              <span className="truncate">{layer.name}</span>
              <span className="ml-auto text-xs text-on-surface-variant">
                {layer.count}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div>
        <h3 className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <MdFilterList className="text-base" /> Filters
        </h3>
        <div className="space-y-2">
          <div>
            <label className="text-xs text-on-surface-variant block mb-1">
              Geometry type
            </label>
            <select
              value={geometryFilter}
              onChange={(e) => setGeometryFilter(e.target.value)}
              className="w-full text-sm bg-surface-container border border-outline-variant rounded px-2 py-1.5 text-on-surface cursor-pointer focus:outline-none focus:border-primary"
            >
              <option value="all">All types</option>
              {geometryTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          {layerNames.length > 1 && (
            <div>
              <label className="text-xs text-on-surface-variant block mb-1">
                Layer
              </label>
              <select
                value={layerFilter}
                onChange={(e) => setLayerFilter(e.target.value)}
                className="w-full text-sm bg-surface-container border border-outline-variant rounded px-2 py-1.5 text-on-surface cursor-pointer focus:outline-none focus:border-primary"
              >
                <option value="all">All layers</option>
                {layerNames.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Privacy disclosure */}
      <div className="text-xs text-on-surface-variant bg-surface-container-low rounded-lg p-2.5 border border-outline-variant/30">
        <div className="flex items-start gap-1.5">
          <MdShield className="text-sm mt-0.5 shrink-0" />
          <p>
            Your map file is processed locally in your browser. When an online
            basemap is enabled, map tiles may be requested from the selected
            tile provider, but your uploaded file is not sent with those
            requests.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      onBack={onBack}
      fileObject={fileObject}
      viewingSample={viewingSample}
      sidebarTitle="Layers & Filters"
      statsText={`${dataset.features.length} features · ${dataset.layers.length} layers`}
      searchPlaceholder="Search features, layers, properties..."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      sidebarContent={sidebarContent}
      exportLabel="Export"
      exportMenuContent={exportMenuContent}
      exportMenuOpen={exportMenuOpen}
      exportMenuRef={exportMenuRef}
      onExport={() => setExportMenuOpen((v) => !v)}
      exportIcon={<MdDownload className="text-lg" />}
    >
      {/* Tabs */}
      <div className="flex-none border-b border-outline-variant/30 bg-surface-bright">
        <div className="flex items-center gap-1 px-2 md:px-4 overflow-x-auto custom-scrollbar">
          {(
            [
              { id: "map", label: "Map" },
              { id: "features", label: "Features" },
              { id: "properties", label: "Properties" },
              { id: "statistics", label: "Statistics" },
              { id: "raw", label: "Raw Data" },
              ...(hasWarnings ? [{ id: "warnings", label: "Warnings" }] : []),
            ] as { id: MainTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer border-0 bg-transparent ${activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
                }`}
            >
              {tab.label}
              {tab.id === "warnings" && dataset.warnings.length > 0 && (
                <span className="ml-1.5 text-xs bg-amber-500/20 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded-full">
                  {dataset.warnings.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 min-h-0 overflow-hidden relative">
        {activeTab === "map" && (
          <div className="flex h-full">


            {/* Map */}
            <div className="flex-1 min-w-0 relative">
              <MapWorkspace
                dataset={dataset}
                selectedFeatureId={selectedFeatureId}
                onSelectFeature={handleSelectFeature}
                visibleLayerIds={visibleLayerIds}
                basemap={basemap}
                onBasemapChange={setBasemap}
                showCoordinates={showCoordinates}
              />
            </div>

            {/* Feature detail panel (desktop) */}
            {selectedFeature && (
              <aside className="hidden md:block w-80 shrink-0 border-l border-outline-variant/30 bg-surface-container-low overflow-y-auto custom-scrollbar p-4">
                <FeatureDetail
                  feature={selectedFeature}
                  onCopy={handleCopy}
                  onClose={() => setSelectedFeatureId(null)}
                />
              </aside>
            )}

            {/* Mobile bottom sheet */}
            {selectedFeature && mobilePanelOpen && (
              <div className="md:hidden absolute inset-x-0 bottom-0 max-h-[60%] bg-surface-container border-t border-outline-variant rounded-t-xl shadow-lg overflow-y-auto custom-scrollbar p-4 z-50">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-on-surface">
                    Feature Details
                  </h3>
                  <button
                    onClick={() => setMobilePanelOpen(false)}
                    className="p-1 text-on-surface-variant hover:text-on-surface cursor-pointer border-0 bg-transparent"
                    aria-label="Close panel"
                  >
                    <MdClose />
                  </button>
                </div>
                <FeatureDetail
                  feature={selectedFeature}
                  onCopy={handleCopy}
                  onClose={() => {
                    setSelectedFeatureId(null);
                    setMobilePanelOpen(false);
                  }}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === "features" && (
          <FeatureTable
            features={filteredFeatures}
            selectedFeatureId={selectedFeatureId}
            onSelect={handleSelectFeature}
            onCopy={handleCopy}
          />
        )}

        {activeTab === "properties" && (
          <div className="h-full overflow-y-auto custom-scrollbar p-4">
            {selectedFeature ? (
              <FeatureDetail
                feature={selectedFeature}
                onCopy={handleCopy}
                onClose={() => setSelectedFeatureId(null)}
                full
              />
            ) : (
              <div className="flex items-center justify-center h-full text-on-surface-variant text-sm">
                Select a feature from the map or feature table to inspect its
                properties.
              </div>
            )}
          </div>
        )}

        {activeTab === "statistics" && <StatisticsPanel dataset={dataset} />}

        {activeTab === "raw" && (
          <div className="h-full overflow-y-auto custom-scrollbar p-4">
            <pre className="text-xs font-mono text-on-surface-variant whitespace-pre-wrap break-all">
              {data.rawText}
            </pre>
          </div>
        )}

        {activeTab === "warnings" && (
          <WarningsPanel warnings={dataset.warnings} />
        )}
      </div>

      {/* Copy feedback */}
      {copyFeedback && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[2000] bg-primary text-on-primary px-4 py-2 rounded-lg text-sm font-medium shadow-lg">
          {copyFeedback}
        </div>
      )}
    </ViewerShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Feature Detail Panel                                               */
/* ------------------------------------------------------------------ */

function FeatureDetail({
  feature,
  onCopy,
  onClose,
  full = false,
}: {
  feature: GeoFeature;
  onCopy: (text: string, label: string) => void;
  onClose: () => void;
  full?: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-on-surface truncate">
            {feature.name || "Unnamed feature"}
          </h3>
          <p className="text-xs text-on-surface-variant">
            {feature.geometryType} · {feature.layer || "No layer"}
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-on-surface-variant hover:text-on-surface cursor-pointer border-0 bg-transparent shrink-0"
          aria-label="Close details"
        >
          <MdClose />
        </button>
      </div>

      {feature.description && (
        <div>
          <h4 className="text-xs font-semibold text-on-surface-variant uppercase mb-1">
            Description
          </h4>
          <p className="text-sm text-on-surface">{feature.description}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 text-sm">
        <Stat label="Point count" value={String(feature.pointCount)} />
        {feature.distance != null && (
          <Stat label="Distance" value={formatDistance(feature.distance)} />
        )}
        {feature.area != null && (
          <Stat label="Area" value={formatArea(feature.area)} />
        )}
        {feature.bbox && (
          <Stat
            label="BBox (W,S,E,N)"
            value={feature.bbox.map((v) => v.toFixed(4)).join(", ")}
          />
        )}
        {feature.elevations && feature.elevations.length > 0 && (
          <>
            <Stat
              label="Min elevation"
              value={formatElevation(Math.min(...feature.elevations))}
            />
            <Stat
              label="Max elevation"
              value={formatElevation(Math.max(...feature.elevations))}
            />
          </>
        )}
        {feature.timestamps && feature.timestamps.length > 0 && (
          <Stat
            label="Time range"
            value={`${feature.timestamps[0]} → ${feature.timestamps[feature.timestamps.length - 1]}`}
          />
        )}
      </div>

      {feature.warnings.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
          <h4 className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase mb-1 flex items-center gap-1">
            <MdWarning className="text-sm" /> Feature warnings
          </h4>
          <ul className="text-xs text-on-surface-variant space-y-0.5">
            {feature.warnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h4 className="text-xs font-semibold text-on-surface-variant uppercase mb-1.5">
          Properties
        </h4>
        {Object.keys(feature.properties).length === 0 ? (
          <p className="text-xs text-on-surface-variant">No properties.</p>
        ) : (
          <div className="space-y-1">
            {Object.entries(feature.properties).map(([key, val]) => (
              <div key={key} className="flex items-start gap-1 text-sm group">
                <span
                  className="font-mono text-xs text-on-surface-variant shrink-0 max-w-[40%] truncate"
                  title={key}
                >
                  {key}:
                </span>
                <span className="text-on-surface break-all flex-1 min-w-0">
                  {String(val ?? "null")}
                </span>
                <button
                  onClick={() => onCopy(String(val ?? ""), key)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 text-on-surface-variant hover:text-primary cursor-pointer border-0 bg-transparent shrink-0"
                  aria-label={`Copy ${key}`}
                >
                  <MdContentCopy className="text-xs" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {full && (
        <div>
          <h4 className="text-xs font-semibold text-on-surface-variant uppercase mb-1.5">
            Raw feature JSON
          </h4>
          <pre className="text-xs font-mono text-on-surface-variant bg-surface-container-low rounded-lg p-2 overflow-x-auto max-h-60">
            {JSON.stringify(
              {
                type: "Feature",
                geometry: feature.geometry,
                properties: feature.properties,
              },
              null,
              2,
            )}
          </pre>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-2">
      <p className="text-xs text-on-surface-variant">{label}</p>
      <p className="text-sm font-medium text-on-surface truncate" title={value}>
        {value}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Feature Table (virtualized)                                        */
/* ------------------------------------------------------------------ */

function FeatureTable({
  features,
  selectedFeatureId,
  onSelect,
  onCopy,
}: {
  features: GeoFeature[];
  selectedFeatureId: string | null;
  onSelect: (id: string) => void;
  onCopy: (text: string, label: string) => void;
}) {
  const columns = [
    "#",
    "Type",
    "Name",
    "Layer",
    "Points",
    "Distance",
    "Elevation",
    "Time",
    "Status",
  ];
  const tableRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const [tableWidth, setTableWidth] = useState(800);

  useEffect(() => {
    const update = () => {
      if (tableRef.current) setTableWidth(tableRef.current.clientWidth);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const handleScroll = () => {
      if (headerRef.current) {
        headerRef.current.scrollLeft = outer.scrollLeft;
      }
    };
    outer.addEventListener("scroll", handleScroll);
    return () => outer.removeEventListener("scroll", handleScroll);
  }, []);

  const Row = ({
    index,
    style,
  }: {
    index: number;
    style: React.CSSProperties;
  }) => {
    const f = features[index];
    const isSelected = f.id === selectedFeatureId;
    const elev =
      f.elevations && f.elevations.length > 0
        ? formatElevation(Math.max(...f.elevations))
        : "—";
    const time =
      f.timestamps && f.timestamps.length > 0
        ? f.timestamps[0].split("T")[0]
        : "—";
    return (
      <div
        style={{ ...style, width: Math.max(800, tableWidth) }}
        onClick={() => onSelect(f.id)}
        className={`flex items-center text-xs cursor-pointer border-b border-outline-variant/20 ${isSelected ? "bg-primary/10" : "hover:bg-surface-container-low"}`}
      >
        <div className="w-10 px-2 py-1 text-on-surface-variant shrink-0">
          {index + 1}
        </div>
        <div className="w-24 px-2 py-1 shrink-0">{f.geometryType}</div>
        <div className="flex-1 px-2 py-1 truncate min-w-0" title={f.name}>
          {f.name || "—"}
        </div>
        <div className="w-24 px-2 py-1 shrink-0 truncate" title={f.layer}>
          {f.layer || "—"}
        </div>
        <div className="w-16 px-2 py-1 shrink-0 text-right">{f.pointCount}</div>
        <div className="w-20 px-2 py-1 shrink-0 text-right">
          {f.distance ? formatDistance(f.distance) : "—"}
        </div>
        <div className="w-20 px-2 py-1 shrink-0 text-right">{elev}</div>
        <div className="w-24 px-2 py-1 shrink-0 text-right">{time}</div>
        <div className="w-16 px-2 py-1 shrink-0">
          {f.warnings.length > 0 ? (
            <span
              className="text-amber-500 text-xs"
              title={f.warnings.join("; ")}
            >
              ⚠
            </span>
          ) : (
            <MdCheckCircle className="text-green-500 text-sm" />
          )}
        </div>
      </div>
    );
  };

  return (
    <div ref={tableRef} className="h-full overflow-hidden flex flex-col">
      {/* Sticky header */}
      <div ref={headerRef} className="overflow-hidden flex-none bg-surface-container border-b border-outline-variant z-10">
        <div style={{ width: Math.max(800, tableWidth) }} className="flex items-center text-xs font-semibold text-on-surface-variant">
          {columns.map((col, i) => (
            <div
              key={col}
              className={`px-2 py-2 ${i === 2 ? "flex-1 min-w-0" : "shrink-0"} ${i >= 5 ? "text-right" : ""}`}
              style={
                i === 0
                  ? { width: 40 }
                  : i === 1
                    ? { width: 96 }
                    : i === 3
                      ? { width: 96 }
                      : i === 4
                        ? { width: 64 }
                        : i === 5
                          ? { width: 80 }
                          : i === 6
                            ? { width: 80 }
                            : i === 7
                              ? { width: 96 }
                              : i === 8
                                ? { width: 64 }
                                : {}
              }
            >
              {col}
            </div>
          ))}
        </div>
      </div>
      {/* Virtualized rows */}
      {features.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-on-surface-variant text-sm">
          No features match the current filters.
        </div>
      ) : (
        <List
          outerRef={outerRef}
          height={Math.max(200, (tableRef.current?.clientHeight || 600) - 40)}
          itemCount={features.length}
          itemSize={36}
          width={tableWidth}
          className="custom-scrollbar"
        >
          {Row}
        </List>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Statistics Panel                                                   */
/* ------------------------------------------------------------------ */

function StatisticsPanel({ dataset }: { dataset: GeoParseResult["dataset"] }) {
  const s = dataset.statistics;
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Features" value={String(s.featureCount)} />
        <StatCard label="Total points" value={s.totalPoints.toLocaleString()} />
        <StatCard
          label="Total distance"
          value={formatDistance(s.totalDistance)}
        />
        <StatCard label="Total area" value={formatArea(s.totalArea)} />
      </div>

      {s.hasElevation && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard
            label="Min elevation"
            value={formatElevation(s.minElevation)}
          />
          <StatCard
            label="Max elevation"
            value={formatElevation(s.maxElevation)}
          />
          <StatCard
            label="Elevation gain"
            value={formatElevation(s.elevationGain)}
          />
          <StatCard
            label="Elevation loss"
            value={formatElevation(s.elevationLoss)}
          />
        </div>
      )}

      {s.hasTimestamps && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <StatCard label="Start time" value={s.startTime || "—"} />
          <StatCard label="End time" value={s.endTime || "—"} />
          <StatCard
            label="Duration"
            value={formatDuration(s.durationSeconds)}
          />
          {s.avgSpeedMs != null && (
            <StatCard label="Avg speed" value={formatSpeed(s.avgSpeedMs)} />
          )}
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-on-surface mb-2">
          Geometry types
        </h3>
        <div className="space-y-1">
          {Object.entries(s.geometryCounts).map(([type, count]) => (
            <div
              key={type}
              className="flex items-center justify-between text-sm bg-surface-container-low rounded-lg px-3 py-2"
            >
              <span className="text-on-surface">{type}</span>
              <span className="font-mono text-on-surface-variant">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {dataset.archive && (
        <div>
          <h3 className="text-sm font-semibold text-on-surface mb-2">
            Archive contents
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <StatCard
              label="Entries"
              value={String(dataset.archive.entryCount)}
            />
            <StatCard
              label="KML files"
              value={String(dataset.archive.kmlFileCount)}
            />
            <StatCard
              label="Images"
              value={String(dataset.archive.imageCount)}
            />
            <StatCard
              label="Compressed size"
              value={`${(dataset.archive.compressedSize / 1024).toFixed(0)} KB`}
            />
            <StatCard
              label="Uncompressed size"
              value={`${(dataset.archive.uncompressedSize / 1024).toFixed(0)} KB`}
            />
            <StatCard label="Main KML" value={dataset.archive.mainKml || "—"} />
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-3 border border-outline-variant/20">
      <p className="text-xs text-on-surface-variant mb-0.5">{label}</p>
      <p
        className="text-sm font-semibold text-on-surface truncate"
        title={value}
      >
        {value}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Warnings Panel                                                     */
/* ------------------------------------------------------------------ */

function WarningsPanel({
  warnings,
}: {
  warnings: GeoParseResult["dataset"]["warnings"];
}) {
  if (warnings.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-on-surface-variant text-sm">
        <MdCheckCircle className="text-green-500 text-lg mr-2" />
        No warnings were generated during parsing.
      </div>
    );
  }
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-2">
      {warnings.map((w, i) => (
        <div
          key={i}
          className={`flex items-start gap-2 rounded-lg p-3 border ${w.level === "error"
              ? "bg-red-500/10 border-red-500/30"
              : "bg-amber-500/10 border-amber-500/30"
            }`}
        >
          {w.level === "error" ? (
            <MdClose className="text-red-500 mt-0.5 shrink-0" />
          ) : (
            <MdWarning className="text-amber-500 mt-0.5 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-sm text-on-surface">{w.message}</p>
            {w.featureRef && (
              <p className="text-xs text-on-surface-variant mt-0.5">
                Reference: {w.featureRef}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
