"use client";

/**
 * XpsViewerDashboard — receives document info from the worker
 * and renders the full XPS/OXPS reader experience.
 */

import XpsReader from "@/components/xps-reader/XpsReader";
import type { XpsDocumentModel } from "@/types/xpsDocument";

interface XpsViewerDashboardProps {
  data: XpsDocumentModel;
  fileObject: File | null;
  onBack: () => void;
  workerRef: React.RefObject<Worker | null>;
}

export default function XpsViewerDashboard({
  data,
  fileObject,
  onBack,
  workerRef,
}: XpsViewerDashboardProps) {
  return (
    <XpsReader
      document={data}
      fileObject={fileObject}
      workerRef={workerRef}
      onReset={onBack}
    />
  );
}