"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";

const IPYNBViewer = dynamic(
  () => import("@/app/ipynb-viewer/components/IPYNBViewer"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading IPYNB viewer...</p>
      </div>
    ),
  },
);

export default function IpynbViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Developer & Diagnostics",
        href: "/developer-file-viewers",
      }}
      renderDashboard={({
        data,
        filename,
        filesize,
        fileObject,
        onBack,
        viewingSample,
      }) => (
        <IPYNBViewer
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
