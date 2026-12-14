"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";
import type { GeoParseResult } from "@/utils/geo/geoTypes";

const GeoViewerDashboard = dynamic(
  () => import("@/components/viewers/GeoViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading map viewer...</p>
      </div>
    ),
  },
);

export default function GeoViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Maps & GPS",
        href: "/categories",
      }}
      renderDashboard={({
        data,
        filename,
        filesize,
        fileObject,
        onBack,
        viewingSample,
        workerRef,
      }) => (
        <GeoViewerDashboard
          data={data as GeoParseResult}
          filename={filename}
          filesize={filesize}
          fileObject={fileObject}
          onBack={onBack}
          viewingSample={viewingSample}
          workerRef={workerRef}
        />
      )}
    />
  );
}
