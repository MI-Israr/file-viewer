"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";

const CsvViewerDashboard = dynamic(() => import("@/components/shared/CsvViewerDashboard"), {
  ssr: false,
  loading: () => (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
      <p className="text-sm font-medium">Loading Spreadsheet viewer...</p>
    </div>
  ),
});

export default function CsvViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Data File Viewers",
        href: "/data-file-viewers",
      }}
      renderDashboard={({ data, filename, filesize, fileObject, onBack, viewingSample }) => (
        <CsvViewerDashboard
          data={data}
          filename={filename}
          filesize={filesize}
          fileObject={fileObject}
          onBack={onBack}
          viewingSample={viewingSample}
        />
      )}
    />
  );
}
