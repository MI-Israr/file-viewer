"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import ViewerPageLayout, {
  type StepItem,
  type FaqItem,
  type StickySectionItem,
  type CategoryHubInfo,
} from "@/components/shared/ViewerPageLayout";
import type { DbfParseResult } from "@/utils/dbfUtils";

const DbfViewerDashboard = dynamic(
  () => import("@/components/shared/DbfViewerDashboard"),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-on-surface">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm font-medium">Loading DBF database viewer...</p>
      </div>
    ),
  },
);

interface DbfCompanionFiles {
  dbt: File | null;
  fpt: File | null;
  cpg: File | null;
}

interface DbfViewerClientProps {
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

export default function DbfViewerClient(props: DbfViewerClientProps) {
  // Refs that survive across the layout's idle/ready state transitions.
  // The raw DBF and memo bytes are kept so the dashboard can re-decode
  // text fields when the user changes the encoding selector without
  // re-uploading the file.
  const dbfBytesRef = useRef<ArrayBuffer | null>(null);
  const memoBytesRef = useRef<ArrayBuffer | null>(null);
  const memoTypeRef = useRef<"dbt" | "fpt" | null>(null);
  const cpgTextRef = useRef<string | null>(null);
  const companionsRef = useRef<DbfCompanionFiles>({
    dbt: null,
    fpt: null,
    cpg: null,
  });

  return (
    <ViewerPageLayout
      {...props}
      categoryHub={{
        name: "Database File Viewers",
        href: "/database-file-viewers",
      }}
      enableCompanions
      companionsRef={companionsRef}
      renderDashboard={({
        data,
        filename,
        filesize,
        fileObject,
        onBack,
        viewingSample,
        workerRef,
      }) => (
        <DbfViewerDashboard
          data={data as DbfParseResult}
          filename={filename}
          filesize={filesize}
          fileObject={fileObject}
          onBack={onBack}
          workerRef={workerRef}
          viewingSample={viewingSample}
          dbfBytesRef={dbfBytesRef}
          memoBytesRef={memoBytesRef}
          memoType={memoTypeRef.current}
          cpgText={cpgTextRef.current}
        />
      )}
    />
  );
}
