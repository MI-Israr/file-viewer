"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";

const FitsViewerDashboard = dynamic(
  () => import("@/components/viewers/fits/FitsViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading FITS viewer...</p>
      </div>
    ),
  },
);

export default function FitsViewerClient(props: any) {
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
        workerRef,
      }) => (
        <FitsViewerDashboard
          data={data}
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
