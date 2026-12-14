"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";

const EmlViewerDashboard = dynamic(() => import("@/components/shared/EmlViewerDashboard"), {
  ssr: false,
  loading: () => (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
      <p className="text-sm font-medium">Loading EML viewer...</p>
    </div>
  ),
});

export default function EmlViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Email File Viewers",
        href: "/email-file-viewers",
      }}
      renderDashboard={({ data, filename, filesize, fileObject, onBack, viewingSample }) => (
        <EmlViewerDashboard
          email={data}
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
