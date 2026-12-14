"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";
import {
  recordView,
  updateRecord,
  uploadRecordFile,
} from "@/lib/account/historyClient";
import {
  isLocalStoreAvailable,
  putLocalFile,
} from "@/lib/storage/localFileStore";
import { MAX_UPLOAD_BYTES } from "@/lib/supabase/config";
import type { FileRecord, ShareVisibility } from "@/lib/account/types";
import EmbedDialog from "@/components/embed/EmbedDialog";

export type SaveState = "idle" | "saving" | "saved" | "error";
export type SaveTarget = "device" | "account";

interface ViewerSessionValue {
  /** The open file's identity, for labels. */
  filename: string;
  viewerName: string;
  viewerSlug: string;
  /** Null until the file has been recorded in the user's history. */
  record: FileRecord | null;
  saveState: SaveState;
  /** Which target the last successful save used. */
  savedTo: SaveTarget | null;
  message: string | null;
  /** True when the user is signed in and could save. */
  canSave: boolean;
  /** True when the account system exists but nobody is signed in. */
  signedOut: boolean;
  /** Files above the upload cap can only be kept on the device. */
  tooLargeToUpload: boolean;
  save: (target: SaveTarget) => Promise<void>;
  openEmbed: () => void;
  /** Toolbars call this so the floating fallback can stand down. */
  registerToolbar: () => () => void;
  toolbarMounted: boolean;
}

const ViewerSessionContext = createContext<ViewerSessionValue | null>(null);

/**
 * Optional — returns null outside a provider.
 *
 * ViewerShell is also rendered on the chrome-less embed surface, where there
 * is no session and no save/embed affordance should appear, so consumers
 * must tolerate the absence of a provider rather than throwing.
 */
export function useViewerSession(): ViewerSessionValue | null {
  return useContext(ViewerSessionContext);
}

interface ViewerSessionProviderProps {
  filename: string;
  filesize: number;
  fileObject: File | null;
  viewerId: string;
  viewerSlug: string;
  viewerName: string;
  /** Sample files are demo content — never recorded or saved. */
  viewingSample: boolean;
  children: React.ReactNode;
}

/**
 * Owns everything about "this file is currently open for this user":
 * recording it in history, saving it, and the embed dialog.
 *
 * The UI lives elsewhere (the viewer toolbar, or a floating fallback for the
 * few dashboards that do not use ViewerShell) so that the same state backs
 * whichever control is on screen.
 */
export function ViewerSessionProvider({
  filename,
  filesize,
  fileObject,
  viewerId,
  viewerSlug,
  viewerName,
  viewingSample,
  children,
}: ViewerSessionProviderProps) {
  const { user, enabled, loading } = useAuth();

  const [record, setRecord] = useState<FileRecord | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedTo, setSavedTo] = useState<SaveTarget | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [embedOpen, setEmbedOpen] = useState(false);
  const [toolbarCount, setToolbarCount] = useState(0);

  // Guards a single history write per opened file, including React's
  // double-invoked effects in development.
  const recordedKeyRef = useRef<string | null>(null);
  const fileKey = `${viewerId}:${filename}:${filesize}`;
  const tooLargeToUpload = filesize > MAX_UPLOAD_BYTES;

  // A new file resets the session.
  useEffect(() => {
    setRecord(null);
    setSaveState("idle");
    setSavedTo(null);
    setMessage(null);
  }, [fileKey]);

  // Record the view once the file is open and the user is known.
  useEffect(() => {
    if (viewingSample || !enabled || loading || !user) return;
    if (recordedKeyRef.current === fileKey) return;
    recordedKeyRef.current = fileKey;

    let active = true;
    recordView({
      filename,
      sizeBytes: filesize,
      viewerId,
      viewerSlug,
      mimeType: fileObject?.type || null,
    })
      .then((created) => {
        if (active) setRecord(created);
      })
      .catch(() => {
        // History is a convenience; a failure must stay invisible.
      });

    return () => {
      active = false;
    };
  }, [
    fileKey,
    viewingSample,
    enabled,
    loading,
    user,
    filename,
    filesize,
    viewerId,
    viewerSlug,
    fileObject,
  ]);

  const save = useCallback(
    async (target: SaveTarget) => {
      if (!fileObject || !user) return;
      setSaveState("saving");
      setMessage(null);

      try {
        // The history row is the key both copies hang off, so make sure one
        // exists even if the automatic record failed earlier.
        let entry = record;
        if (!entry) {
          entry = await recordView({
            filename,
            sizeBytes: filesize,
            viewerId,
            viewerSlug,
            mimeType: fileObject.type || null,
          });
        }
        if (!entry) {
          throw new Error(
            "Saving needs file history turned on. You can enable it in your account settings.",
          );
        }

        // Default: keep the bytes on this device.
        let storedLocally = false;
        if (isLocalStoreAvailable()) {
          storedLocally = await putLocalFile(entry.id, fileObject);
        }

        let updated = await updateRecord(entry.id, {
          isSaved: true,
          localKey: storedLocally ? entry.id : null,
        });

        if (target === "account") {
          if (tooLargeToUpload) {
            throw new Error(
              `Files over ${Math.floor(MAX_UPLOAD_BYTES / 1024 / 1024)}MB cannot be uploaded. This one stays on your device.`,
            );
          }
          updated = await uploadRecordFile(entry.id, fileObject);
        }

        setRecord(updated);
        setSaveState("saved");
        setSavedTo(target);
        setMessage(
          target === "account"
            ? "Saved to your account."
            : storedLocally
              ? "Saved on this device."
              : "Saved. This browser blocked local storage, so only the file details were kept.",
        );
      } catch (err) {
        setSaveState("error");
        setMessage(
          err instanceof Error ? err.message : "Could not save this file.",
        );
      }
    },
    [
      fileObject,
      user,
      record,
      filename,
      filesize,
      viewerId,
      viewerSlug,
      tooLargeToUpload,
    ],
  );

  const handleUpdateShare = useCallback(
    async (patch: {
      shareVisibility?: ShareVisibility;
      embedEnabled?: boolean;
      rotateToken?: boolean;
    }) => {
      if (!record) return null;
      const updated = await updateRecord(record.id, patch);
      setRecord(updated);
      return updated;
    },
    [record],
  );

  const registerToolbar = useCallback(() => {
    setToolbarCount((count) => count + 1);
    return () => setToolbarCount((count) => Math.max(0, count - 1));
  }, []);

  // Auto-dismiss transient status messages so they never sit over the data.
  useEffect(() => {
    if (!message || saveState === "error") return;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message, saveState]);

  const value = useMemo<ViewerSessionValue>(
    () => ({
      filename,
      viewerName,
      viewerSlug,
      record,
      saveState,
      savedTo,
      message,
      canSave: Boolean(enabled && !loading && user && !viewingSample),
      signedOut: Boolean(enabled && !loading && !user && !viewingSample),
      tooLargeToUpload,
      save,
      openEmbed: () => setEmbedOpen(true),
      registerToolbar,
      toolbarMounted: toolbarCount > 0,
    }),
    [
      filename,
      viewerName,
      viewerSlug,
      record,
      saveState,
      savedTo,
      message,
      enabled,
      loading,
      user,
      viewingSample,
      tooLargeToUpload,
      save,
      registerToolbar,
      toolbarCount,
    ],
  );

  return (
    <ViewerSessionContext.Provider value={value}>
      {children}
      <EmbedDialog
        open={embedOpen}
        onClose={() => setEmbedOpen(false)}
        viewerSlug={viewerSlug}
        viewerName={viewerName}
        record={record}
        onUpdateShare={handleUpdateShare}
        fileEmbedBlockedReason={
          !record?.storagePath
            ? "Only files saved to your account can be embedded on their own, because the file has to be served to your visitors. Use Save → Save to my account, then come back here."
            : null
        }
      />
    </ViewerSessionContext.Provider>
  );
}
