"use client";

import { useState, useRef } from "react";
import ViewerShell from "./ViewerShell";
import { MdDownload, MdZoomIn, MdZoomOut, MdZoomOutMap } from "react-icons/md";

interface HeicViewerDashboardProps {
  imageUrl: string;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
}

export default function HeicViewerDashboard({
  imageUrl,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
}: HeicViewerDashboardProps) {
  const [zoomScale, setZoomScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });

  const handleDownloadJPEG = () => {
    const a = document.createElement("a");
    a.href = imageUrl;
    const nameWithoutExt = filename.replace(/\.(heic|heif)$/i, "");
    a.download = `${nameWithoutExt}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleZoomIn = () => {
    setZoomScale((s) => Math.min(s + 0.25, 4));
  };

  const handleZoomOut = () => {
    setZoomScale((s) => Math.max(s - 0.25, 0.5));
  };

  const handleResetZoom = () => {
    setZoomScale(1);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    // Only scroll with left click drag
    if (e.button !== 0) return;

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

    const walkX = e.clientX - dragStart.current.x;
    const walkY = e.clientY - dragStart.current.y;

    containerRef.current.scrollLeft = dragStart.current.scrollLeft - walkX;
    containerRef.current.scrollTop = dragStart.current.scrollTop - walkY;
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Determine cursor based on whether zoom is active or user is actively dragging
  const cursorClass = zoomScale > 1 
    ? (isDragging ? "cursor-grabbing" : "cursor-grab") 
    : "cursor-default";

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      onBack={onBack}
      fileObject={fileObject}
      sidebarTitle="Image Info"
      statsText="1 Image File"
      viewingSample={viewingSample}
      exportLabel="Save as JPG"
      onExport={handleDownloadJPEG}
      exportIcon={<MdDownload />}
    >
      <div className="relative flex-grow flex flex-col w-full h-full overflow-hidden select-none bg-surface-container-lowest">
        {/* Scrollable Viewport with Custom Scrollbars */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          className={`flex-grow w-full h-full overflow-auto custom-scrollbar flex p-4 md:p-8 select-none outline-none focus:outline-none ${cursorClass}`}
        >
          {/* Centering wrapper using margin auto with width/height fit-content */}
          <div
            style={{
              maxHeight: `calc((100vh - 16rem) * ${zoomScale})`,
              maxWidth: `calc(100% * ${zoomScale})`,
              transition: "max-width 0.15s ease-out, max-height 0.15s ease-out"
            }}
            className="relative bg-black/5 dark:bg-white/5 rounded-2xl p-2 border border-outline-variant/20 shadow-md m-auto w-fit h-fit outline-none focus:outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={filename}
              onDragStart={(e) => e.preventDefault()}
              style={{
                maxHeight: `calc((100vh - 16rem) * ${zoomScale})`,
                maxWidth: "100%",
                width: "auto",
                height: "auto",
                transition: "max-width 0.15s ease-out, max-height 0.15s ease-out"
              }}
              className="object-contain rounded-xl select-none outline-none focus:outline-none border-0"
            />
          </div>
        </div>

        {/* Floating Zoom Controls (Fixed relative to the outer container wrapper) */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-surface-bright/90 backdrop-blur-md px-4 py-2.5 rounded-full border border-outline-variant/40 shadow-lg z-20">
          <button
            onClick={handleZoomOut}
            disabled={zoomScale <= 0.5}
            className="p-1.5 rounded-lg text-on-surface hover:bg-surface-container transition-colors border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
            title="Zoom Out"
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
          >
            <MdZoomIn className="text-xl" />
          </button>
          <div className="w-px h-4 bg-outline-variant/40 mx-1" />
          <button
            onClick={handleResetZoom}
            className="p-1.5 rounded-lg text-on-surface hover:bg-surface-container transition-colors border-0 cursor-pointer focus:outline-none"
            title="Reset Zoom"
          >
            <MdZoomOutMap className="text-xl" />
          </button>
        </div>
      </div>
    </ViewerShell>
  );
}
