"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout from "@/components/shared/ViewerPageLayout";

const VcfViewerDashboard = dynamic(() => import("@/components/shared/VcfViewerDashboard"), {
  ssr: false,
  loading: () => (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
      <p className="text-sm font-medium">Loading VCF contact viewer...</p>
    </div>
  ),
});

export default function VcfViewerClient(props: any) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Contact File Viewers",
        href: "/contact-file-viewers",
      }}
      renderDashboard={({ data, filename, filesize, fileObject, onBack, viewingSample }) => (
        <VcfViewerDashboard
          contacts={data}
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
