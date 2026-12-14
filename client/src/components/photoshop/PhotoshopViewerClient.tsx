"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";
import type {
  PhotoshopLayerPreviewResult,
  PhotoshopParseResult,
} from "@/lib/photoshop/photoshopTypes";

const PhotoshopViewerDashboard = dynamic(
  () => import("@/components/photoshop/PhotoshopViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading Photoshop viewer...</p>
      </div>
    ),
  },
);

/**
 * Thin client wrapper for the shared Photoshop viewer family.
 *
 * The file lifecycle, worker management, composite preview extraction and
 * lazy layer decoding are handled by ViewerPageLayout's Photoshop dispatch
 * (like the RAW and Financial families). This wrapper only renders the
 * reusable dashboard.
 */
export default function PhotoshopViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Image File Viewers",
        href: "/image-file-viewers",
      }}
      renderDashboard={({
        data,
        filename,
        filesize,
        fileObject,
        onBack,
        viewingSample,
      }) => {
        const payload = data as {
          result: PhotoshopParseResult;
          layerPreview: PhotoshopLayerPreviewResult | null;
          layerPreviewLoading: boolean;
          layerPreviewError: string | null;
          onRequestLayerPreview: (layerId: string) => void;
        };
        return (
          <PhotoshopViewerDashboard
            result={payload.result}
            filename={filename}
            filesize={filesize}
            fileObject={fileObject}
            onBack={onBack}
            viewingSample={viewingSample}
            layerPreview={payload.layerPreview}
            layerPreviewLoading={payload.layerPreviewLoading}
            layerPreviewError={payload.layerPreviewError}
            onRequestLayerPreview={payload.onRequestLayerPreview}
          />
        );
      }}
    />
  );
}
