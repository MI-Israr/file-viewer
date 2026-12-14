"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";
import type {
  RawInspectionResult,
  RawPreviewResult,
  RawRenderResult,
} from "@/lib/raw/rawTypes";

const RawViewerDashboard = dynamic(
  () => import("@/components/raw/RawViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading RAW viewer...</p>
      </div>
    ),
  },
);

/**
 * Thin client wrapper for the shared RAW viewer family.
 *
 * The file lifecycle, worker management, preview fast path and full RAW
 * rendering are handled by ViewerPageLayout's RAW dispatch (like the Geo and
 * Financial families). This wrapper only renders the reusable dashboard.
 */
export default function RawViewerClient(props: any) {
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
          inspection: RawInspectionResult;
          preview: RawPreviewResult | null;
          render: RawRenderResult | null;
          rendering: boolean;
          renderProgress: number;
          renderStage?: string;
          renderError?: string | null;
          onRequestRender: () => void;
        };
        return (
          <RawViewerDashboard
            inspection={payload.inspection}
            preview={payload.preview}
            render={payload.render}
            filename={filename}
            filesize={filesize}
            fileObject={fileObject}
            onBack={onBack}
            viewingSample={viewingSample}
            rendering={payload.rendering}
            renderProgress={payload.renderProgress}
            renderStage={payload.renderStage}
            renderError={payload.renderError ?? null}
            onRequestRender={payload.onRequestRender}
          />
        );
      }}
    />
  );
}
