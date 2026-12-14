"use client";

import dynamic from "next/dynamic";
import ViewerPageLayout, {
  type StepItem,
  type FaqItem,
  type StickySectionItem,
  type CategoryHubInfo,
} from "@/components/shared/ViewerPageLayout";
import type { MdbParseResult } from "@/utils/mdbUtils";

const MdbViewerDashboard = dynamic(
  () => import("@/components/shared/MdbViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading Access database viewer...</p>
      </div>
    ),
  },
);

interface MdbViewerClientProps {
  viewerName: string;
  fileExtension: string;
  fileFormatName: string;
  description: string;
  trustBadges?: string[];
  dropZoneAcceptText: string;
  dropZoneSubText: string;
  dropZoneIcon: string;
  formatsTags: string[];
  /** Optional: the embed surface renders no "how it works" section. */
  howItWorksSteps?: StepItem[];
  faqs: FaqItem[];
  /** Chrome-less embed mode, forwarded to ViewerPageLayout. */
  embedded?: boolean;
  /** Registry viewer id, used when the path is not a viewer slug. */
  viewerKeyOverride?: string;
  heroTitle?: string;
  ctaText?: string;
  ctaButtonText?: string;
  stickySections?: StickySectionItem[];
  categoryHub?: CategoryHubInfo;
  sampleFile?: {
    label: string;
    url: string;
    filename: string;
    mimeType?: string;
  };
  children?: React.ReactNode;
}

export default function MdbViewerClient(props: MdbViewerClientProps) {
  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Database File Viewers",
        href: "/database-file-viewers",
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
        <MdbViewerDashboard
          data={data as MdbParseResult}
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
