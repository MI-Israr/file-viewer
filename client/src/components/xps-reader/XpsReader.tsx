"use client";

/**
 * XpsReader — Full-featured XPS/OXPS document reader with:
 * 1. Page thumbnails (lazy-loaded slidebar)
 * 2. Single-page mode
 * 3. Continuous scrolling mode
 * 4. Previous/Next/First/Last page navigation
 * 5. Page counter & jump to page
 * 6. Zoom in/out/reset (50% default)
 * 7. Fit width (Fit W)
 * 8. Fit page (Fit Page)
 * 9. Rotate clockwise/counter-clockwise
 * 10. Text search & highlight
 * 11. Text selection/copy
 * 12. Document properties (Info modal)
 * 13. Page dimensions/orientation
 * 14. Full-screen reader
 * 15. Keyboard navigation & mobile swipe
 * 16. Print page
 * 17. Extract text (.txt)
 * 18. Extract images gallery
 * 19. Export to PDF
 * 20. XPS vs OXPS format detection
 * 21. Bookmark current page & Bookmark manager modal
 * 22. Remember reading position
 * 23. Custom sleek scrollbars matching DBF viewer
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  MdChevronLeft,
  MdChevronRight,
  MdZoomIn,
  MdZoomOut,
  MdRotateLeft,
  MdRotateRight,
  MdFullscreen,
  MdFullscreenExit,
  MdSearch,
  MdBookmark,
  MdBookmarkBorder,
  MdOutlineBookmark,
  MdInfoOutline,
  MdTextSnippet,
  MdImage,
  MdPrint,
  MdClose,
  MdWarningAmber,
  MdDownload,
  MdArrowBack,
  MdViewModule,
  MdViewAgenda,
  MdHeight,
  MdWidthNormal,
  MdPictureAsPdf,
} from "react-icons/md";
import type {
  XpsDocumentModel,
  XpsPageModel,
  XpsReaderMode,
  XpsFitMode,
  XpsProgress,
  XpsPageRenderModel,
  XpsSearchResults,
  XpsImageResource,
} from "@/types/xpsDocument";
import {
  computeXpsFingerprint,
  loadXpsProgress,
  saveXpsProgress,
  createDefaultXpsProgress,
} from "@/utils/xpsReaderStorage";
import { formatBytes, formatDimensions } from "@/utils/xpsUtils";
import { exportXpsToPdf } from "@/utils/xpsPdfExport";

interface XpsReaderProps {
  document: XpsDocumentModel;
  fileObject: File | null;
  workerRef: React.RefObject<Worker | null>;
  onReset: () => void;
}

const MIN_ZOOM = 25;
const MAX_ZOOM = 400;
const ZOOM_STEP = 25;
const DEFAULT_ZOOM = 50;
const PAGE_CACHE_WINDOW = 3;
const THUMBNAIL_WIDTH = 140;

function getPageStyle(
  pageWidth: number,
  pageHeight: number,
  fit: XpsFitMode,
  z: number,
  rot: number,
): React.CSSProperties {
  const isRotated = rot === 90 || rot === 270;
  const w = isRotated ? pageHeight : pageWidth;
  const h = isRotated ? pageWidth : pageHeight;
  const aspectRatio = `${w} / ${h}`;
  const rotationTransform = rot ? `rotate(${rot}deg)` : undefined;

  if (fit === "width") {
    return {
      width: "100%",
      maxWidth: "100%",
      height: "auto",
      aspectRatio,
      transform: rotationTransform,
    };
  }

  if (fit === "page") {
    return {
      maxWidth: "100%",
      maxHeight: "calc(100vh - 140px)",
      width: `min(100%, calc((100vh - 140px) * ${w / h}))`,
      height: "auto",
      aspectRatio,
      transform: rotationTransform,
    };
  }

  // Manual zoom
  const scale = z / 100;
  const targetW = Math.round(w * scale);
  const targetH = Math.round(h * scale);

  return {
    width: `${targetW}px`,
    height: `${targetH}px`,
    minWidth: `${targetW}px`,
    minHeight: `${targetH}px`,
    aspectRatio,
    transform: rotationTransform,
  };
}

export default function XpsReader({
  document: doc,
  fileObject,
  workerRef,
  onReset,
}: XpsReaderProps) {
  const {
    format,
    pageCount,
    pages,
    metadata,
    resources,
    signatures,
    compressedSize,
    warnings,
  } = doc;

  // ─── Reader State ──────────────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(0);
  const [readerMode, setReaderMode] = useState<XpsReaderMode>("single");
  const [fitMode, setFitMode] = useState<XpsFitMode>("manual");
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [rotation, setRotation] = useState(0);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<XpsSearchResults | null>(
    null,
  );
  const [showImages, setShowImages] = useState(false);
  const [showTextExtract, setShowTextExtract] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resumeToast, setResumeToast] = useState<string | null>(null);

  // ─── PDF Export State ──────────────────────────────────────────────────
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfExportProgress, setPdfExportProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [pdfExportError, setPdfExportError] = useState<string | null>(null);

  // ─── Page Cache & Refs ────────────────────────────────────────────────
  const pageCacheRef = useRef<Map<number, XpsPageRenderModel>>(new Map());
  const thumbnailCacheRef = useRef<Map<number, string>>(new Map());
  const imageCacheRef = useRef<Map<string, string>>(new Map());
  const requestIdRef = useRef(0);
  const fingerprintRef = useRef<string | null>(null);
  const progressRef = useRef<XpsProgress | null>(null);
  const readerAreaRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const wheelDebounceRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [pageVersion, setPageVersion] = useState(0);
  const [thumbVersion, setThumbVersion] = useState(0);

  // ─── Initialize progress from localStorage ─────────────────────────────
  useEffect(() => {
    if (!fileObject) return;
    let cancelled = false;
    computeXpsFingerprint(fileObject).then((fp) => {
      if (cancelled) return;
      fingerprintRef.current = fp;
      const saved = loadXpsProgress(fp);
      if (saved) {
        progressRef.current = saved;
        if (saved.currentPage > 0 && saved.currentPage < pageCount) {
          setCurrentPage(saved.currentPage);
          setResumeToast(`Resumed at page ${saved.currentPage + 1}`);
          setTimeout(() => setResumeToast(null), 4000);
        }
        if (saved.bookmarks?.length > 0) setBookmarks(saved.bookmarks);
        if (saved.readerMode) setReaderMode(saved.readerMode);
        if (saved.fitMode) setFitMode(saved.fitMode);
        if (saved.zoom) setZoom(saved.zoom);
        if (saved.rotation) setRotation(saved.rotation);
      } else {
        progressRef.current = createDefaultXpsProgress(
          "single",
          "manual",
          DEFAULT_ZOOM,
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fileObject, pageCount]);

  // ─── Save Progress ──────────────────────────────────────────────────────
  const saveCurrentProgress = useCallback(
    (
      page: number,
      marks: number[],
      mode: XpsReaderMode,
      fit: XpsFitMode,
      z: number,
      rot: number,
    ) => {
      if (!fingerprintRef.current) return;
      saveXpsProgress(fingerprintRef.current, {
        currentPage: page,
        readerMode: mode,
        fitMode: fit,
        zoom: z,
        rotation: rot,
        bookmarks: marks,
        updatedAt: Date.now(),
      });
    },
    [],
  );

  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveCurrentProgress(
        currentPage,
        bookmarks,
        readerMode,
        fitMode,
        zoom,
        rotation,
      );
    }, 1000);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [
    currentPage,
    bookmarks,
    readerMode,
    fitMode,
    zoom,
    rotation,
    saveCurrentProgress,
  ]);

  // ─── Page Request ──────────────────────────────────────────────────────
  const requestPage = useCallback(
    (pageIndex: number): XpsPageRenderModel | null => {
      if (pageIndex < 0 || pageIndex >= pageCount) return null;
      if (pageCacheRef.current.has(pageIndex)) {
        return pageCacheRef.current.get(pageIndex)!;
      }
      const reqId = ++requestIdRef.current;
      workerRef.current?.postMessage({
        type: "GET_PAGE",
        requestId: reqId,
        pageIndex,
      });
      return null;
    },
    [pageCount, workerRef],
  );

  // Request current page + preload window
  useEffect(() => {
    const pagesToKeep = new Set<number>();
    const preloadStart = Math.max(0, currentPage - PAGE_CACHE_WINDOW);
    const preloadEnd = Math.min(pageCount - 1, currentPage + PAGE_CACHE_WINDOW);
    for (let i = preloadStart; i <= preloadEnd; i++) {
      pagesToKeep.add(i);
      requestPage(i);
    }

    if (readerMode === "single") {
      for (const [idx] of pageCacheRef.current) {
        if (!pagesToKeep.has(idx)) {
          pageCacheRef.current.delete(idx);
        }
      }
    }
  }, [currentPage, pageCount, readerMode, requestPage]);

  // ─── Continuous Mode Scroll Observer ───────────────────────────────────
  useEffect(() => {
    if (readerMode !== "continuous") return;
    const container = readerAreaRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let maxRatio = 0;
        let visibleIdx = -1;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > maxRatio) {
            maxRatio = entry.intersectionRatio;
            const idx = Number((entry.target as HTMLElement).dataset.pageIdx);
            if (!isNaN(idx)) {
              visibleIdx = idx;
            }
          }
        }
        if (visibleIdx !== -1 && visibleIdx !== currentPage) {
          setCurrentPage(visibleIdx);
        }
      },
      {
        root: container,
        threshold: [0.1, 0.3, 0.5, 0.7, 0.9],
      },
    );

    const pageElements = container.querySelectorAll("[data-page-idx]");
    pageElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [readerMode, pageCount, currentPage]);

  // ─── Worker Message Handler ─────────────────────────────────────────────
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    const handler = (e: MessageEvent) => {
      const msg = e.data;
      if (msg.type === "PAGE_RENDER_MODEL") {
        pageCacheRef.current.set(msg.model.pageIndex, msg.model);
        setPageVersion((v) => v + 1);
      } else if (msg.type === "THUMBNAIL_DATA") {
        thumbnailCacheRef.current.set(msg.data.pageIndex, msg.data.url);
        setThumbVersion((v) => v + 1);
      } else if (msg.type === "SEARCH_RESULTS") {
        setSearchResults(msg.results);
      } else if (msg.type === "IMAGE_DATA") {
        imageCacheRef.current.set(msg.data.partName, msg.data.url);
      }
    };

    worker.addEventListener("message", handler);
    return () => worker.removeEventListener("message", handler);
  }, [workerRef]);

  // ─── Navigation ─────────────────────────────────────────────────────────
  const scrollToPage = useCallback(
    (pageIndex: number, smooth = true) => {
      const target = Math.max(0, Math.min(pageCount - 1, pageIndex));
      setCurrentPage(target);
      if (readerMode === "continuous") {
        const el = readerAreaRef.current?.querySelector(
          `[data-page-idx="${target}"]`,
        );
        if (el) {
          el.scrollIntoView({
            behavior: smooth ? "smooth" : "auto",
            block: "start",
          });
        }
      }
    },
    [pageCount, readerMode],
  );

  const switchReaderMode = (newMode: XpsReaderMode) => {
    setReaderMode(newMode);
    if (newMode === "continuous") {
      setTimeout(() => {
        scrollToPage(currentPage, false);
      }, 50);
    }
  };

  const goNext = useCallback(() => {
    scrollToPage(currentPage + 1);
  }, [currentPage, scrollToPage]);

  const goPrev = useCallback(() => {
    scrollToPage(currentPage - 1);
  }, [currentPage, scrollToPage]);

  const goFirst = () => scrollToPage(0);
  const goLast = () => scrollToPage(pageCount - 1);

  // ─── Keyboard Navigation ─────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "Home") {
        e.preventDefault();
        goFirst();
      } else if (e.key === "End") {
        e.preventDefault();
        goLast();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setFitMode("manual");
        setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP));
      } else if (e.key === "-") {
        e.preventDefault();
        setFitMode("manual");
        setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP));
      } else if (e.key === "0") {
        e.preventDefault();
        setZoom(DEFAULT_ZOOM);
        setFitMode("manual");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goNext, goPrev, pageCount]);

  // ─── Mouse Wheel Navigation (Single Mode) ────────────────────────────────
  useEffect(() => {
    const area = readerAreaRef.current;
    if (!area || readerMode !== "single") return;

    const handler = (e: WheelEvent) => {
      if (!area.contains(e.target as Node)) return;
      const canScrollDown = area.scrollHeight > area.clientHeight + 2;
      const canScrollUp = area.scrollTop > 2;
      if (
        canScrollDown &&
        e.deltaY > 0 &&
        area.scrollTop + area.clientHeight < area.scrollHeight - 2
      )
        return;
      if (canScrollUp && e.deltaY < 0) return;

      if (wheelDebounceRef.current) return;
      e.preventDefault();
      if (e.deltaY > 0) goNext();
      else if (e.deltaY < 0) goPrev();
      wheelDebounceRef.current = window.setTimeout(() => {
        wheelDebounceRef.current = null;
      }, 300);
    };

    area.addEventListener("wheel", handler, { passive: false });
    return () => {
      area.removeEventListener("wheel", handler);
      if (wheelDebounceRef.current) clearTimeout(wheelDebounceRef.current);
    };
  }, [goNext, goPrev, readerMode]);

  // ─── Mobile Swipe ────────────────────────────────────────────────────────
  useEffect(() => {
    const area = readerAreaRef.current;
    if (!area || readerMode !== "single") return;

    const onStart = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      touchStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const onEnd = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      const start = touchStartRef.current;
      if (!start) return;
      touchStartRef.current = null;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      if (absDx < 50 || absDy > absDx) return;
      if (dx < 0) goNext();
      else goPrev();
    };

    area.addEventListener("pointerdown", onStart);
    area.addEventListener("pointerup", onEnd);
    return () => {
      area.removeEventListener("pointerdown", onStart);
      area.removeEventListener("pointerup", onEnd);
    };
  }, [goNext, goPrev, readerMode]);

  // ─── Fullscreen ──────────────────────────────────────────────────────────
  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container
        .requestFullscreen?.()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen?.()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // ─── Zoom & Fit Controls ────────────────────────────────────────────────
  const zoomIn = () => {
    setFitMode("manual");
    setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP));
  };
  const zoomOut = () => {
    setFitMode("manual");
    setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP));
  };
  const resetZoom = () => {
    setZoom(DEFAULT_ZOOM);
    setFitMode("manual");
  };
  const fitWidth = () => {
    setFitMode("width");
  };
  const fitPage = () => {
    setFitMode("page");
  };

  // ─── Rotation ────────────────────────────────────────────────────────────
  const rotateCW = () => setRotation((r) => (r + 90) % 360);
  const rotateCCW = () => setRotation((r) => (r + 270) % 360);

  // ─── Bookmark ─────────────────────────────────────────────────────────────
  const toggleBookmark = () => {
    setBookmarks((prev) =>
      prev.includes(currentPage)
        ? prev.filter((p) => p !== currentPage)
        : [...prev, currentPage].sort((a, b) => a - b),
    );
  };
  const isBookmarked = bookmarks.includes(currentPage);

  // ─── Search ────────────────────────────────────────────────────────────────
  const performSearch = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }
    const reqId = ++requestIdRef.current;
    workerRef.current?.postMessage({
      type: "SEARCH_TEXT",
      requestId: reqId,
      query: query.trim(),
    });
  };

  // ─── Print ────────────────────────────────────────────────────────────────
  const handlePrint = () => {
    const renderModel = pageCacheRef.current.get(currentPage);
    if (!renderModel) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html><head><title>Print Page ${currentPage + 1}</title>
      <style>body{margin:0;display:flex;justify-content:center;align-items:center;padding:20px;}svg{max-width:100%;height:auto;}</style>
      </head><body>${renderModel.svg}</body></html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    setTimeout(() => printWindow.close(), 500);
  };

  // ─── Extract Text ──────────────────────────────────────────────────────────
  const handleExtractText = () => {
    let text = "";
    for (const page of pages) {
      text += `--- Page ${page.index + 1} ---\n\n`;
      for (const item of page.textItems) {
        text += item.text + "\n";
      }
      text += "\n";
    }
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `document-text.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ─── Export to PDF ─────────────────────────────────────────────────────────
  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setPdfExportError(null);
    setPdfExportProgress({ current: 0, total: pageCount });
    try {
      const baseName = fileObject?.name || "document.xps";
      await exportXpsToPdf({
        doc,
        worker: workerRef.current,
        pageCache: pageCacheRef.current,
        filename: baseName,
        onProgress: (current, total) => {
          setPdfExportProgress({ current, total });
        },
      });
    } catch (err: unknown) {
      setPdfExportError(
        err instanceof Error
          ? err.message
          : "Failed to export document as PDF.",
      );
    } finally {
      setIsExportingPdf(false);
      setPdfExportProgress(null);
    }
  };

  // ─── Cleanup on Unmount ──────────────────────────────────────────────────
  useEffect(() => {
    const pageCache = pageCacheRef.current;
    const thumbCache = thumbnailCacheRef.current;
    const imgCache = imageCacheRef.current;
    return () => {
      for (const url of thumbCache.values()) URL.revokeObjectURL(url);
      for (const url of imgCache.values()) URL.revokeObjectURL(url);
      pageCache.clear();
      thumbCache.clear();
      imgCache.clear();
    };
  }, []);

  const currentPageInfo = pages[currentPage];

  return (
    <div
      ref={containerRef}
      className="flex flex-col h-full bg-background text-on-surface select-none relative overflow-hidden"
    >
      {/* ─── Top Bar ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-3 md:px-6 py-2.5 border-b border-outline-variant/20 bg-surface text-on-surface text-xs md:text-sm select-none gap-2">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <button
            onClick={onReset}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-outline-variant/30 hover:bg-surface-container transition-colors text-on-surface font-medium cursor-pointer"
            aria-label="Back to file upload"
          >
            <MdArrowBack className="text-lg" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div className="min-w-0 truncate">
            <span className="font-semibold">{format.toUpperCase()}</span>
            <span className="text-on-surface-variant ml-2">
              {pageCount} pages
            </span>
            <span className="text-on-surface-variant ml-2">
              {formatBytes(compressedSize)}
            </span>
            {currentPageInfo && (
              <span className="ml-2 text-primary hidden md:inline">
                {currentPageInfo.orientation}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs md:text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 shadow-xs cursor-pointer border-0"
            aria-label="Export document as PDF"
          >
            <MdPictureAsPdf className="text-base" />
            <span>Export to PDF</span>
          </button>
        </div>
      </div>

      {/* ─── Toolbar ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-outline-variant/20 bg-surface-container overflow-x-auto custom-scrollbar">
        <XpsToolbarButton
          active={showThumbnails}
          onClick={() => setShowThumbnails((s) => !s)}
          icon={<MdViewModule className="text-lg" />}
          label="Pages"
          ariaLabel="Toggle thumbnails"
        />
        <XpsDivider />
        <XpsToolbarButton
          active={readerMode === "single"}
          onClick={() => switchReaderMode("single")}
          icon={<MdViewModule className="text-lg" />}
          label="Single"
          ariaLabel="Single page mode"
        />
        <XpsToolbarButton
          active={readerMode === "continuous"}
          onClick={() => switchReaderMode("continuous")}
          icon={<MdViewAgenda className="text-lg" />}
          label="Scroll"
          ariaLabel="Continuous scroll mode"
        />
        <XpsDivider />
        <XpsToolbarButton
          active={fitMode === "width"}
          onClick={fitWidth}
          icon={<MdWidthNormal className="text-lg" />}
          label="Fit W"
          ariaLabel="Fit width"
        />
        <XpsToolbarButton
          active={fitMode === "page"}
          onClick={fitPage}
          icon={<MdHeight className="text-lg" />}
          label="Fit Page"
          ariaLabel="Fit page"
        />
        <XpsDivider />
        <XpsToolbarButton
          onClick={zoomOut}
          icon={<MdZoomOut className="text-lg" />}
          label=""
          ariaLabel="Zoom out"
          disabled={zoom <= MIN_ZOOM}
        />
        <button
          onClick={resetZoom}
          className="px-2 py-1 text-xs font-mono font-medium text-on-surface-variant hover:bg-surface-container-high rounded min-w-[3.5rem] text-center cursor-pointer border-0 bg-transparent"
          aria-label={`Current Zoom: ${zoom}%, click to reset to 50%`}
          title="Reset zoom to 50%"
        >
          {zoom}%
        </button>
        <XpsToolbarButton
          onClick={zoomIn}
          icon={<MdZoomIn className="text-lg" />}
          label=""
          ariaLabel="Zoom in"
          disabled={zoom >= MAX_ZOOM}
        />
        <XpsDivider />
        <XpsToolbarButton
          onClick={rotateCCW}
          icon={<MdRotateLeft className="text-lg" />}
          label=""
          ariaLabel="Rotate counter-clockwise"
        />
        <XpsToolbarButton
          onClick={rotateCW}
          icon={<MdRotateRight className="text-lg" />}
          label=""
          ariaLabel="Rotate clockwise"
        />
        <XpsDivider />
        <XpsToolbarButton
          active={showSearch}
          onClick={() => setShowSearch((s) => !s)}
          icon={<MdSearch className="text-lg" />}
          label=""
          ariaLabel="Toggle search"
        />
        <XpsToolbarButton
          active={isBookmarked}
          onClick={toggleBookmark}
          icon={
            isBookmarked ? (
              <MdBookmark className="text-lg text-primary" />
            ) : (
              <MdBookmarkBorder className="text-lg" />
            )
          }
          label=""
          ariaLabel={
            isBookmarked ? "Remove bookmark" : "Bookmark current page"
          }
        />
        <XpsToolbarButton
          active={showBookmarks}
          onClick={() => setShowBookmarks((s) => !s)}
          icon={<MdOutlineBookmark className="text-lg" />}
          label=""
          ariaLabel="Show bookmarks"
        />
        <XpsDivider />
        <XpsToolbarButton
          onClick={() => setShowInfo(true)}
          icon={<MdInfoOutline className="text-lg" />}
          label=""
          ariaLabel="Document info"
        />
        <XpsToolbarButton
          onClick={() => setShowImages(true)}
          icon={<MdImage className="text-lg" />}
          label=""
          ariaLabel="Extract images"
        />
        <XpsToolbarButton
          onClick={() => setShowTextExtract(true)}
          icon={<MdTextSnippet className="text-lg" />}
          label=""
          ariaLabel="Extract text"
        />
        <XpsToolbarButton
          onClick={handleExportPdf}
          icon={<MdPictureAsPdf className="text-lg" />}
          label="PDF"
          ariaLabel="Export as PDF"
          disabled={isExportingPdf}
        />
        <XpsToolbarButton
          onClick={handlePrint}
          icon={<MdPrint className="text-lg" />}
          label=""
          ariaLabel="Print current page"
        />
        <XpsDivider />
        <XpsToolbarButton
          onClick={toggleFullscreen}
          icon={
            isFullscreen ? (
              <MdFullscreenExit className="text-lg" />
            ) : (
              <MdFullscreen className="text-lg" />
            )
          }
          label=""
          ariaLabel="Toggle fullscreen"
        />
      </div>

      {/* ─── Search Bar ─────────────────────────────────────────────────── */}
      {showSearch && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-outline-variant/20 bg-surface-container-low">
          <MdSearch className="text-on-surface-variant" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => performSearch(e.target.value)}
            placeholder="Search document text..."
            className="flex-1 bg-transparent text-sm text-on-surface placeholder-on-surface-variant/50 focus:outline-none"
            autoFocus
          />
          {searchResults && (
            <span className="text-xs text-on-surface-variant">
              {searchResults.totalMatches} matches
            </span>
          )}
          <button
            onClick={() => {
              setShowSearch(false);
              setSearchQuery("");
              setSearchResults(null);
            }}
            className="text-on-surface-variant hover:text-on-surface p-1 rounded cursor-pointer border-0 bg-transparent"
            aria-label="Close search"
          >
            <MdClose className="text-lg" />
          </button>
        </div>
      )}

      {/* ─── Search Results Panel ────────────────────────────────────────── */}
      {showSearch &&
        searchResults &&
        searchResults.results.length > 0 && (
          <div className="max-h-48 overflow-y-auto custom-scrollbar border-b border-outline-variant/20 bg-surface p-2 space-y-1">
            {searchResults.results.map((r, i) => (
              <button
                key={i}
                onClick={() => scrollToPage(r.pageIndex)}
                className="w-full text-left px-3 py-1.5 rounded hover:bg-surface-container text-xs text-on-surface flex items-start gap-2 cursor-pointer border-0 bg-transparent"
              >
                <span className="font-semibold text-primary shrink-0">
                  p.{r.pageIndex + 1}:
                </span>
                <span className="text-on-surface-variant truncate">
                  {r.context}
                </span>
              </button>
            ))}
          </div>
        )}

      {/* ─── Main Content Area ───────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* ─── Thumbnail Rail (Left Slidebar) ─────────────────────────────── */}
        {showThumbnails && (
          <div className="w-36 md:w-48 border-r border-outline-variant/20 bg-surface-container-low flex flex-col shrink-0">
            <div className="flex items-center justify-between px-3 py-2 border-b border-outline-variant/20 text-xs font-medium text-on-surface-variant">
              <span>Pages ({pageCount})</span>
              <button
                onClick={() => setShowThumbnails(false)}
                className="p-1 rounded hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent text-on-surface-variant hover:text-on-surface"
                aria-label="Close thumbnails"
              >
                <MdClose className="text-sm" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
              <XpsThumbnailRail
                pageCount={pageCount}
                currentPage={currentPage}
                bookmarks={bookmarks}
                thumbnailCacheRef={thumbnailCacheRef}
                workerRef={workerRef}
                onThumbnailClick={(idx) => scrollToPage(idx)}
                thumbVersion={thumbVersion}
              />
            </div>
          </div>
        )}

        {/* ─── Reader Viewport Container (Stationary Overlays) ─────────── */}
        <div className="flex-1 relative overflow-hidden flex flex-col">
          {/* ─── Reader Scroll Area ────────────────────────────────────────── */}
          <div
            ref={readerAreaRef}
            className="flex-1 overflow-auto custom-scrollbar relative bg-surface-container-lowest select-none"
            style={{ touchAction: "pan-y" }}
            tabIndex={0}
          >
            {readerMode === "single" ? (
              /* Single Page View */
              <div className="min-w-full min-h-full w-max h-max flex items-center justify-center p-4 md:p-8 box-border">
                <div className="m-auto shrink-0">
                  <XpsPageItem
                    key={currentPage}
                    pageIndex={currentPage}
                    pageInfo={pages[currentPage]}
                    renderModel={pageCacheRef.current.get(currentPage)}
                    fitMode={fitMode}
                    zoom={zoom}
                    rotation={rotation}
                    onLoadRequest={() => requestPage(currentPage)}
                    pageVersion={pageVersion}
                  />
                </div>
              </div>
            ) : (
              /* Continuous Scrolling View */
              <div className="min-w-full min-h-full w-max h-max flex flex-col items-center gap-6 p-4 md:p-8 box-border">
                {pages.map((p, idx) => (
                  <div
                    key={idx}
                    id={`xps-page-${idx}`}
                    data-page-idx={idx}
                    className="flex flex-col items-center m-auto shrink-0"
                  >
                    <XpsPageItem
                      pageIndex={idx}
                      pageInfo={p}
                      renderModel={pageCacheRef.current.get(idx)}
                      fitMode={fitMode}
                      zoom={zoom}
                      rotation={rotation}
                      onLoadRequest={() => requestPage(idx)}
                      pageVersion={pageVersion}
                    />
                    <span className="text-xs text-on-surface-variant/60 mt-2 font-mono">
                      Page {idx + 1} of {pageCount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Navigation Overlay Buttons (Single Page Mode) - Fixed to Viewport */}
          {readerMode === "single" && (
            <>
              <button
                onClick={goPrev}
                disabled={currentPage === 0}
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-surface/85 hover:bg-surface text-on-surface p-2 rounded-full shadow-lg disabled:opacity-0 transition-opacity z-20 cursor-pointer disabled:pointer-events-none backdrop-blur-xs border border-outline-variant/30"
                aria-label="Previous page"
              >
                <MdChevronLeft className="text-2xl" />
              </button>
              <button
                onClick={goNext}
                disabled={currentPage >= pageCount - 1}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-surface/85 hover:bg-surface text-on-surface p-2 rounded-full shadow-lg disabled:opacity-0 transition-opacity z-20 cursor-pointer disabled:pointer-events-none backdrop-blur-xs border border-outline-variant/30"
                aria-label="Next page"
              >
                <MdChevronRight className="text-2xl" />
              </button>
            </>
          )}

          {/* Page Indicator Badge - Fixed to Viewport Bottom Center */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-surface/90 backdrop-blur-sm text-on-surface text-xs font-mono px-3.5 py-1 rounded-full shadow-lg border border-outline-variant/30 pointer-events-none z-20">
            {currentPage + 1} / {pageCount}
          </div>
        </div>
      </div>

      {/* ─── Resume Reading Toast ────────────────────────────────────────── */}
      {resumeToast && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-50 bg-primary text-on-primary px-4 py-2 rounded-lg shadow-lg text-xs flex items-center gap-2">
          <span>{resumeToast}</span>
          <button
            onClick={() => {
              scrollToPage(0);
              setResumeToast(null);
            }}
            className="underline font-semibold ml-2 cursor-pointer bg-transparent border-0 text-on-primary"
          >
            Start over
          </button>
        </div>
      )}

      {/* ─── PDF Export Progress Modal ───────────────────────────────────── */}
      {isExportingPdf && pdfExportProgress && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-surface text-on-surface rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-3">
            <div className="flex items-center gap-2">
              <MdPictureAsPdf className="text-2xl text-primary" />
              <h3 className="font-semibold text-sm">Exporting to PDF</h3>
            </div>
            <p className="text-xs text-on-surface-variant">
              Rendering pages and building PDF document...
            </p>
            <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-150"
                style={{
                  width: `${Math.round(
                    (pdfExportProgress.current /
                      Math.max(1, pdfExportProgress.total)) *
                      100,
                  )}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-on-surface-variant font-mono">
              <span>
                Page {pdfExportProgress.current} of {pdfExportProgress.total}
              </span>
              <span>
                {Math.round(
                  (pdfExportProgress.current /
                    Math.max(1, pdfExportProgress.total)) *
                    100,
                )}
                %
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ─── PDF Export Error Toast/Modal ────────────────────────────────── */}
      {pdfExportError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-surface text-on-surface rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-3 border border-error/40">
            <div className="flex items-center gap-2 text-error">
              <MdWarningAmber className="text-2xl" />
              <h3 className="font-semibold text-sm">PDF Export Failed</h3>
            </div>
            <p className="text-xs text-on-surface-variant">{pdfExportError}</p>
            <button
              onClick={() => setPdfExportError(null)}
              className="w-full py-1.5 bg-surface-container hover:bg-surface-container-high rounded text-xs font-medium transition-colors cursor-pointer border-0 text-on-surface"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* ─── Modals ──────────────────────────────────────────────────────── */}
      {showInfo && (
        <XpsInfoModal
          format={format}
          pageCount={pageCount}
          compressedSize={compressedSize}
          currentPageInfo={currentPageInfo}
          metadata={metadata}
          resources={resources}
          signatures={signatures}
          onClose={() => setShowInfo(false)}
        />
      )}

      {showBookmarks && (
        <XpsBookmarksModal
          bookmarks={bookmarks}
          onSelectPage={(p) => {
            scrollToPage(p);
            setShowBookmarks(false);
          }}
          onRemoveBookmark={(p) => {
            setBookmarks((prev) => prev.filter((idx) => idx !== p));
          }}
          onClose={() => setShowBookmarks(false)}
        />
      )}

      {showImages && (
        <XpsImagesModal
          workerRef={workerRef}
          imageCacheRef={imageCacheRef}
          onClose={() => setShowImages(false)}
        />
      )}

      {showTextExtract && (
        <XpsTextExtractModal
          pages={pages}
          onDownload={handleExtractText}
          onClose={() => setShowTextExtract(false)}
        />
      )}

      {/* ─── Warnings Toast ──────────────────────────────────────────────── */}
      {warnings.length > 0 && (
        <div className="absolute top-12 right-4 z-40 bg-surface-container border border-outline-variant/30 text-on-surface text-xs p-3 rounded-lg shadow-lg max-w-xs space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-primary">
            <MdWarningAmber />
            <span>Document Notes</span>
          </div>
          {warnings.map((w, i) => (
            <p key={i} className="text-on-surface-variant text-[11px]">
              {w}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Sub-Components ───────────────────────────────────────────────────────────

function XpsPageItem({
  pageIndex,
  pageInfo,
  renderModel,
  fitMode,
  zoom,
  rotation,
  onLoadRequest,
  pageVersion,
}: {
  pageIndex: number;
  pageInfo?: XpsPageModel;
  renderModel?: XpsPageRenderModel;
  fitMode: XpsFitMode;
  zoom: number;
  rotation: number;
  onLoadRequest: () => void;
  pageVersion: number;
}) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _ = pageVersion;

  useEffect(() => {
    if (!renderModel) {
      onLoadRequest();
    }
  }, [renderModel, onLoadRequest]);

  const w = pageInfo?.width || renderModel?.width || 816;
  const h = pageInfo?.height || renderModel?.height || 1056;

  const style = useMemo(
    () => getPageStyle(w, h, fitMode, zoom, rotation),
    [w, h, fitMode, zoom, rotation],
  );

  if (!renderModel) {
    return (
      <div
        className="bg-surface-container shadow-md rounded-xs flex items-center justify-center border border-outline-variant/20"
        style={style}
      >
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div
      className="bg-white shadow-xl rounded-xs transition-all duration-150 overflow-hidden border border-outline-variant/20 flex items-center justify-center shrink-0"
      style={style}
    >
      <div
        className="w-full h-full flex items-center justify-center"
        dangerouslySetInnerHTML={{ __html: renderModel.svg }}
      />
    </div>
  );
}

function XpsToolbarButton({
  active,
  onClick,
  icon,
  label,
  ariaLabel,
  disabled,
}: {
  active?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={ariaLabel}
      className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 border-0 ${
        active
          ? "bg-primary text-on-primary"
          : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
      }`}
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
}

function XpsDivider() {
  return <div className="w-px h-4 bg-outline-variant/30 mx-0.5 shrink-0" />;
}

function XpsThumbnailRail({
  pageCount,
  currentPage,
  bookmarks,
  thumbnailCacheRef,
  workerRef,
  onThumbnailClick,
  thumbVersion,
}: {
  pageCount: number;
  currentPage: number;
  bookmarks: number[];
  thumbnailCacheRef: React.RefObject<Map<number, string>>;
  workerRef: React.RefObject<Worker | null>;
  onThumbnailClick: (idx: number) => void;
  thumbVersion: number;
}) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _ = thumbVersion;
  const containerRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = Number((entry.target as HTMLElement).dataset.idx);
          if (entry.isIntersecting) {
            if (
              !visibleRef.current.has(idx) &&
              !thumbnailCacheRef.current.has(idx)
            ) {
              visibleRef.current.add(idx);
              workerRef.current?.postMessage({
                type: "GET_THUMBNAIL",
                requestId: Date.now() + idx,
                pageIndex: idx,
                targetWidth: THUMBNAIL_WIDTH,
              });
            }
          }
        }
      },
      { rootMargin: "200px", root: container },
    );
    const items = container.querySelectorAll("[data-idx]");
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [pageCount, workerRef, thumbnailCacheRef]);

  return (
    <div ref={containerRef} className="space-y-2">
      {Array.from({ length: pageCount }, (_, i) => {
        const thumbUrl = thumbnailCacheRef.current.get(i);
        const isCurrent = i === currentPage;
        const isBookmarked = bookmarks.includes(i);

        return (
          <div
            key={i}
            data-idx={i}
            onClick={() => onThumbnailClick(i)}
            className={`relative flex flex-col items-center p-1.5 rounded-lg border transition-all cursor-pointer ${
              isCurrent
                ? "bg-primary/10 border-primary shadow-sm"
                : "bg-surface border-outline-variant/20 hover:border-outline-variant/50"
            }`}
          >
            <div className="w-full aspect-3/4 bg-surface-container rounded overflow-hidden flex items-center justify-center">
              {thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbUrl}
                  alt={`Page ${i + 1}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-[10px] font-mono text-on-surface-variant">
                  {i + 1}
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono text-on-surface-variant mt-1">
              Page {i + 1}
            </span>
            {isBookmarked && (
              <MdBookmark className="absolute top-1 right-1 text-primary text-xs" />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Modal Components ─────────────────────────────────────────────────────────

function XpsInfoModal({
  format,
  pageCount,
  compressedSize,
  currentPageInfo,
  metadata,
  resources,
  signatures,
  onClose,
}: {
  format: string;
  pageCount: number;
  compressedSize: number;
  currentPageInfo?: XpsPageModel;
  metadata: XpsDocumentModel["metadata"];
  resources: XpsDocumentModel["resources"];
  signatures: XpsDocumentModel["signatures"];
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface text-on-surface rounded-xl shadow-2xl max-w-md w-full max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-outline-variant/20">
          <h2 className="font-semibold text-sm">Document Properties</h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent text-on-surface-variant hover:text-on-surface"
          >
            <MdClose className="text-lg" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto custom-scrollbar space-y-3 text-xs">
          <InfoRow label="Format" value={format.toUpperCase()} />
          <InfoRow label="Page Count" value={pageCount} />
          <InfoRow label="File Size" value={formatBytes(compressedSize)} />
          {currentPageInfo && (
            <InfoRow
              label="Page Dimensions"
              value={formatDimensions(
                currentPageInfo.width,
                currentPageInfo.height,
              )}
            />
          )}
          {currentPageInfo && (
            <InfoRow
              label="Orientation"
              value={currentPageInfo.orientation}
            />
          )}
          <InfoRow
            label="Digital Signature"
            value={
              signatures.hasSignature
                ? `${signatures.signatureCount} present`
                : "None"
            }
          />
          <InfoRow label="Embedded Fonts" value={resources.fontCount} />
          <InfoRow label="Embedded Images" value={resources.imageCount} />
          {metadata.title && (
            <InfoRow label="Title" value={metadata.title} />
          )}
          {metadata.creator && (
            <InfoRow label="Creator" value={metadata.creator} />
          )}
          {metadata.subject && (
            <InfoRow label="Subject" value={metadata.subject} />
          )}
          {metadata.description && (
            <InfoRow label="Description" value={metadata.description} />
          )}
          {metadata.keywords && (
            <InfoRow label="Keywords" value={metadata.keywords} />
          )}
          {metadata.created && (
            <InfoRow label="Created" value={metadata.created} />
          )}
          {metadata.modified && (
            <InfoRow label="Modified" value={metadata.modified} />
          )}
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-start justify-between py-1 border-b border-outline-variant/10">
      <span className="text-on-surface-variant font-medium">{label}</span>
      <span className="text-on-surface text-right font-mono max-w-[60%] truncate">
        {value}
      </span>
    </div>
  );
}

function XpsBookmarksModal({
  bookmarks,
  onSelectPage,
  onRemoveBookmark,
  onClose,
}: {
  bookmarks: number[];
  onSelectPage: (p: number) => void;
  onRemoveBookmark: (p: number) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface text-on-surface rounded-xl shadow-2xl max-w-sm w-full max-h-[70vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-outline-variant/20">
          <h2 className="font-semibold text-sm">Bookmarks</h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent text-on-surface-variant hover:text-on-surface"
          >
            <MdClose className="text-lg" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto custom-scrollbar space-y-2 flex-1">
          {bookmarks.length === 0 ? (
            <p className="text-xs text-on-surface-variant text-center py-4">
              No pages bookmarked yet.
            </p>
          ) : (
            bookmarks.map((p) => (
              <div
                key={p}
                className="flex items-center justify-between p-2 rounded hover:bg-surface-container transition-colors text-xs"
              >
                <button
                  onClick={() => onSelectPage(p)}
                  className="font-medium text-left flex items-center gap-1.5 text-on-surface cursor-pointer border-0 bg-transparent"
                >
                  <MdBookmark className="text-primary text-sm" />
                  <span>Page {p + 1}</span>
                </button>
                <button
                  onClick={() => onRemoveBookmark(p)}
                  className="text-on-surface-variant hover:text-error text-xs cursor-pointer border-0 bg-transparent"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function XpsImagesModal({
  workerRef,
  imageCacheRef,
  onClose,
}: {
  workerRef: React.RefObject<Worker | null>;
  imageCacheRef: React.RefObject<Map<string, string>>;
  onClose: () => void;
}) {
  const [images, setImages] = useState<XpsImageResource[]>([]);
  const [loadedImages, setLoadedImages] = useState<Record<string, string>>({});
  const localReqId = useRef(0);

  useEffect(() => {
    const reqId = ++localReqId.current;
    workerRef.current?.postMessage({
      type: "EXTRACT_ALL_IMAGES",
      requestId: reqId,
    });
    const handler = (e: MessageEvent) => {
      if (e.data.type === "ALL_IMAGES") {
        setImages(e.data.images);
      } else if (e.data.type === "IMAGE_DATA") {
        setLoadedImages((prev) => ({
          ...prev,
          [e.data.data.partName]: e.data.data.url,
        }));
      }
    };
    workerRef.current?.addEventListener("message", handler);
    const worker = workerRef.current;
    return () => worker?.removeEventListener("message", handler);
  }, [workerRef]);

  const loadImage = (partName: string) => {
    if (loadedImages[partName] || imageCacheRef.current.has(partName)) return;
    const reqId = ++localReqId.current;
    workerRef.current?.postMessage({
      type: "GET_IMAGE",
      requestId: reqId,
      partName,
    });
  };

  const downloadImage = (partName: string) => {
    const url = loadedImages[partName] || imageCacheRef.current.get(partName);
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = partName.split("/").pop() || "image";
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface text-on-surface rounded-xl shadow-2xl max-w-lg w-full max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-outline-variant/20">
          <h2 className="font-semibold text-sm">
            Embedded Images ({images.length})
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent text-on-surface-variant hover:text-on-surface"
          >
            <MdClose className="text-lg" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto custom-scrollbar space-y-3 flex-1">
          {images.length === 0 ? (
            <p className="text-xs text-on-surface-variant text-center py-6">
              No embedded images found in this document.
            </p>
          ) : (
            images.map((img, i) => {
              const imgUrl = loadedImages[img.partName];
              return (
                <div
                  key={i}
                  className="flex items-center justify-between p-2 rounded-lg border border-outline-variant/20 bg-surface-container-low text-xs gap-3"
                  onMouseEnter={() => loadImage(img.partName)}
                >
                  <div className="w-12 h-12 bg-surface-container rounded flex items-center justify-center shrink-0 overflow-hidden">
                    {imgUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imgUrl}
                        alt={img.partName}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <MdImage className="text-on-surface-variant text-xl" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono font-medium truncate">
                      {img.partName.split("/").pop()}
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      {img.contentType} · {formatBytes(img.size)}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      loadImage(img.partName);
                      setTimeout(() => downloadImage(img.partName), 300);
                    }}
                    className="p-1.5 rounded hover:bg-surface-container text-primary transition-colors cursor-pointer border-0 bg-transparent"
                    title="Download image"
                  >
                    <MdDownload className="text-base" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function XpsTextExtractModal({
  pages,
  onDownload,
  onClose,
}: {
  pages: XpsPageModel[];
  onDownload: () => void;
  onClose: () => void;
}) {
  const fullText = useMemo(() => {
    let text = "";
    for (const page of pages) {
      text += `=== PAGE ${page.index + 1} ===\n\n`;
      for (const item of page.textItems) {
        text += item.text + "\n";
      }
      text += "\n\n";
    }
    return text;
  }, [pages]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface text-on-surface rounded-xl shadow-2xl max-w-lg w-full max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-outline-variant/20">
          <h2 className="font-semibold text-sm">Extracted Text Content</h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-surface-container transition-colors cursor-pointer border-0 bg-transparent text-on-surface-variant hover:text-on-surface"
          >
            <MdClose className="text-lg" />
          </button>
        </div>
        <div className="p-4 flex-1 overflow-hidden flex flex-col">
          <textarea
            readOnly
            value={fullText}
            className="w-full flex-1 p-3 bg-surface-container-low border border-outline-variant/20 rounded font-mono text-xs text-on-surface resize-none focus:outline-none custom-scrollbar"
            rows={14}
          />
          <div className="flex justify-end gap-2 mt-3">
            <button
              onClick={onDownload}
              className="px-3 py-1.5 bg-primary text-on-primary rounded text-xs font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer border-0"
            >
              <MdDownload className="text-base" />
              <span>Download Text</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}