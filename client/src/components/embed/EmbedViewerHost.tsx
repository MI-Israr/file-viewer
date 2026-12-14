"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type {
  ViewerRegistryItem,
  ViewerSampleFile,
} from "@/config/viewerRegistryData";
import type { FaqItem } from "@/components/shared/ViewerPageLayout";

/** Exactly what this host passes down to a viewer client. */
interface EmbedViewerProps {
  embedded?: boolean;
  viewerKeyOverride?: string;
  viewerName: string;
  fileExtension: string;
  fileFormatName: string;
  description: string;
  dropZoneAcceptText: string;
  dropZoneSubText: string;
  dropZoneIcon: string;
  formatsTags: string[];
  faqs: FaqItem[];
  sampleFile?: ViewerSampleFile;
  enablePaste?: boolean;
}

const loading = () => (
  <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
    <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent mb-3" />
    <p className="text-sm font-medium">Loading viewer...</p>
  </div>
);

/**
 * Viewer id to its client component.
 *
 * The imports are written out rather than built from a template because the
 * bundler needs statically analysable specifiers to split these chunks; a
 * computed import path would pull every viewer into one bundle.
 *
 * That makes this the one place a new viewer is NOT picked up automatically.
 * The embed route itself is registry-driven, so a missing entry does not
 * fail the build — it silently renders "cannot be embedded yet". That is
 * exactly what happened when the FIT and FITS viewers shipped.
 * EmbedViewerHost.test.ts fails whenever a live viewer has no entry here, so
 * the next one is caught in CI rather than by a visitor.
 */
const VIEWER_COMPONENTS: Record<string, ComponentType<EmbedViewerProps>> = {
  vcf: dynamic(() => import("@/components/viewers/VcfViewerClient"), { loading }),
  csv: dynamic(() => import("@/components/viewers/CsvViewerClient"), { loading }),
  sqlite: dynamic(() => import("@/components/viewers/SqliteViewerClient"), { loading }),
  jsonl: dynamic(() => import("@/components/viewers/JsonlViewerClient"), { loading }),
  parquet: dynamic(() => import("@/components/viewers/ParquetViewerClient"), { loading }),
  eml: dynamic(() => import("@/components/viewers/EmlViewerClient"), { loading }),
  msg: dynamic(() => import("@/components/viewers/MsgViewerClient"), { loading }),
  mbox: dynamic(() => import("@/components/viewers/MboxViewerClient"), { loading }),
  heic: dynamic(() => import("@/components/viewers/HeicViewerClient"), { loading }),
  dbf: dynamic(() => import("@/components/viewers/DbfViewerClient"), { loading }),
  ipynb: dynamic(() => import("@/components/viewers/IpynbViewerClient"), { loading }),
  har: dynamic(() => import("@/components/viewers/HarViewerClient"), { loading }),
  gpx: dynamic(() => import("@/components/viewers/GeoViewerClient"), { loading }),
  kml: dynamic(() => import("@/components/viewers/GeoViewerClient"), { loading }),
  kmz: dynamic(() => import("@/components/viewers/GeoViewerClient"), { loading }),
  geojson: dynamic(() => import("@/components/viewers/GeoViewerClient"), { loading }),
  qbo: dynamic(() => import("@/components/viewers/FinancialViewerClient"), { loading }),
  ofx: dynamic(() => import("@/components/viewers/FinancialViewerClient"), { loading }),
  qfx: dynamic(() => import("@/components/viewers/FinancialViewerClient"), { loading }),
  qif: dynamic(() => import("@/components/viewers/FinancialViewerClient"), { loading }),
  mdb: dynamic(() => import("@/components/viewers/MdbViewerClient"), { loading }),
  cbr: dynamic(() => import("@/components/viewers/ComicArchiveViewerClient"), { loading }),
  xps: dynamic(() => import("@/components/viewers/XpsViewerClient"), { loading }),
  cr2: dynamic(() => import("@/components/raw/RawViewerClient"), { loading }),
  dng: dynamic(() => import("@/components/raw/RawViewerClient"), { loading }),
  psd: dynamic(() => import("@/components/photoshop/PhotoshopViewerClient"), { loading }),
  psb: dynamic(() => import("@/components/photoshop/PhotoshopViewerClient"), { loading }),
  fit: dynamic(() => import("@/components/viewers/FitViewerClient"), { loading }),
  fits: dynamic(() => import("@/components/viewers/FitsViewerClient"), { loading }),
};

/** Every viewer id that has an embed entry. Used by the coverage test. */
export const EMBEDDABLE_VIEWER_IDS: readonly string[] = Object.keys(VIEWER_COMPONENTS);

/** True when a viewer can be embedded as a blank widget. */
export function isEmbeddableViewer(id: string): boolean {
  return Boolean(VIEWER_COMPONENTS[id]);
}

export default function EmbedViewerHost({
  viewer,
}: {
  viewer: ViewerRegistryItem;
}) {
  const ViewerClient = VIEWER_COMPONENTS[viewer.id];

  if (!ViewerClient) {
    return (
      <div className="h-screen w-full flex items-center justify-center p-6 text-center bg-background">
        <p className="text-sm text-on-surface-variant">
          This viewer cannot be embedded yet.
        </p>
      </div>
    );
  }

  const accept = [
    ...viewer.routingExtensions,
    ...(viewer.mimeTypes ?? []),
  ].join(",");

  const shortName = viewer.name.replace(/ Viewer$/, "");

  return (
    <ViewerClient
      embedded
      viewerKeyOverride={viewer.id}
      viewerName={viewer.name}
      fileExtension={accept}
      fileFormatName={shortName}
      description={viewer.description ?? viewer.short}
      dropZoneAcceptText={`Drop your ${shortName} file here`}
      dropZoneSubText={`or choose a ${viewer.extensions.join(", ")} file from your device`}
      dropZoneIcon={viewer.iconKey}
      formatsTags={viewer.extensions}
      faqs={[]}
      sampleFile={viewer.sampleFile}
      enablePaste={viewer.id === "jsonl"}
    />
  );
}
