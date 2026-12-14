"use client";

/**
 * ComicReader — Full-featured comic book reader with all 14 required features:
 * 1. Page thumbnails (lazy-loaded)
 * 2. Single-page mode
 * 3. Two-page spread
 * 4. Fit width
 * 5. Fit height
 * 6. Zoom
 * 7. Mouse wheel navigation
 * 8. Arrow-key navigation
 * 9. Mobile swipe
 * 10. RTL/LTR reading
 * 11. Manga mode
 * 12. Page counter
 * 13. Bookmark current page
 * 14. Remember reading position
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
  MdBookmark,
  MdBookmarkBorder,
  MdOutlineBookmark,
  MdZoomIn,
  MdZoomOut,
  MdWidthNormal,
  MdHeight,
  MdViewModule,
  MdViewCarousel,
  MdMenuBook,
  MdArrowForward,
  MdArrowBack,
  MdDeleteOutline,
  MdClose,
  MdWarningAmber,
  MdShield,
} from "react-icons/md";
import type {
  ArchiveInfo,
  ReadingDirection,
  ReaderMode,
  FitMode,
  ComicProgress,
} from "@/types/comicArchive";
import {
  computeFingerprint,
  loadProgress,
  saveProgress,
  forgetProgress,
  createDefaultProgress,
} from "@/utils/comicReaderStorage";
import { isMangaRtl, isManga } from "@/utils/comicInfoUtils";
import { formatBytes } from "@/utils/comicArchiveUtils";

interface ComicReaderProps {
  archiveInfo: ArchiveInfo;
  fileObject: File | null;
  workerRef: React.RefObject<Worker | null>;
  onReset: () => void;
  filename?: string;
  filesize?: number;
  viewingSample?: boolean;
}

/** LRU-style page cache: current ± 2 pages. */
const PAGE_CACHE_WINDOW = 2;
const THUMBNAIL_WIDTH = 160;
const MIN_ZOOM = 25;
const MAX_ZOOM = 400;
const ZOOM_STEP = 25;

export default function ComicReader({
  archiveInfo,
  fileObject,
  workerRef,
  onReset,
  filename,
  filesize,
  viewingSample,
}: ComicReaderProps) {
  const { pageCount, container, compressedSize, hasComicInfo, comicInfo, warnings } =
    archiveInfo;

  // ─── Reader State ──────────────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(0);
  const [readerMode, setReaderMode] = useState<ReaderMode>("single");
  const [direction, setDirection] = useState<ReadingDirection>("ltr");
  const [mangaMode, setMangaMode] = useState(false);
  const [fitMode, setFitMode] = useState<FitMode>("height");
  const [zoom, setZoom] = useState(100);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(true);
  const [showSanitizer, setShowSanitizer] = useState(false);
  const [resumeToast, setResumeToast] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [forgetConfirm, setForgetConfirm] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);

  // ─── Page Cache ────────────────────────────────────────────────────────
  const pageCacheRef = useRef<Map<number, string>>(new Map());
  const thumbnailCacheRef = useRef<Map<number, string>>(new Map());
  const requestIdRef = useRef(0);
  const fingerprintRef = useRef<string | null>(null);
  const progressRef = useRef<ComicProgress | null>(null);
  const readerAreaRef = useRef<HTMLDivElement>(null);
  const wheelDebounceRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);

  // ─── Spread Computation ───────────────────────────────────────────────
  /** Compute which pages to display for the current spread. */
  const currentSpread = useMemo((): number[] => {
    if (readerMode === "single") {
      return [currentPage];
    }
    // Two-page mode: page 0 (cover) is always alone
    if (currentPage === 0) return [0];
    // Odd pages pair with the next even page
    // page 1 + 2, page 3 + 4, etc.
    if (currentPage % 2 === 1) {
      // currentPage is odd — pair with next
      if (currentPage + 1 < pageCount) return [currentPage, currentPage + 1];
      return [currentPage]; // last odd page alone
    } else {
      // currentPage is even — pair with previous
      return [currentPage - 1, currentPage];
    }
  }, [currentPage, readerMode, pageCount]);

  // ─── Initialize from ComicInfo ─────────────────────────────────────────
  useEffect(() => {
    if (comicInfo?.manga) {
      const rtl = isMangaRtl(comicInfo.manga);
      const manga = isManga(comicInfo.manga);
      if (rtl) {
        setDirection("rtl");
        setMangaMode(true);
      } else if (manga) {
        setMangaMode(true);
      }
    }
  }, [comicInfo]);

  // ─── Fingerprint & Progress Restore ────────────────────────────────────
  useEffect(() => {
    if (!fileObject) return;
    let cancelled = false;
    computeFingerprint(fileObject).then((fp) => {
      if (cancelled) return;
      fingerprintRef.current = fp;
      const saved = loadProgress(fp);
      if (saved) {
        progressRef.current = saved;
        if (saved.currentPage > 0 && saved.currentPage < pageCount) {
          setCurrentPage(saved.currentPage);
          setResumeToast(`Resumed at page ${saved.currentPage + 1}`);
          setTimeout(() => setResumeToast(null), 4000);
        }
        if (saved.bookmarks?.length > 0) {
          setBookmarks(saved.bookmarks);
        }
        if (saved.direction) {
          setDirection(saved.direction);
        }
        if (typeof saved.mangaMode === "boolean") {
          setMangaMode(saved.mangaMode);
        }
      } else {
        progressRef.current = createDefaultProgress(
          comicInfo?.manga && isMangaRtl(comicInfo.manga) ? "rtl" : "ltr",
          comicInfo?.manga ? isManga(comicInfo.manga) : false,
        );
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileObject]);

  // ─── Check storage availability ────────────────────────────────────────
  useEffect(() => {
    try {
      const test = "__fvh_test__";
      localStorage.setItem(test, "1");
      localStorage.removeItem(test);
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, []);

  // ─── Save Progress ──────────────────────────────────────────────────────
  const saveCurrentProgress = useCallback(
    (page: number, marks: number[], dir: ReadingDirection, manga: boolean) => {
      if (!fingerprintRef.current) return;
      saveProgress(fingerprintRef.current, {
        currentPage: page,
        bookmarks: marks,
        direction: dir,
        mangaMode: manga,
        updatedAt: Date.now(),
      });
    },
    [],
  );

  // Debounced progress save
  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveCurrentProgress(currentPage, bookmarks, direction, mangaMode);
    }, 1000);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [currentPage, bookmarks, direction, mangaMode, saveCurrentProgress]);

  // ─── Page URL Management (LRU cache) ────────────────────────────────────
  const revokeOldPages = useCallback(
    (keepPages: Set<number>) => {
      // Revoke page URLs not in the keep set
      for (const [idx, url] of pageCacheRef.current) {
        if (!keepPages.has(idx)) {
          URL.revokeObjectURL(url);
          pageCacheRef.current.delete(idx);
        }
      }
    },
    [],
  );

  const requestPage = useCallback(
    (pageIndex: number): string | null => {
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

  // Request pages for current spread + preload window
  useEffect(() => {
    const pagesToKeep = new Set<number>();
    // Current spread
    for (const p of currentSpread) pagesToKeep.add(p);
    // Preload window
    const preloadStart = Math.max(0, currentPage - PAGE_CACHE_WINDOW);
    const preloadEnd = Math.min(pageCount - 1, currentPage + PAGE_CACHE_WINDOW);
    for (let i = preloadStart; i <= preloadEnd; i++) {
      pagesToKeep.add(i);
    }
    // Request all needed pages
    for (const p of pagesToKeep) {
      requestPage(p);
    }
    // Revoke old pages
    revokeOldPages(pagesToKeep);
  }, [currentSpread, currentPage, pageCount, requestPage, revokeOldPages]);

  // ─── Worker Message Handler ─────────────────────────────────────────────
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    const handler = (e: MessageEvent) => {
      const msg = e.data;
      if (msg.type === "PAGE_DATA") {
        const { pageIndex, url } = msg.pageData;
        pageCacheRef.current.set(pageIndex, url);
        // Force re-render
        setPageVersion((v) => v + 1);
      } else if (msg.type === "THUMBNAIL_DATA") {
        const { pageIndex, url } = msg.thumbnailData;
        thumbnailCacheRef.current.set(pageIndex, url);
        setThumbVersion((v) => v + 1);
      } else if (msg.type === "PASSWORD_REQUIRED") {
        setShowPasswordPrompt(true);
      } else if (msg.type === "ERROR") {
        if (msg.errorCode === "COMIC_BAD_PASSWORD") {
          setPasswordError("Incorrect password. Please try again.");
        } else if (msg.errorCode === "COMIC_PASSWORD_REQUIRED") {
          setShowPasswordPrompt(true);
        }
      }
    };

    worker.addEventListener("message", handler);
    return () => {
      worker.removeEventListener("message", handler);
    };
  }, [workerRef]);

  const [pageVersion, setPageVersion] = useState(0);
  const [thumbVersion, setThumbVersion] = useState(0);

  // ─── Navigation ─────────────────────────────────────────────────────────
  const goNext = useCallback(() => {
    if (readerMode === "two-page") {
      // In two-page mode, advance by spread
      if (currentPage === 0) {
        setCurrentPage(1);
      } else if (currentPage % 2 === 1) {
        // Currently on [odd, even] spread → next is odd+2
        const next = currentPage + 2;
        if (next < pageCount) setCurrentPage(next);
      } else {
        // Currently on [odd-1, even] → next is even+1
        const next = currentPage + 1;
        if (next < pageCount) setCurrentPage(next);
      }
    } else {
      if (currentPage < pageCount - 1) setCurrentPage((p) => p + 1);
    }
  }, [currentPage, pageCount, readerMode]);

  const goPrev = useCallback(() => {
    if (readerMode === "two-page") {
      if (currentPage === 1) {
        setCurrentPage(0);
      } else if (currentPage % 2 === 1) {
        // [odd, even] → prev is odd-2
        const prev = currentPage - 2;
        if (prev >= 1) setCurrentPage(prev);
        else setCurrentPage(0);
      } else {
        // [odd-1, even] → prev is odd-2 (which starts the previous spread)
        const prev = currentPage - 2;
        if (prev >= 1) setCurrentPage(prev);
        else setCurrentPage(0);
      }
    } else {
      if (currentPage > 0) setCurrentPage((p) => p - 1);
    }
  }, [currentPage, readerMode]);

  // ─── Keyboard Navigation ─────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't activate when typing in inputs
      const target = e.target as HTMLElement;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      const isRtl = direction === "rtl" || mangaMode;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (isRtl) goPrev(); else goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (isRtl) goNext(); else goPrev();
      } else if (e.key === "PageDown") {
        e.preventDefault();
        goNext();
      } else if (e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "Escape") {
        setShowBookmarks(false);
        setShowThumbnails(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [direction, mangaMode, goNext, goPrev]);

  // ─── Mouse Wheel Navigation ─────────────────────────────────────────────
  useEffect(() => {
    const area = readerAreaRef.current;
    if (!area) return;

    const handler = (e: WheelEvent) => {
      // Only handle wheel within the reader area
      if (!area.contains(e.target as Node)) return;

      // If the content is taller than the viewport, allow smooth vertical scrolling
      const isScrollableY = area.scrollHeight > area.clientHeight + 4;
      if (isScrollableY) {
        const atBottom = area.scrollTop + area.clientHeight >= area.scrollHeight - 6;
        const atTop = area.scrollTop <= 6;

        // If user is scrolling down and not yet at the bottom, let native scroll handle it
        if (e.deltaY > 0 && !atBottom) return;
        // If user is scrolling up and not yet at the top, let native scroll handle it
        if (e.deltaY < 0 && !atTop) return;
      }

      // If zoomed or horizontal scroll is available, allow native horizontal scrolling
      const isScrollableX = area.scrollWidth > area.clientWidth + 4;
      if (isScrollableX && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        return;
      }

      // Debounce wheel navigation
      if (wheelDebounceRef.current) return;
      e.preventDefault();
      if (e.deltaY > 0) {
        goNext();
      } else if (e.deltaY < 0) {
        goPrev();
      }
      wheelDebounceRef.current = window.setTimeout(() => {
        wheelDebounceRef.current = null;
      }, 350);
    };

    area.addEventListener("wheel", handler, { passive: false });
    return () => {
      area.removeEventListener("wheel", handler);
      if (wheelDebounceRef.current) {
        clearTimeout(wheelDebounceRef.current);
      }
    };
  }, [goNext, goPrev, fitMode, zoom]);

  // ─── Mobile Swipe Navigation ────────────────────────────────────────────
  useEffect(() => {
    const area = readerAreaRef.current;
    if (!area) return;

    const onStart = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      touchStartRef.current = { x: e.clientX, y: e.clientY, t: Date.now() };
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

      // Horizontal intent: horizontal distance must exceed vertical
      if (absDx < 50 || absDy > absDx) return;

      const isRtl = direction === "rtl" || mangaMode;
      if (dx < 0) {
        // Swipe left
        if (isRtl) goPrev(); else goNext();
      } else {
        // Swipe right
        if (isRtl) goNext(); else goPrev();
      }
    };

    area.addEventListener("pointerdown", onStart);
    area.addEventListener("pointerup", onEnd);
    return () => {
      area.removeEventListener("pointerdown", onStart);
      area.removeEventListener("pointerup", onEnd);
    };
  }, [direction, mangaMode, goNext, goPrev]);

  // ─── Zoom Controls ──────────────────────────────────────────────────────
  const zoomIn = () => {
    setFitMode("manual");
    setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP));
  };
  const zoomOut = () => {
    setFitMode("manual");
    setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP));
  };
  const resetZoom = () => {
    setZoom(100);
    setFitMode("height");
  };

  // ─── Fit Width / Height ──────────────────────────────────────────────────
  const fitWidth = () => {
    setFitMode("width");
    setZoom(100);
  };
  const fitHeight = () => {
    setFitMode("height");
    setZoom(100);
  };

  // ─── Bookmark Toggle ─────────────────────────────────────────────────────
  const toggleBookmark = () => {
    setBookmarks((prev) => {
      if (prev.includes(currentPage)) {
        return prev.filter((p) => p !== currentPage);
      }
      return [...prev, currentPage].sort((a, b) => a - b);
    });
  };

  const isBookmarked = bookmarks.includes(currentPage);

  // ─── Forget Progress ─────────────────────────────────────────────────────
  const handleForgetProgress = () => {
    if (fingerprintRef.current) {
      forgetProgress(fingerprintRef.current);
    }
    setBookmarks([]);
    setCurrentPage(0);
    setDirection("ltr");
    setMangaMode(false);
    setForgetConfirm(false);
  };

  // ─── Password Submit ─────────────────────────────────────────────────────
  const handlePasswordSubmit = () => {
    if (!passwordInput) return;
    workerRef.current?.postMessage({
      type: "PROVIDE_PASSWORD",
      password: passwordInput,
    });
    setPasswordInput("");
    setShowPasswordPrompt(false);
    setPasswordError(null);
  };

  // ─── Cleanup on Unmount ──────────────────────────────────────────────────
  useEffect(() => {
    const pageCache = pageCacheRef.current;
    const thumbCache = thumbnailCacheRef.current;
    return () => {
      for (const url of pageCache.values()) {
        URL.revokeObjectURL(url);
      }
      for (const url of thumbCache.values()) {
        URL.revokeObjectURL(url);
      }
      pageCache.clear();
      thumbCache.clear();
    };
  }, []);

  // ─── Page Counter Text ──────────────────────────────────────────────────
  const pageCounterText = useMemo(() => {
    if (readerMode === "two-page" && currentSpread.length > 1) {
      const sorted = [...currentSpread].sort((a, b) => a - b);
      return `Pages ${sorted[0] + 1}–${sorted[1] + 1} of ${pageCount}`;
    }
    return `Page ${currentPage + 1} of ${pageCount}`;
  }, [currentPage, pageCount, readerMode, currentSpread]);

  // ─── Spread Display Order (LTR vs RTL) ──────────────────────────────────
  const displayPages = useMemo(() => {
    if (readerMode === "single") return currentSpread;
    const sorted = [...currentSpread].sort((a, b) => a - b);
    if (direction === "rtl" || mangaMode) {
      return [...sorted].reverse();
    }
    return sorted;
  }, [currentSpread, direction, mangaMode, readerMode]);

  // ─── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen bg-background text-on-surface overflow-hidden">
      {/* ─── Top Bar: Archive Summary + Sanitize Button ─────────────────── */}
      <div className="flex items-center justify-between px-3 md:px-6 h-14 border-b border-outline-variant/30 bg-surface-bright select-none z-20 gap-2 relative">
        <div className="flex items-center gap-1.5 md:gap-4 min-w-0">
          <button
            onClick={onReset}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer border-0 shrink-0"
            aria-label={
              viewingSample ? "Choose your own file" : "View another file"
            }
          >
            <MdArrowBack className="text-lg" />
            <span className="hidden xs:inline">
              {viewingSample ? "Choose your own file" : "View another file"}
            </span>
          </button>
          <div className="h-4 w-px bg-outline-variant/40 hidden sm:block shrink-0" />
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm font-semibold text-on-surface truncate max-w-[120px] min-[400px]:max-w-[180px] sm:max-w-[280px] md:max-w-[400px]">
              {filename || `${container.toUpperCase()} Comic Archive`}
            </span>
            <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-mono font-semibold rounded-full shrink-0">
              {pageCount} {pageCount === 1 ? "page" : "pages"} ({formatBytes(filesize || compressedSize)})
            </span>
            {hasComicInfo && (
              <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-semibold rounded-full hidden md:inline shrink-0">
                ComicInfo.xml
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowSanitizer(true)}
            className="flex items-center gap-1.5 bg-primary text-on-primary font-bold px-3 py-2 rounded-lg text-sm hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-[0_4px_12px_rgba(68,229,194,0.18)] border-0"
          >
            <MdShield className="text-base" />
            <span>Sanitize</span>
          </button>
        </div>
      </div>

      {/* ─── Reader Toolbar ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-outline-variant/20 bg-surface-container overflow-x-auto">
        {/* Mode toggle */}
        <ToolbarButton
          active={readerMode === "single"}
          onClick={() => setReaderMode("single")}
          icon={<MdViewModule className="text-lg" />}
          label="Single"
          ariaLabel="Single page mode"
        />
        <ToolbarButton
          active={readerMode === "two-page"}
          onClick={() => setReaderMode("two-page")}
          icon={<MdViewCarousel className="text-lg" />}
          label="Spread"
          ariaLabel="Two-page spread mode"
        />
        <Divider />
        {/* Fit controls */}
        <ToolbarButton
          active={fitMode === "width"}
          onClick={fitWidth}
          icon={<MdWidthNormal className="text-lg" />}
          label="Fit W"
          ariaLabel="Fit width"
        />
        <ToolbarButton
          active={fitMode === "height"}
          onClick={fitHeight}
          icon={<MdHeight className="text-lg" />}
          label="Fit H"
          ariaLabel="Fit height"
        />
        <Divider />
        {/* Zoom controls */}
        <ToolbarButton
          onClick={zoomOut}
          icon={<MdZoomOut className="text-lg" />}
          label=""
          ariaLabel="Zoom out"
          disabled={zoom <= MIN_ZOOM}
        />
        <button
          onClick={resetZoom}
          className="px-2 py-1 text-xs font-mono text-on-surface-variant hover:bg-surface-container-high rounded min-w-[3rem]"
          aria-label={`Zoom: ${zoom}%, click to reset`}
        >
          {zoom}%
        </button>
        <ToolbarButton
          onClick={zoomIn}
          icon={<MdZoomIn className="text-lg" />}
          label=""
          ariaLabel="Zoom in"
          disabled={zoom >= MAX_ZOOM}
        />
        <Divider />
        {/* Direction toggle */}
        <ToolbarButton
          active={direction === "ltr" && !mangaMode}
          onClick={() => {
            setDirection("ltr");
            setMangaMode(false);
          }}
          icon={<MdArrowForward className="text-lg" />}
          label="LTR"
          ariaLabel="Left to right reading direction"
        />
        <ToolbarButton
          active={direction === "rtl" || mangaMode}
          onClick={() => {
            setDirection("rtl");
            setMangaMode(true);
          }}
          icon={<MdArrowBack className="text-lg" />}
          label="RTL"
          ariaLabel="Right to left reading direction"
        />
        <ToolbarButton
          active={mangaMode}
          onClick={() => {
            setMangaMode((m) => {
              if (!m) {
                setDirection("rtl");
                return true;
              }
              setDirection("ltr");
              return false;
            });
          }}
          icon={<MdMenuBook className="text-lg" />}
          label="Manga"
          ariaLabel="Toggle manga mode"
        />
        <Divider />
        {/* Bookmark */}
        <ToolbarButton
          active={isBookmarked}
          onClick={toggleBookmark}
          icon={isBookmarked ? <MdBookmark className="text-lg" /> : <MdBookmarkBorder className="text-lg" />}
          label=""
          ariaLabel={isBookmarked ? "Remove bookmark from current page" : "Bookmark current page"}
        />
        <ToolbarButton
          active={showBookmarks}
          onClick={() => setShowBookmarks((s) => !s)}
          icon={<MdOutlineBookmark className="text-lg" />}
          label=""
          ariaLabel="Show bookmarks"
        />
        <Divider />
        {/* Thumbnails toggle */}
        <ToolbarButton
          active={showThumbnails}
          onClick={() => setShowThumbnails((s) => !s)}
          icon={<MdViewModule className="text-lg" />}
          label="Pages"
          ariaLabel="Toggle page thumbnails"
        />
      </div>

      {/* ─── Main Reader Area ──────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Thumbnail Rail (desktop) */}
        {showThumbnails && (
          <div className="hidden md:flex w-48 lg:w-56 border-r border-outline-variant/20 bg-surface-container-low overflow-y-auto flex-col z-10 relative">
            <ComicThumbnailRail
              pageCount={pageCount}
              currentPage={currentPage}
              bookmarks={bookmarks}
              thumbnailCacheRef={thumbnailCacheRef}
              workerRef={workerRef}
              onThumbnailClick={(idx) => setCurrentPage(idx)}
              thumbVersion={thumbVersion}
            />
          </div>
        )}

        {/* Reader Area */}
        <div className="flex-1 relative min-w-0 flex flex-col bg-[#1c1d1f]">
          <div
            ref={readerAreaRef}
            className="flex-1 overflow-auto flex"
          >
            <div
              className="min-h-full min-w-full m-auto flex items-center justify-center gap-3 p-3 md:p-6"
            >
              {displayPages.map((pageIdx) => {
                const url = pageCacheRef.current.get(pageIdx);
                return (
                  <ComicPageView
                    key={pageIdx}
                    pageIndex={pageIdx}
                    pageCount={pageCount}
                    url={url}
                    fitMode={fitMode}
                    zoom={zoom}
                    pageVersion={pageVersion}
                  />
                );
              })}
            </div>
          </div>

          {/* Overlay Navigation Buttons */}
          <button
            onClick={(direction === "rtl" || mangaMode) ? goNext : goPrev}
            disabled={(direction === "rtl" || mangaMode) ? currentPage >= pageCount - 1 : currentPage === 0}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-3 rounded-full hover:bg-black/80 disabled:opacity-0 transition-opacity z-20"
            aria-label={(direction === "rtl" || mangaMode) ? "Next page" : "Previous page"}
          >
            <MdChevronLeft className="text-3xl" />
          </button>
          
          <button
            onClick={(direction === "rtl" || mangaMode) ? goPrev : goNext}
            disabled={(direction === "rtl" || mangaMode) ? currentPage === 0 : currentPage >= pageCount - 1}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-3 rounded-full hover:bg-black/80 disabled:opacity-0 transition-opacity z-20"
            aria-label={(direction === "rtl" || mangaMode) ? "Previous page" : "Next page"}
          >
            <MdChevronRight className="text-3xl" />
          </button>

          {/* Overlay Page Counter */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white/90 px-4 py-1.5 rounded-full text-sm font-medium z-20 backdrop-blur-sm pointer-events-none">
            {pageCounterText}
          </div>
        </div>
      </div>

      {/* ─── Resume Toast ───────────────────────────────────────────────── */}
      {resumeToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-surface-container-high text-on-surface px-4 py-2 rounded-lg shadow-lg text-sm flex items-center gap-3">
          <span>{resumeToast}</span>
          <button
            onClick={() => {
              setCurrentPage(0);
              setResumeToast(null);
            }}
            className="text-primary text-xs font-semibold hover:underline"
          >
            Start over
          </button>
        </div>
      )}

      {/* ─── Bookmarks Dropdown ─────────────────────────────────────────── */}
      {showBookmarks && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowBookmarks(false)}
        >
          <div
            className="absolute top-32 right-4 bg-surface-container text-on-surface rounded-lg shadow-xl border border-outline-variant/20 max-h-80 overflow-y-auto min-w-[200px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-outline-variant/20">
              <span className="font-semibold text-sm">Bookmarks</span>
              <button
                onClick={() => setShowBookmarks(false)}
                className="text-on-surface-variant hover:text-on-surface"
                aria-label="Close bookmarks"
              >
                <MdClose />
              </button>
            </div>
            {bookmarks.length === 0 ? (
              <div className="px-3 py-4 text-sm text-on-surface-variant text-center">
                No bookmarks yet
              </div>
            ) : (
              <div className="py-1">
                {bookmarks.map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setCurrentPage(p);
                      setShowBookmarks(false);
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high transition-colors text-left"
                  >
                    <MdBookmark className="text-primary shrink-0" />
                    <span>Page {p + 1}</span>
                  </button>
                ))}
              </div>
            )}
            {bookmarks.length > 0 && (
              <div className="border-t border-outline-variant/20 px-3 py-2">
                <button
                  onClick={() => {
                    setBookmarks([]);
                  }}
                  className="text-xs text-on-surface-variant hover:text-error transition-colors"
                >
                  Clear all bookmarks
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── Password Prompt ────────────────────────────────────────────── */}
      {showPasswordPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-surface-container text-on-surface rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Password Required</h3>
            <p className="text-sm text-on-surface-variant mb-4">
              This archive is password protected. Enter the password to continue.
            </p>
            {passwordError && (
              <p className="text-sm text-error mb-3">{passwordError}</p>
            )}
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handlePasswordSubmit();
              }}
              placeholder="Enter password"
              className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-on-surface text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
              aria-label="Archive password"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setShowPasswordPrompt(false);
                  setPasswordError(null);
                }}
                className="px-3 py-1.5 text-sm text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
              <button
                onClick={handlePasswordSubmit}
                className="px-4 py-1.5 text-sm font-medium bg-primary text-on-primary rounded-lg hover:opacity-90"
              >
                Unlock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Sanitizer Panel ─────────────────────────────────────────────── */}
      {showSanitizer && (
        <ComicSanitizerPanel
          archiveInfo={archiveInfo}
          workerRef={workerRef}
          onClose={() => setShowSanitizer(false)}
        />
      )}

      {/* ─── Forget Progress ─────────────────────────────────────────────── */}
      {forgetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-surface-container text-on-surface rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Forget Reading Progress?</h3>
            <p className="text-sm text-on-surface-variant mb-4">
              This will remove the saved page, bookmarks, and reading direction for this comic. Other comics are not affected.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setForgetConfirm(false)}
                className="px-3 py-1.5 text-sm text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
              <button
                onClick={handleForgetProgress}
                className="px-4 py-1.5 text-sm font-medium bg-error text-white rounded-lg hover:opacity-90"
              >
                Forget
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Settings / Forget Progress Button ───────────────────────────── */}
      {!showSanitizer && !showPasswordPrompt && !forgetConfirm && storageAvailable && (
        <button
          onClick={() => setForgetConfirm(true)}
          className="absolute bottom-4 right-4 z-30 px-3 py-1.5 text-xs text-on-surface bg-surface-container-lowest/90 backdrop-blur-md rounded-lg shadow-md border border-outline-variant/30 hover:bg-surface-container transition-colors flex items-center gap-1.5"
          aria-label="Forget saved progress for this comic"
        >
          <MdDeleteOutline className="text-sm text-on-surface-variant" />
          <span>Forget progress</span>
        </button>
      )}

      {/* ─── Warnings ────────────────────────────────────────────────────── */}
      {warnings.length > 0 && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 bg-orange-500/10 border border-orange-500/30 text-on-surface px-4 py-2 rounded-lg shadow-lg text-xs max-w-md flex items-start gap-2">
          <MdWarningAmber className="text-orange-500 shrink-0 mt-0.5" />
          <div>
            {warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-Components ───────────────────────────────────────────────────────────

function ToolbarButton({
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
      className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? "bg-primary/15 text-primary"
          : "text-on-surface-variant hover:bg-surface-container-high"
      }`}
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-6 bg-outline-variant/30 mx-1 shrink-0" />;
}

/** Comic page view — renders a single page image with fit/zoom. */
function ComicPageView({
  pageIndex,
  pageCount,
  url,
  fitMode,
  zoom,
  pageVersion,
}: {
  pageIndex: number;
  pageCount: number;
  url: string | undefined;
  fitMode: FitMode;
  zoom: number;
  pageVersion: number;
}) {
  // pageVersion forces re-render when new URLs arrive
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _ = pageVersion;

  const style: React.CSSProperties = useMemo(() => {
    const base: React.CSSProperties = {
      userSelect: "none",
      display: "block",
      transition: "width 0.15s ease-out, height 0.15s ease-out",
    };

    if (fitMode === "height") {
      return {
        ...base,
        maxHeight: "calc(100vh - 8.5rem)",
        maxWidth: "100%",
        width: "auto",
        height: "auto",
        objectFit: "contain",
      };
    }
    if (fitMode === "width") {
      return {
        ...base,
        width: "100%",
        maxWidth: "1150px",
        height: "auto",
        objectFit: "contain",
      };
    }
    // Manual zoom mode
    const scaledWidth = Math.max(280, Math.round((zoom / 100) * 900));
    return {
      ...base,
      width: `${scaledWidth}px`,
      maxWidth: "none",
      maxHeight: "none",
      height: "auto",
    };
  }, [fitMode, zoom]);

  if (!url) {
    return (
      <div className="flex items-center justify-center w-64 h-96 bg-surface-container rounded-lg shadow-md animate-pulse">
        <div className="animate-spin rounded-full h-8 w-8 border-3 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={`Comic page ${pageIndex + 1} of ${pageCount}`}
      className="select-none shadow-2xl rounded-sm shrink-0"
      style={style}
      draggable={false}
    />
  );
}

/** Lazy-loaded thumbnail rail using IntersectionObserver. */
function ComicThumbnailRail({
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
  const _ = thumbVersion; // force re-render

  const containerRef = useRef<HTMLDivElement>(null);
  const visibleRangeRef = useRef<Set<number>>(new Set());

  // Request thumbnails for visible items
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = Number((entry.target as HTMLElement).dataset.idx);
          if (entry.isIntersecting) {
            if (!visibleRangeRef.current.has(idx) && !thumbnailCacheRef.current.has(idx)) {
              visibleRangeRef.current.add(idx);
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
    <div ref={containerRef} className="py-2 space-y-1">
      {Array.from({ length: pageCount }, (_, i) => {
        const thumbUrl = thumbnailCacheRef.current.get(i);
        const isCurrent = i === currentPage;
        const isBookmarked = bookmarks.includes(i);
        return (
          <button
            key={i}
            data-idx={i}
            onClick={() => onThumbnailClick(i)}
            aria-label={`Go to page ${i + 1}`}
            aria-current={isCurrent ? "page" : undefined}
            className={`relative w-full flex flex-col items-center gap-1 p-1 rounded transition-colors ${
              isCurrent
                ? "bg-primary/15 ring-1 ring-primary"
                : "hover:bg-surface-container-high"
            }`}
          >
            <div className="w-full aspect-[3/4] bg-surface-container rounded overflow-hidden flex items-center justify-center">
              {thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbUrl}
                  alt={`Thumbnail of page ${i + 1}`}
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-on-surface-variant text-xs">
                  {i + 1}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-on-surface-variant">
              {isBookmarked && <MdBookmark className="text-primary text-xs" />}
              <span>{i + 1}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ─── Sanitizer Panel (imported lazily to keep initial load light) ──────────────
function ComicSanitizerPanel({
  archiveInfo,
  workerRef,
  onClose,
}: {
  archiveInfo: ArchiveInfo;
  workerRef: React.RefObject<Worker | null>;
  onClose: () => void;
}) {
  const [preserveMetadata, setPreserveMetadata] = useState(archiveInfo.hasComicInfo);
  const [sanitizing, setSanitizing] = useState(false);
  const [progress, setProgress] = useState<{ stage: string; percent: number } | null>(null);
  const [result, setResult] = useState<{ url: string; size: number; summary: any } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    const handler = (e: MessageEvent) => {
      const msg = e.data;
      if (msg.type === "SANITIZE_PROGRESS") {
        setProgress({ stage: msg.progress.stage, percent: msg.progress.percent });
      } else if (msg.type === "SANITIZE_COMPLETE") {
        setResult({
          url: msg.result.url,
          size: msg.result.size,
          summary: msg.result.summary,
        });
        setSanitizing(false);
      } else if (msg.type === "ERROR" && msg.errorCode === "COMIC_SANITIZE_FAILED") {
        setError(msg.message);
        setSanitizing(false);
      }
    };

    worker.addEventListener("message", handler);
    return () => worker.removeEventListener("message", handler);
  }, [workerRef]);

  const handleSanitize = () => {
    setSanitizing(true);
    setError(null);
    setResult(null);
    const outputName = `sanitized.cbz`;
    workerRef.current?.postMessage({
      type: "SANITIZE_ARCHIVE",
      preserveMetadata,
      outputFilename: outputName,
    });
  };

  const handleDownload = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = result.summary.outputFilename || "sanitized.cbz";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const stageLabels: Record<string, string> = {
    inspecting: "Inspecting archive",
    validating: "Validating page images",
    building: "Building sanitized CBZ",
    "preparing-download": "Preparing download",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-surface-container text-on-surface rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-3 border-b border-outline-variant/20">
          <h3 className="text-lg font-semibold">Sanitize Comic Archive</h3>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface"
            aria-label="Close sanitizer"
          >
            <MdClose />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!result && !sanitizing && (
            <>
              {/* Summary cards */}
              <div className="grid grid-cols-2 gap-3">
                <SummaryCard label="Pages" value={archiveInfo.pageCount} />
                <SummaryCard label="Removed entries" value={archiveInfo.unsupportedCount + archiveInfo.unsafeCount + archiveInfo.systemNoiseCount + archiveInfo.nestedArchiveCount} />
                <SummaryCard label="Comic metadata" value={archiveInfo.hasComicInfo ? "Found" : "Not found"} />
                <SummaryCard label="Archive type" value={archiveInfo.container.toUpperCase()} />
              </div>

              {/* Classification breakdown */}
              <div className="space-y-1.5 text-sm">
                <ClassificationRow label="Safe pages" count={archiveInfo.pageCount} color="text-primary" />
                <ClassificationRow label="Metadata" count={archiveInfo.hasComicInfo ? 1 : 0} color="text-primary" />
                <ClassificationRow label="System / noise" count={archiveInfo.systemNoiseCount} color="text-on-surface-variant" />
                <ClassificationRow label="Unsupported files" count={archiveInfo.unsupportedCount} color="text-orange-500" />
                <ClassificationRow label="Blocked paths" count={archiveInfo.unsafeCount} color="text-error" />
                <ClassificationRow label="Nested archives" count={archiveInfo.nestedArchiveCount} color="text-orange-500" />
              </div>

              {/* Metadata option */}
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={preserveMetadata}
                  onChange={(e) => setPreserveMetadata(e.target.checked)}
                  disabled={!archiveInfo.hasComicInfo}
                  className="accent-primary"
                />
                <span className={archiveInfo.hasComicInfo ? "" : "text-on-surface-variant"}>
                  Preserve comic metadata (ComicInfo.xml)
                </span>
              </label>

              {/* Disclaimer */}
              <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 text-xs text-on-surface-variant">
                <p>
                  This is structural archive sanitization, not antivirus scanning, and it does not guarantee that an image file is free from every possible security issue.
                </p>
                <p className="mt-2">
                  Sanitized downloads are saved as CBZ, a ZIP-based comic archive.
                </p>
              </div>

              {/* Action button */}
              <button
                onClick={handleSanitize}
                className="w-full py-2.5 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                <MdShield className="text-lg" />
                Sanitize &amp; Download CBZ
              </button>
            </>
          )}

          {/* Progress */}
          {sanitizing && progress && (
            <div className="space-y-3">
              <div className="text-sm font-medium">{stageLabels[progress.stage] || progress.stage}</div>
              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <div className="text-xs text-on-surface-variant text-center">{progress.percent}%</div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-lg font-semibold text-primary">Sanitized successfully</div>
              </div>
              <div className="space-y-1.5 text-sm">
                <p>Kept: {result.summary.keptPages} page images</p>
                {result.summary.removedUnsupported > 0 && (
                  <p className="text-on-surface-variant">Removed: {result.summary.removedUnsupported} unsupported files</p>
                )}
                {result.summary.removedSystemNoise > 0 && (
                  <p className="text-on-surface-variant">Removed: {result.summary.removedSystemNoise} system files</p>
                )}
                {result.summary.removedInvalid > 0 && (
                  <p className="text-on-surface-variant">Removed: {result.summary.removedInvalid} invalid entries</p>
                )}
                {result.summary.removedNestedArchives > 0 && (
                  <p className="text-on-surface-variant">Removed: {result.summary.removedNestedArchives} nested archives</p>
                )}
                <p className="font-medium mt-2">Output: {result.summary.outputFilename}</p>
                <p className="text-on-surface-variant">{formatBytes(result.size)}</p>
              </div>
              <button
                onClick={handleDownload}
                className="w-full py-2.5 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                <MdArrowBack className="text-lg rotate-90" />
                Download sanitized CBZ
              </button>
              <button
                onClick={onClose}
                className="w-full py-2 text-sm text-on-surface-variant hover:text-on-surface"
              >
                Close
              </button>
            </div>
          )}

          {error && (
            <div className="text-sm text-error text-center">{error}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-surface-container-high rounded-lg p-3">
      <div className="text-xs text-on-surface-variant uppercase tracking-wide">{label}</div>
      <div className="text-lg font-semibold mt-1">{value}</div>
    </div>
  );
}

function ClassificationRow({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-on-surface-variant">{label}</span>
      <span className={`font-medium ${color}`}>{count}</span>
    </div>
  );
}