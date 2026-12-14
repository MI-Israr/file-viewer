"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  FitsDocument,
  FitsImageData,
  FitsTableData,
  FitsHdu,
} from "@/utils/fits/types";
import { extractWcs } from "@/utils/fits/fitsParser";
import FitsHduNavigator from "./FitsHduNavigator";
import FitsHeaderPanel from "./FitsHeaderPanel";
import FitsImageViewer from "./FitsImageViewer";
import FitsHistogram from "./FitsHistogram";
import FitsTableViewer from "./FitsTableViewer";
import FitsCubeControls from "./FitsCubeControls";
import FitsOverviewPanel from "./FitsOverviewPanel";

interface FitsViewerDashboardProps {
  data: FitsDocument;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample: boolean;
  workerRef: React.RefObject<Worker | null>;
}

export type StretchMode = "linear" | "log" | "sqrt" | "asinh";

export default function FitsViewerDashboard({
  data,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample,
  workerRef,
}: FitsViewerDashboardProps) {
  const [selectedHduIndex, setSelectedHduIndex] = useState(0);
  const [imageData, setImageData] = useState<FitsImageData | null>(null);
  const [tableData, setTableData] = useState<FitsTableData | null>(null);
  const [tablePage, setTablePage] = useState(0);
  const [sliceIndex, setSliceIndex] = useState(0);
  const [stretch, setStretch] = useState<StretchMode>("linear");
  const [percentileClip, setPercentileClip] = useState<[number, number]>([
    1, 99,
  ]);
  const [imageLoading, setImageLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [tableError, setTableError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "overview" | "image" | "header" | "table" | "wcs"
  >("overview");

  const selectedHdu: FitsHdu | undefined = data.hdus.find(
    (h) => h.index === selectedHduIndex,
  );

  // Determine the best initial tab when HDU changes
  useEffect(() => {
    if (!selectedHdu) return;
    if (selectedHdu.imageMetadata?.hasData) {
      setActiveTab("image");
    } else if (selectedHdu.tableMetadata) {
      setActiveTab("table");
    } else {
      setActiveTab("header");
    }
    setSliceIndex(0);
    setImageData(null);
    setTableData(null);
    setTablePage(0);
    setImageError(null);
    setTableError(null);
  }, [selectedHduIndex, selectedHdu]);

  // Request image data when image tab is active
  const requestImage = useCallback(
    (hduIdx: number, slice: number) => {
      const worker = workerRef.current;
      if (!worker) return;
      setImageLoading(true);
      setImageError(null);
      worker.postMessage({
        type: "decodeImage",
        hduIndex: hduIdx,
        sliceIndex: slice,
        maxDimension: 2048,
      });
    },
    [workerRef],
  );

  // Request table data when table tab is active
  const requestTable = useCallback(
    (hduIdx: number, offset: number, limit: number = 50) => {
      const worker = workerRef.current;
      if (!worker) return;
      setTableLoading(true);
      setTableError(null);
      worker.postMessage({
        type: "decodeTable",
        hduIndex: hduIdx,
        offset,
        limit,
      });
    },
    [workerRef],
  );

  // Listen for worker messages (image/table data)
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    const handler = (e: MessageEvent) => {
      const msg = e.data;
      if (msg.status === "imageReady" && msg.data) {
        setImageData(msg.data as FitsImageData);
        setImageLoading(false);
      } else if (msg.status === "tableReady" && msg.data) {
        setTableData(msg.data as FitsTableData);
        setTableLoading(false);
      } else if (msg.status === "error" && msg.reason) {
        // Distinguish image vs table errors based on current loading state
        if (imageLoading) {
          setImageError(msg.reason);
          setImageLoading(false);
        } else if (tableLoading) {
          setTableError(msg.reason);
          setTableLoading(false);
        }
      }
    };

    worker.addEventListener("message", handler);
    return () => worker.removeEventListener("message", handler);
  }, [workerRef, imageLoading, tableLoading]);

  // Auto-request image data when switching to image tab
  useEffect(() => {
    if (
      activeTab === "image" &&
      selectedHdu?.imageMetadata?.hasData &&
      !imageData &&
      !imageLoading
    ) {
      requestImage(selectedHduIndex, sliceIndex);
    }
  }, [
    activeTab,
    selectedHdu,
    imageData,
    imageLoading,
    selectedHduIndex,
    sliceIndex,
    requestImage,
  ]);

  // Auto-request table data when switching to table tab
  useEffect(() => {
    if (
      activeTab === "table" &&
      selectedHdu?.tableMetadata &&
      !tableData &&
      !tableLoading
    ) {
      requestTable(selectedHduIndex, tablePage * 50);
    }
  }, [
    activeTab,
    selectedHdu,
    tableData,
    tableLoading,
    selectedHduIndex,
    tablePage,
    requestTable,
  ]);

  // Re-request image when slice changes
  const handleSliceChange = useCallback(
    (newSlice: number) => {
      setSliceIndex(newSlice);
      setImageData(null);
      requestImage(selectedHduIndex, newSlice);
    },
    [selectedHduIndex, requestImage],
  );

  const handleTablePageChange = useCallback(
    (newPage: number) => {
      setTablePage(newPage);
      setTableData(null);
      requestTable(selectedHduIndex, newPage * 50);
    },
    [selectedHduIndex, requestTable],
  );

  const wcs = selectedHdu ? extractWcs(selectedHdu.headerMap) : null;

  const hduTypeLabel = (hdu: FitsHdu): string => {
    switch (hdu.type) {
      case "primary":
        return "Primary";
      case "image":
        return "Image";
      case "bintable":
        return "BinTable";
      case "asciitable":
        return "AsciiTable";
      default:
        return "Unknown";
    }
  };

  const hduDimensions = (hdu: FitsHdu): string => {
    if (hdu.imageMetadata?.dimensions.length) {
      return hdu.imageMetadata.dimensions.join(" × ");
    }
    if (hdu.tableMetadata) {
      return `${hdu.tableMetadata.rowCount} rows`;
    }
    return "—";
  };

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* Top bar */}
      <div className="sticky top-0 z-10 border-b border-outline-variant bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-on-surface-variant transition hover:bg-surface-variant/20"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <div className="flex-1 truncate">
            <span className="text-sm font-semibold">{filename}</span>
            <span className="ml-2 text-xs text-on-surface-variant">
              {(filesize / 1024).toFixed(1)} KB · {data.hdus.length} HDU
              {data.hdus.length !== 1 ? "s" : ""} · {data.parseTimeMs}ms parse
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Warnings */}
        {data.warnings.length > 0 && (
          <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
            <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
              {data.warnings.length} warning
              {data.warnings.length !== 1 ? "s" : ""} detected
            </p>
            <ul className="mt-1 space-y-0.5 text-xs text-amber-600/80 dark:text-amber-400/80">
              {data.warnings.slice(0, 5).map((w, i) => (
                <li key={i}>
                  {w.hduIndex !== undefined ? `HDU ${w.hduIndex}: ` : ""}
                  {w.message}
                </li>
              ))}
              {data.warnings.length > 5 && (
                <li>... and {data.warnings.length - 5} more</li>
              )}
            </ul>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          {/* Left: HDU Navigator */}
          <div className="lg:sticky lg:top-20 lg:self-start">
            <FitsHduNavigator
              hdus={data.hdus}
              selectedIndex={selectedHduIndex}
              onSelect={setSelectedHduIndex}
              hduTypeLabel={hduTypeLabel}
              hduDimensions={hduDimensions}
            />
          </div>

          {/* Right: Main content with tabs */}
          <div className="min-w-0">
            {/* Tab bar */}
            <div className="mb-4 flex flex-wrap gap-1 border-b border-outline-variant">
              {(
                [
                  ["overview", "Overview"],
                  ["image", "Image"],
                  ["header", "Header"],
                  ["table", "Table"],
                  ["wcs", "WCS"],
                ] as const
              ).map(([key, label]) => {
                const disabled =
                  (key === "image" && !selectedHdu?.imageMetadata?.hasData) ||
                  (key === "table" && !selectedHdu?.tableMetadata) ||
                  (key === "wcs" && !wcs?.hasWcs);
                return (
                  <button
                    key={key}
                    onClick={() => !disabled && setActiveTab(key)}
                    disabled={disabled}
                    className={`relative px-4 py-2 text-sm font-medium transition ${
                      activeTab === key
                        ? "text-primary"
                        : disabled
                          ? "text-on-surface-variant/30"
                          : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {label}
                    {activeTab === key && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-primary" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab content */}
            {activeTab === "overview" && (
              <FitsOverviewPanel
                document={data}
                selectedHdu={selectedHdu}
                hduTypeLabel={hduTypeLabel}
                hduDimensions={hduDimensions}
              />
            )}

            {activeTab === "image" && selectedHdu?.imageMetadata && (
              <div className="space-y-4">
                {/* Cube controls if NAXIS > 2 */}
                {selectedHdu.imageMetadata.naxis > 2 && (
                  <FitsCubeControls
                    dimensions={selectedHdu.imageMetadata.dimensions}
                    sliceIndex={sliceIndex}
                    onSliceChange={handleSliceChange}
                  />
                )}

                <FitsImageViewer
                  imageData={imageData}
                  loading={imageLoading}
                  error={imageError}
                  stretch={stretch}
                  onStretchChange={setStretch}
                  percentileClip={percentileClip}
                  onPercentileClipChange={setPercentileClip}
                  bitpix={selectedHdu.imageMetadata.bitpix}
                  originalDimensions={selectedHdu.imageMetadata.dimensions}
                  bscale={selectedHdu.imageMetadata.bscale}
                  bzero={selectedHdu.imageMetadata.bzero}
                />

                {imageData && (
                  <FitsHistogram
                    pixels={imageData.pixels}
                    min={imageData.min}
                    max={imageData.max}
                  />
                )}
              </div>
            )}

            {activeTab === "header" && selectedHdu && (
              <FitsHeaderPanel header={selectedHdu.header} />
            )}

            {activeTab === "table" && selectedHdu?.tableMetadata && (
              <FitsTableViewer
                tableData={tableData}
                loading={tableLoading}
                error={tableError}
                onPageChange={handleTablePageChange}
                currentPage={tablePage}
                rowsPerPage={50}
              />
            )}

            {activeTab === "wcs" && wcs && (
              <div className="rounded-lg border border-outline-variant bg-surface p-4">
                <h3 className="mb-3 text-sm font-semibold">
                  World Coordinate System
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {wcs.ctype1 && <WcsField label="CTYPE1" value={wcs.ctype1} />}
                  {wcs.ctype2 && <WcsField label="CTYPE2" value={wcs.ctype2} />}
                  {wcs.crpix1 !== undefined && (
                    <WcsField label="CRPIX1" value={wcs.crpix1.toString()} />
                  )}
                  {wcs.crpix2 !== undefined && (
                    <WcsField label="CRPIX2" value={wcs.crpix2.toString()} />
                  )}
                  {wcs.crval1 !== undefined && (
                    <WcsField label="CRVAL1" value={wcs.crval1.toString()} />
                  )}
                  {wcs.crval2 !== undefined && (
                    <WcsField label="CRVAL2" value={wcs.crval2.toString()} />
                  )}
                  {wcs.cdelt1 !== undefined && (
                    <WcsField label="CDELT1" value={wcs.cdelt1.toString()} />
                  )}
                  {wcs.cdelt2 !== undefined && (
                    <WcsField label="CDELT2" value={wcs.cdelt2.toString()} />
                  )}
                  {wcs.cunit1 && <WcsField label="CUNIT1" value={wcs.cunit1} />}
                  {wcs.cunit2 && <WcsField label="CUNIT2" value={wcs.cunit2} />}
                  {wcs.cd1_1 !== undefined && (
                    <WcsField label="CD1_1" value={wcs.cd1_1.toString()} />
                  )}
                  {wcs.cd1_2 !== undefined && (
                    <WcsField label="CD1_2" value={wcs.cd1_2.toString()} />
                  )}
                  {wcs.cd2_1 !== undefined && (
                    <WcsField label="CD2_1" value={wcs.cd2_1.toString()} />
                  )}
                  {wcs.cd2_2 !== undefined && (
                    <WcsField label="CD2_2" value={wcs.cd2_2.toString()} />
                  )}
                </div>
                <p className="mt-4 text-xs text-on-surface-variant">
                  WCS metadata is displayed as-is from the FITS header. Full
                  celestial coordinate transformation (pixel → RA/Dec) is not
                  performed in this version.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function WcsField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-outline-variant/50 px-3 py-2">
      <span className="font-mono text-xs text-on-surface-variant">{label}</span>
      <span className="font-mono text-sm">{value}</span>
    </div>
  );
}
