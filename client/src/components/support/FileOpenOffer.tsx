"use client";

import { useRouter } from "next/navigation";
import { MdOpenInNew, MdInsertDriveFile, MdBlock } from "react-icons/md";
import { useFileContext } from "@/context/FileContext";
import { VIEWER_ICONS } from "@/config/viewerRegistry";
import type { ViewerRegistryItem } from "@/config/viewerRegistryData";

/**
 * "Drop a file here and I will open it in the right viewer."
 *
 * The file is never sent to the model, and never sent anywhere at all. Three
 * reasons, in order of importance:
 *
 *  1. It would break the product's one promise. A visitor who drops a
 *     database into a chat box has not agreed to upload it.
 *  2. It would not work. A language model cannot parse a PSD, a SQLite page
 *     or a RAW sensor dump; the viewers already do that properly in a worker.
 *  3. It would be slower and cost tokens for an answer the registry gives
 *     instantly.
 *
 * So the detection is `resolveGlobalViewerForFile`, the same content-sniffing
 * resolver the site's own global dropzone uses — extension plus magic bytes,
 * entirely in the browser. The assistant's part is to explain the result and
 * hand over.
 */

export interface DetectedFile {
  /** Kept in memory only, to hand to the viewer on confirmation. */
  file: File;
  viewer: ViewerRegistryItem | null;
  extension: string;
  sizeLabel: string;
  /** Set when the file is recognised but beyond that viewer's limit. */
  tooLarge: boolean;
}

export default function FileOpenOffer({
  detected,
  onDismiss,
}: {
  detected: DetectedFile;
  onDismiss: () => void;
}) {
  const router = useRouter();
  const { setPendingFile } = useFileContext();

  const { file, viewer, extension, sizeLabel, tooLarge } = detected;

  const open = () => {
    if (!viewer) return;
    // The same handover the nav's Open File button uses: the file goes into
    // context, the viewer page picks it up on mount, and nothing touches the
    // network.
    setPendingFile(file);
    onDismiss();
    router.push(viewer.slug);
  };

  if (!viewer) {
    return (
      <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-2">
        <div className="flex items-start gap-2">
          <MdBlock className="text-lg text-error shrink-0 mt-0.5" />
          <div className="text-sm text-on-surface">
            <p className="font-semibold">
              FileViewerHub cannot open {extension ? `.${extension}` : "that"}{" "}
              files yet
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
              Your file was not uploaded &mdash; it was checked here in your
              browser. Ask me what formats are supported and I will list them.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 p-0 cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    );
  }

  const icon = VIEWER_ICONS[viewer.iconKey];
  const limitMb = Math.round((viewer.limits?.maxSizeBytes ?? 10485760) / 1048576);

  return (
    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-2">
      <div className="flex items-start gap-2">
        <span className="text-primary text-lg shrink-0 mt-0.5">
          {icon ?? <MdInsertDriveFile />}
        </span>
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-on-surface">
            That looks like {extension ? `a .${extension}` : "a"} file
            {sizeLabel ? ` (${sizeLabel})` : ""}
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
            {tooLarge ? (
              <>
                The {viewer.name} handles up to {limitMb}MB, and this one is
                over that, so it would be refused. Nothing was uploaded.
              </>
            ) : (
              <>
                I can open it in the {viewer.name}. It stays on your device
                &mdash; opening it here parses it in your browser, exactly as
                dropping it on the page would.
              </>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!tooLarge && (
          <button
            type="button"
            onClick={open}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer border-0"
          >
            <MdOpenInNew className="text-base" />
            Open in {viewer.name.replace(/ Viewer$/, "")}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors bg-transparent border-0 p-0 cursor-pointer"
        >
          {tooLarge ? "Dismiss" : "Not now"}
        </button>
      </div>
    </div>
  );
}
