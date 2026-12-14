"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";

const XpsViewerDashboard = dynamic(
  () => import("@/components/shared/XpsViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading XPS viewer...</p>
      </div>
    ),
  },
);

export default function XpsViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Document File Viewers",
        href: "/document-file-viewers",
      }}
      renderDashboard={({
        data,
        fileObject,
        onBack,
        workerRef,
      }) => (
        <XpsViewerDashboard
          data={data}
          fileObject={fileObject}
          onBack={onBack}
          workerRef={workerRef}
        />
      )}
    />
  );
}