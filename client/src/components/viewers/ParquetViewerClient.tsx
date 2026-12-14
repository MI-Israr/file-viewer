"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";

const ParquetViewerDashboard = dynamic(
  () => import("@/components/shared/ParquetViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading Parquet viewer...</p>
      </div>
    ),
  },
);

export default function ParquetViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Data File Viewers",
        href: "/data-file-viewers",
      }}
      renderDashboard={({
        data,
        filename,
        filesize,
        fileObject,
        onBack,
        workerRef,
        viewingSample,
      }) => (
        <ParquetViewerDashboard
          tables={data?.columns || []}
          filename={filename}
          filesize={filesize}
          fileObject={fileObject}
          onBack={onBack}
          workerRef={workerRef}
          viewingSample={viewingSample}
          totalRows={data?.totalRows ?? null}
          metadata={data?.metadata ?? null}
        />
      )}
    />
  );
}
