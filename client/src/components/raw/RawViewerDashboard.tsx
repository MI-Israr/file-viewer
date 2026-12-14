"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import ViewerShell from "@/components/shared/ViewerShell";
import type {
  RawInspectionResult,
  RawPreviewResult,
  RawRenderResult,
} from "@/lib/raw/rawTypes";
import {
  formatRawFileSize,
  formatExposureTime,
  formatAperture,
  formatFocalLength,
  formatCaptureDate,
  formatOrientation,
  sanitizeMetadataString,
  rawRenderToImageData,
} from "@/lib/raw/rawUtils";
import {
  MdDownload,
  MdZoomIn,
  MdZoomOut,
  MdZoomOutMap,
  MdCameraAlt,
  MdImage,
  MdInfo,
  MdPhotoCamera,
} from "react-icons/md";

export interface RawViewerDashboardProps {
  inspection: RawInspectionResult;
  preview: RawPreviewResult | null;
  render: RawRenderResult | null;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
  /** Whether a full RAW render is still in progress. */
  rendering?: boolean;
  /** Render progress percent (0-100) while rendering. */
  renderProgress?: number;
  /** Stage label reported by the worker while rendering. */
  renderStage?: string;
  /** Request a full RAW render (called when the user asks for it). */
  onRequestRender?: () => void;
  /** Stable error message when the full render failed. */
  renderError?: string | null;
}

type MetadataRow = { label: string; value: string };

function MetadataTable({ rows }: { rows: MetadataRow[] }) {
  return (
    <div className="divide-y divide-outline-variant/20">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-start justify-between gap-3 px-4 py-2.5"
        >
          <span className="text-xs font-semibold text-on-surface-variant/80 shrink-0">
            {row.label}
          </span>
          <span className="text-xs font-mono text-on-surface text-right break-all min-w-0">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function MetadataCard({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: React.ReactNode;
  rows: MetadataRow[];
}) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-outline-variant/20 bg-surface-container-low/50">
        <span className="text-primary">{icon}</span>
        <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">
          {title}
        </h3>
      </div>
      <MetadataTable rows={rows} />
    </div>
  );
}

export default function RawViewerDashboard({
  inspection,
  preview,
  render,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
  rendering = false,
  renderProgress = 0,
  renderStage,
  onRequestRender,
  renderError,
}: RawViewerDashboardProps) {
  const [zoomScale, setZoomScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Close the export dropdown on outside click (same pattern as the
  // Geo/MDB viewer dashboards).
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

  // Guard against a malformed payload: never crash the whole viewer over a
  // missing metadata object — render the cards with placeholder values.
  const meta = inspection?.metadata ?? {};

  // Format-aware labels: the dashboard serves the whole RAW family (CR2,
  // DNG, and future formats) through the same shared engine.
  const rawFormat = meta.format ?? "cr2";
  const formatLabel =
    rawFormat === "dng" ? "Digital Negative (DNG)" : "Canon CR2";
  const formatRowValue =
    rawFormat === "dng" ? "Digital Negative DNG (RAW)" : "Canon CR2 (RAW)";

  // Keep a canvas with the full RAW render for high-quality JPG export.
  useEffect(() => {
    if (!render || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const imageData = rawRenderToImageData(render);
    if (!imageData) return;
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.putImageData(imageData, 0, 0);
  }, [render]);

  // Build a display URL for the embedded preview (JPEG bytes → blob URL).
  // The URL is created AND revoked inside one effect so each run owns its
  // URL. (The previous ref-based cleanup revoked the URL during React
  // StrictMode's simulated remount, leaving the <img> with a dead URL.)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!preview) {
      setPreviewUrl(null);
      return;
    }
    const blob = new Blob([preview.data.slice().buffer as ArrayBuffer], {
      type: "image/jpeg",
    });
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    // Revoke on unmount or when the preview changes.
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [preview]);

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

  /**
   * Export the image as PNG, JPG or JPEG. Prefers the full RAW render (true
   * RAW→image conversion); falls back to the embedded preview only when full
   * decoding is unavailable, and the UI labels the difference clearly.
   * The chosen label also becomes the file extension (jpg vs jpeg).
   */
  const handleExportImage = useCallback(
    async (format: "png" | "jpg" | "jpeg") => {
      setExportError(null);
      setExportMenuOpen(false);
      try {
        setExporting(true);
        let blob: Blob | null = null;
        const mime = format === "png" ? "image/png" : "image/jpeg";

        if (render) {
          // Full RAW render → image (true conversion, orientation already
          // applied by the decoder via userFlip: -1).
          const canvas = canvasRef.current ?? document.createElement("canvas");
          if (!canvasRef.current) {
            const imageData = rawRenderToImageData(render);
            if (!imageData) throw new Error("render-unavailable");
            canvas.width = imageData.width;
            canvas.height = imageData.height;
            canvas.getContext("2d")?.putImageData(imageData, 0, 0);
          }
          blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, mime, 0.92),
          );
        } else if (preview) {
          if (format === "png") {
            // Re-encode the embedded JPEG preview as PNG via a canvas.
            const img = await loadImageElement(previewUrl);
            const canvas = document.createElement("canvas");
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            canvas.getContext("2d")?.drawImage(img, 0, 0);
            blob = await new Promise<Blob | null>((resolve) =>
              canvas.toBlob(resolve, "image/png"),
            );
          } else {
            // Embedded preview fallback — clearly NOT a full RAW conversion.
            blob = new Blob([preview.data.slice().buffer as ArrayBuffer], {
              type: "image/jpeg",
            });
          }
        }

        if (!blob) throw new Error("export-failed");

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const base = filename.replace(/\.[^.]+$/, "");
        a.download = `${base}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        // Give the click a moment to start the download before revoking.
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch {
        setExportError("Image export failed. Please try again.");
      } finally {
        setExporting(false);
      }
    },
    [render, preview, previewUrl, filename],
  );

  const cursorClass =
    zoomScale > 1
      ? isDragging
        ? "cursor-grabbing"
        : "cursor-grab"
      : "cursor-default";

  // ---- Metadata card rows -------------------------------------------------

  const fileInfoRows: MetadataRow[] = [
    { label: "Filename", value: sanitizeMetadataString(filename) },
    { label: "File size", value: formatRawFileSize(filesize) },
    { label: "Format", value: formatRowValue },
  ];

  const imageInfoRows: MetadataRow[] = [
    {
      label: "Rendered dimensions",
      value: render ? `${render.width}×${render.height}` : "—",
    },
    {
      label: "RAW dimensions",
      value:
        meta.rawWidth && meta.rawHeight
          ? `${meta.rawWidth}×${meta.rawHeight}`
          : "—",
    },
    {
      label: "Embedded preview",
      value:
        preview && preview.width
          ? `${preview.width}×${preview.height}`
          : "Not available",
    },
    { label: "Orientation", value: formatOrientation(meta.orientation) },
    { label: "Bit depth", value: meta.bitDepth ? `${meta.bitDepth}-bit` : "—" },
    { label: "Color space", value: sanitizeMetadataString(meta.colorSpace) },
  ];

  const cameraInfoRows: MetadataRow[] = [
    { label: "Make", value: sanitizeMetadataString(meta.cameraMake) },
    { label: "Model", value: sanitizeMetadataString(meta.cameraModel) },
    { label: "Lens", value: sanitizeMetadataString(meta.lens) },
    {
      label: "ISO",
      value: meta.iso !== undefined && meta.iso !== "" ? String(meta.iso) : "—",
    },
    { label: "Exposure", value: formatExposureTime(meta.exposureTime) },
    { label: "Aperture", value: formatAperture(meta.aperture) },
    {
      label: "Focal length",
      value: formatFocalLength(meta.focalLength, meta.focalLength35mm),
    },
    { label: "Captured", value: formatCaptureDate(meta.captureDate) },
  ];

  const technicalRows: MetadataRow[] = [
    { label: "Software", value: sanitizeMetadataString(meta.software) },
    ...(rawFormat === "dng" && meta.dngVersion
      ? [
          {
            label: "DNG version",
            value: sanitizeMetadataString(meta.dngVersion),
          },
        ]
      : []),
    ...(rawFormat === "dng" && meta.uniqueCameraModel
      ? [
          {
            label: "Unique camera model",
            value: sanitizeMetadataString(meta.uniqueCameraModel),
          },
        ]
      : []),
    {
      label: "Embedded preview available",
      value: inspection.embeddedPreviewAvailable ? "Yes" : "No",
    },
    {
      label: "Full RAW decode",
      value: render
        ? "Rendered from RAW"
        : inspection.fullRawDecodeAvailable
          ? "Available"
          : "Unavailable",
    },
  ];

  const sidebarContent = (
    <div className="p-3 space-y-3 overflow-y-auto custom-scrollbar h-full">
      <MetadataCard
        title="File Information"
        icon={<MdInfo />}
        rows={fileInfoRows}
      />
      <MetadataCard
        title="Image Information"
        icon={<MdImage />}
        rows={imageInfoRows}
      />
      <MetadataCard
        title="Camera Information"
        icon={<MdCameraAlt />}
        rows={cameraInfoRows}
      />
      <MetadataCard
        title="Technical Metadata"
        icon={<MdPhotoCamera />}
        rows={technicalRows}
      />
    </div>
  );

  const exportMenuContent = (
    <div className="py-1">
      <p className="px-3 py-1.5 text-[11px] text-on-surface-variant leading-relaxed">
        {render
          ? "Exports from the full decoded RAW image."
          : preview
            ? "Full RAW rendering is not available for this file. The export uses the embedded camera preview, which may be lower resolution than the RAW sensor data."
            : "No image available to export."}
      </p>
      <div className="border-t border-outline-variant/20 my-1" />
      <ExportItem
        label="PNG"
        onClick={() => handleExportImage("png")}
        disabled={exporting || (!render && !preview)}
      />
      <ExportItem
        label="JPG"
        onClick={() => handleExportImage("jpg")}
        disabled={exporting || (!render && !preview)}
      />
      <ExportItem
        label="JPEG"
        onClick={() => handleExportImage("jpeg")}
        disabled={exporting || (!render && !preview)}
      />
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
      sidebarTitle="RAW Image Info"
      statsText={
        render
          ? "Rendered from RAW"
          : preview
            ? "Embedded preview"
            : "RAW image"
      }
      viewingSample={viewingSample}
      exportLabel={exporting ? "Exporting..." : "Export as"}
      onExport={() => setExportMenuOpen((v) => !v)}
      exportIcon={<MdDownload />}
      exportDisabled={(!render && !preview) || exporting}
      exportMenuContent={exportMenuContent}
      exportMenuOpen={exportMenuOpen}
      exportMenuRef={exportMenuRef}
      sidebarContent={sidebarContent}
    >
      <div className="relative flex-grow flex flex-col w-full h-full overflow-hidden select-none bg-surface-container-lowest">
        {/* Scrollable Viewport */}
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
              transition: "max-width 0.15s ease-out, max-height 0.15s ease-out",
            }}
            className="relative bg-black/5 dark:bg-white/5 rounded-2xl p-2 border border-outline-variant/20 shadow-md m-auto w-fit h-fit outline-none focus:outline-none"
          >
            {/* Hidden canvas holding the full RAW render for export. */}
            <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

            {render ? (
              <RenderedCanvas
                render={render}
                zoomScale={zoomScale}
                altText={`${sanitizeMetadataString(meta.cameraMake)} ${sanitizeMetadataString(meta.cameraModel)} RAW photo rendered from ${formatLabel} sensor data`}
              />
            ) : previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={`${sanitizeMetadataString(meta.cameraMake)} ${sanitizeMetadataString(meta.cameraModel)} embedded ${formatLabel} preview image`}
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
                <p className="text-sm text-on-surface-variant">
                  No preview available for this file.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Render status strip */}
        {(rendering || renderError || (!render && onRequestRender)) && (
          <div className="flex-none px-4 py-2.5 bg-surface-container-low border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {rendering ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
                  <span className="text-xs text-on-surface-variant truncate">
                    Rendering full RAW image
                    {renderStage ? ` — ${renderStage.replace(/-/g, " ")}` : ""}
                    {renderProgress ? ` (${Math.round(renderProgress)}%)` : ""}
                  </span>
                </>
              ) : renderError ? (
                <span className="text-xs text-error font-medium truncate">
                  {renderError}
                </span>
              ) : (
                <span className="text-xs text-on-surface-variant truncate">
                  {preview
                    ? "Showing the embedded camera preview. Render the full RAW image for maximum quality."
                    : "Render the full RAW image to view it."}
                </span>
              )}
            </div>
            {!rendering && !renderError && onRequestRender && (
              <button
                onClick={onRequestRender}
                className="flex items-center gap-1.5 bg-primary text-on-primary font-bold px-3 py-1.5 rounded-lg text-xs active:scale-[0.98] transition-all cursor-pointer border-0 shrink-0"
              >
                <MdPhotoCamera className="text-base" />
                <span>Render full RAW</span>
              </button>
            )}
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
    </ViewerShell>
  );
}

/**
 * Paint the decoded RAW pixels into a visible canvas. The decoder already
 * applied orientation (userFlip: -1), so no extra rotation is needed.
 */
function RenderedCanvas({
  render,
  zoomScale,
  altText,
}: {
  render: RawRenderResult;
  zoomScale: number;
  altText: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const imageData = rawRenderToImageData(render);
    if (!imageData) return;
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.putImageData(imageData, 0, 0);
  }, [render]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={altText}
      onDragStart={(e) => e.preventDefault()}
      style={{
        maxHeight: `calc((100vh - 16rem) * ${zoomScale})`,
        maxWidth: "100%",
        width: "auto",
        height: "auto",
        transition: "max-width 0.15s ease-out, max-height 0.15s ease-out",
      }}
      className="object-contain rounded-xl select-none outline-none focus:outline-none border-0"
    />
  );
}

/**
 * Load an image URL (blob URL of the embedded preview) into an HTMLImageElement
 * so it can be re-encoded to another format via a canvas.
 */
function loadImageElement(url: string | null): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!url) {
      reject(new Error("preview-url-unavailable"));
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("preview-load-failed"));
    img.src = url;
  });
}

/* ------------------------------------------------------------------ */
/*  Export menu item (matches the MDB/Geo viewer dashboards)          */
/* ------------------------------------------------------------------ */

function ExportItem({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high/40 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {label}
    </button>
  );
}
