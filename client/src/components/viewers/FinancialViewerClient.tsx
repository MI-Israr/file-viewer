"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";
import type { FinancialParseResult } from "@/utils/financial/finTypes";

const FinancialViewerDashboard = dynamic(
  () => import("@/components/financial-viewer/FinancialViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading financial viewer...</p>
      </div>
    ),
  },
);

export default function FinancialViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Finance & Accounting",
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
        <FinancialViewerDashboard
          data={data as FinancialParseResult}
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
