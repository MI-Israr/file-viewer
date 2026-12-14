"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";

const SqliteViewerDashboard = dynamic(() => import("@/components/shared/SqliteViewerDashboard"), {
  ssr: false,
  loading: () => (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
      <p className="text-sm font-medium">Loading SQLite database viewer...</p>
    </div>
  ),
});

export default function SqliteViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Database File Viewers",
        href: "/database-file-viewers",
      }}
      renderDashboard={({ data, filename, filesize, fileObject, onBack, workerRef, viewingSample }) => (
        <SqliteViewerDashboard
          tables={data}
          filename={filename}
          filesize={filesize}
          fileObject={fileObject}
          onBack={onBack}
          workerRef={workerRef}
          viewingSample={viewingSample}
        />
      )}
    />
  );
}
