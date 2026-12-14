"use client";

import { useState } from "react";
import { MdCode } from "react-icons/md";
import EmbedDialog from "./EmbedDialog";

/**
 * "Embed this viewer" trigger for a viewer's landing page. Opens the same
 * dialog the in-viewer dock uses, with only the blank-widget tab usable
 * (there is no open file to embed yet).
 */
export default function EmbedViewerCta({
  viewerSlug,
  viewerName,
}: {
  viewerSlug: string;
  viewerName: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs md:text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 cursor-pointer p-0"
      >
        <MdCode className="text-base" />
        Embed this viewer on your site
      </button>

      <EmbedDialog
        open={open}
        onClose={() => setOpen(false)}
        viewerSlug={viewerSlug}
        viewerName={viewerName}
        record={null}
        fileEmbedBlockedReason="Open a file and save it to your account first, then you can embed that specific file."
      />
    </>
  );
}
