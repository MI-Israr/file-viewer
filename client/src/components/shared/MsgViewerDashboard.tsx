"use client";

import { useState } from "react";
import ViewerShell from "./ViewerShell";
import MessageReader, { MessageData } from "./MessageReader";
import { exportMessageToPDF } from "../../utils/pdfExport";

import { MdPictureAsPdf } from "react-icons/md";

interface MsgViewerDashboardProps {
  email: MessageData;
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
}

export default function MsgViewerDashboard({
  email,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
}: MsgViewerDashboardProps) {
  const [exporting, setExporting] = useState(false);

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      await exportMessageToPDF(email, "email_message.pdf");
    } catch (err) {
      console.error("PDF export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      fileObject={fileObject}
      onBack={onBack}
      viewingSample={viewingSample}
      sidebarTitle="MSG Viewer"
      statsText="1 Message"
      exportLabel={exporting ? "Exporting..." : "Export PDF"}
      onExport={handleExportPDF}
      exportIcon={
        exporting ? (
          <span className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent" />
        ) : (
          <MdPictureAsPdf className="text-base" />
        )
      }
      exportDisabled={exporting}
    >
      <MessageReader 
        message={email} 
        sourceBadge="Outlook MSG" 
      />
    </ViewerShell>
  );
}
