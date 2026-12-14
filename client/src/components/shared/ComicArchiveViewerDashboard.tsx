"use client";

/**
 * ComicArchiveViewerDashboard — receives archive info from the worker
 * and renders the full comic reader experience.
 */

import ComicReader from "@/components/comic-reader/ComicReader";
import type { ArchiveInfo } from "@/types/comicArchive";

interface ComicArchiveViewerDashboardProps {
  data: ArchiveInfo;
  fileObject: File | null;
  onBack: () => void;
  workerRef: React.RefObject<Worker | null>;
  filename?: string;
  filesize?: number;
  viewingSample?: boolean;
}

export default function ComicArchiveViewerDashboard({
  data,
  fileObject,
  onBack,
  workerRef,
  filename,
  filesize,
  viewingSample,
}: ComicArchiveViewerDashboardProps) {
  return (
    <ComicReader
      archiveInfo={data}
      fileObject={fileObject}
      workerRef={workerRef}
      onReset={onBack}
      filename={filename}
      filesize={filesize}
      viewingSample={viewingSample}
    />
  );
}