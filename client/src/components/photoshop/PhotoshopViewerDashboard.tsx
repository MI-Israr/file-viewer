"use client";

/**
 * Shared dashboard for the Photoshop viewer family (PSD + PSB).
 *
 * Serves both /psd-viewer and /psb-viewer through the same runtime. The
 * active format is derived from the parsed document so labels adapt
 * automatically. Layer previews are decoded lazily in the worker — one
 * layer at a time, bounded — never all at once.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import ViewerShell from "@/components/shared/ViewerShell";
import PhotoshopLayerTree from "./PhotoshopLayerTree";
import PhotoshopMetadataPanel from "./PhotoshopMetadataPanel";
import type {
  PhotoshopLayerInfo,
  PhotoshopLayerPreviewResult,
  PhotoshopParseResult,
} from "@/lib/photoshop/photoshopTypes";
import {
  MdDownload,
  MdZoomIn,
  MdZoomOut,
  MdZoomOutMap,
  MdLayers,
  MdImage,
} from "react-icons/md";

export interface PhotoshopViewerDashboardProps {
  result: PhotoshopParseResult;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
  /** Request lazy decoding of a single layer's pixels. */
  onRequestLayerPreview: (layerId: string) => void;
  /** True while a layer preview decode is in progress. */
  layerPreviewLoading?: boolean;
  /** Stable error message when a layer preview failed. */
  layerPreviewError?: string | null;
  /** The decoded layer preview, when available. */
  layerPreview: PhotoshopLayerPreviewResult | null;
}

export default function PhotoshopViewerDashboard({
  result,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
  onRequestLayerPreview,
  layerPreviewLoading = false,
  layerPreviewError,
  layerPreview,
}: PhotoshopViewerDashboardProps) {
  const [zoomScale, setZoomScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [selectedLayer, setSelectedLayer] = useState<PhotoshopLayerInfo | null>(
    null,
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const { document: doc, layers, metadata, preview } = result;

  // Close the export dropdown on outside click (same pattern as the
  // RAW/MDB viewer dashboards).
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

  // Build a display URL for the composite preview (PNG bytes → blob URL).
  // The URL is created AND revoked inside one effect so each run owns its
  // URL (mirrors the RAW dashboard's StrictMode-safe pattern).
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!preview) {
      setPreviewUrl(null);
      return;
    }
    const blob = new Blob([preview.data.slice().buffer as ArrayBuffer], {
      type: "image/png",
    });
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [preview]);

  // Build a display URL for the lazily decoded layer preview.
  const [layerPreviewUrl, setLayerPreviewUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!layerPreview) {
      setLayerPreviewUrl(null);
      return;
    }
    const blob = new Blob([layerPreview.data.slice().buffer as ArrayBuffer], {
      type: "image/png",
    });
    const url = URL.createObjectURL(blob);
    setLayerPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [layerPreview]);

  const handleZoomIn = () => setZoomScale((s) => Math.min(s + 0.25, 4));
  const handleZoomOut = () => setZoomScale((s) => Math.max(s - 0.25, 0.5));
  const handleResetZoom = () => setZoomScale(1);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current || e.button !== 0) return;
    setIsDragging(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: containerRef.current.scrollLeft,
      scrollTop: containerRef.current.scrollTop,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    e.preventDefault();
    containerRef.current.scrollLeft =
      dragStart.current.scrollLeft - (e.clientX - dragStart.current.x);
    containerRef.current.scrollTop =
      dragStart.current.scrollTop - (e.clientY - dragStart.current.y);
  };

  const handleMouseUpOrLeave = () => setIsDragging(false);

  const handleSelectLayer = useCallback(
    (layer: PhotoshopLayerInfo) => {
      setSelectedLayer(layer);
      // Groups have no pixel data of their own — only pixel layers decode.
      if (layer.type === "layer") {
        onRequestLayerPreview(layer.id);
      }
    },
    [onRequestLayerPreview],
  );

  /** Export the composite preview as PNG. */
  const handleExportPng = useCallback(async () => {
    setExportMenuOpen(false);
    if (!preview) return;
    try {
      setExporting(true);
      setExportError(null);
      const blob = new Blob([preview.data.slice().buffer as ArrayBuffer], {
        type: "image/png",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const base = filename.replace(/\.[^.]+$/, "");
      a.download = `${base}-composite.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      setExportError("Image export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  }, [preview, filename]);

  const cursorClass =
    zoomScale > 1
      ? isDragging
        ? "cursor-grabbing"
        : "cursor-grab"
      : "cursor-default";

  const formatLabel = doc.format === "psb" ? "PSB" : "PSD";

  const sidebarContent = (
    <PhotoshopMetadataPanel
      document={doc}
      metadata={metadata}
      filename={filename}
      filesize={filesize}
    />
  );

  const exportMenuContent = (
    <div className="py-1">
      <p className="px-3 py-1.5 text-[11px] text-on-surface-variant leading-relaxed">
        {preview
          ? preview.downscaled
            ? `Exports the bounded composite preview (max ${preview.width}×${preview.height}). The full ${doc.width}×${doc.height} composite is not rasterized to protect browser memory.`
            : "Exports the document's composite (merged) preview image."
          : "No composite preview is available for this file."}
      </p>
      <div className="border-t border-outline-variant/20 my-1" />
      <button
        onClick={handleExportPng}
        disabled={exporting || !preview}
        className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high/40 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        PNG (composite preview)
      </button>
      {exportError && (
        <p className="px-3 pt-1.5 text-[11px] text-error font-medium">
          {exportError}
        </p>
      )}
    </div>
  );

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      onBack={onBack}
      fileObject={fileObject}
      sidebarTitle={`${formatLabel} Document Info`}
      statsText={
        preview
          ? preview.downscaled
            ? "Bounded composite preview"
            : "Composite preview"
          : `${formatLabel} structure`
      }
      viewingSample={viewingSample}
      exportLabel={exporting ? "Exporting..." : "Export as"}
      onExport={() => setExportMenuOpen((v) => !v)}
      exportIcon={<MdDownload />}
      exportDisabled={!preview || exporting}
      exportMenuContent={exportMenuContent}
      exportMenuOpen={exportMenuOpen}
      exportMenuRef={exportMenuRef}
      sidebarContent={sidebarContent}
    >
      <div className="relative flex-grow flex w-full h-full overflow-hidden select-none bg-surface-container-lowest">
        {/* Layer panel (left) */}
        <aside className="hidden md:flex flex-col w-64 flex-none border-r border-outline-variant/30 bg-surface-container-low/40 overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2.5 border-b border-outline-variant/20 bg-surface-container-low/60">
            <MdLayers className="text-primary text-base" />
            <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">
              Layers ({doc.layerCount})
            </h3>
          </div>
          <div className="flex-grow overflow-y-auto custom-scrollbar p-2">
            <PhotoshopLayerTree
              layers={layers}
              selectedLayerId={selectedLayer?.id ?? null}
              onSelectLayer={handleSelectLayer}
            />
          </div>
        </aside>

        {/* Preview viewport (right) */}
        <div className="flex-grow flex flex-col min-w-0 overflow-hidden">
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            className={`flex-grow w-full h-full overflow-auto custom-scrollbar flex p-4 md:p-8 select-none outline-none focus:outline-none ${cursorClass}`}
          >
            <div
              style={{
                maxHeight: `calc((100vh - 16rem) * ${zoomScale})`,
                maxWidth: `calc(100% * ${zoomScale})`,
                transition:
                  "max-width 0.15s ease-out, max-height 0.15s ease-out",
              }}
              className="relative bg-black/5 dark:bg-white/5 rounded-2xl p-2 border border-outline-variant/20 shadow-md m-auto w-fit h-fit outline-none focus:outline-none"
            >
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={`${formatLabel} document composite preview (${doc.width}×${doc.height})`}
                  onDragStart={(e) => e.preventDefault()}
                  style={{
                    maxHeight: `calc((100vh - 16rem) * ${zoomScale})`,
                    maxWidth: "100%",
                    width: "auto",
                    height: "auto",
                    transition:
                      "max-width 0.15s ease-out, max-height 0.15s ease-out",
                  }}
                  className="object-contain rounded-xl select-none outline-none focus:outline-none border-0"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 py-16 px-8 text-center">
                  <MdImage className="text-5xl text-on-surface-variant/40" />
                  <p className="text-sm text-on-surface-variant max-w-sm">
                    No composite preview is available for this file. The
                    document structure and layers are shown in the panel.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Layer preview strip */}
          {selectedLayer && (
            <div className="flex-none px-4 py-2.5 bg-surface-container-low border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-on-surface truncate">
                  {selectedLayer.name || "(unnamed layer)"}
                </span>
                <span className="text-[10px] text-on-surface-variant/70 font-mono shrink-0">
                  {selectedLayer.type === "group"
                    ? "group"
                    : `${selectedLayer.right - selectedLayer.left}×${selectedLayer.bottom - selectedLayer.top}`}
                </span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                {layerPreviewLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
                    <span className="text-xs text-on-surface-variant truncate">
                      Decoding layer pixels...
                    </span>
                  </>
                ) : layerPreviewError ? (
                  <span className="text-xs text-error font-medium truncate">
                    {layerPreviewError}
                  </span>
                ) : layerPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={layerPreviewUrl}
                    alt={`Preview of layer ${selectedLayer.name}`}
                    className="max-h-16 rounded border border-outline-variant/30"
                  />
                ) : selectedLayer.type === "group" ? (
                  <span className="text-xs text-on-surface-variant truncate">
                    Groups contain nested layers — select a pixel layer to
                    preview its pixels.
                  </span>
                ) : (
                  <span className="text-xs text-on-surface-variant truncate">
                    Select to decode this layer&rsquo;s pixels on demand.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Floating Zoom Controls */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-surface-bright/90 backdrop-blur-md px-4 py-2.5 rounded-full border border-outline-variant/40 shadow-lg z-20">
            <button
              onClick={handleZoomOut}
              disabled={zoomScale <= 0.5}
              className="p-1.5 rounded-lg text-on-surface hover:bg-surface-container transition-colors border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
              title="Zoom Out"
              aria-label="Zoom out"
            >
              <MdZoomOut className="text-xl" />
            </button>
            <span className="text-xs font-semibold text-on-surface-variant min-w-[3.5rem] text-center select-none">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              onClick={handleZoomIn}
              disabled={zoomScale >= 4}
              className="p-1.5 rounded-lg text-on-surface hover:bg-surface-container transition-colors border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
              title="Zoom In"
              aria-label="Zoom in"
            >
              <MdZoomIn className="text-xl" />
            </button>
            <div className="w-px h-4 bg-outline-variant/40 mx-1" />
            <button
              onClick={handleResetZoom}
              className="p-1.5 rounded-lg text-on-surface hover:bg-surface-container transition-colors border-0 cursor-pointer focus:outline-none"
              title="Reset Zoom"
              aria-label="Reset zoom"
            >
              <MdZoomOutMap className="text-xl" />
            </button>
          </div>
        </div>
      </div>
    </ViewerShell>
  );
}
