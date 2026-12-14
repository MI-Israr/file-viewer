"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MdHistory,
  MdBookmark,
  MdSettings,
  MdRefresh,
  MdLogout,
} from "react-icons/md";
import { useAuth } from "@/context/AuthContext";
import { useFileContext } from "@/context/FileContext";
import {
  clearHistory,
  deleteRecord,
  getDownloadUrl,
  listRecords,
  updateRecord,
} from "@/lib/account/historyClient";
import {
  deleteLocalFile,
  getLocalFile,
  getLocalUsageBytes,
  listLocalKeys,
} from "@/lib/storage/localFileStore";
import { MAX_ACCOUNT_STORAGE_BYTES } from "@/lib/supabase/config";
import type { FileRecord } from "@/lib/account/types";
import FileRecordCard from "./FileRecordCard";
import AccountSettings from "./AccountSettings";

type Tab = "recent" | "saved" | "settings";

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${parseFloat((bytes / Math.pow(1024, index)).toFixed(1))} ${units[index]}`;
}

export function formatWhen(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.round((Date.now() - then) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function AccountClient({
  email,
}: {
  email: string;
  userId: string;
}) {
  const router = useRouter();
  const { profile, signOut } = useAuth();
  const { setPendingFile } = useFileContext();

  const [tab, setTab] = useState<Tab>("recent");
  const [records, setRecords] = useState<FileRecord[]>([]);
  const [localKeys, setLocalKeys] = useState<Set<string>>(new Set());
  const [localUsage, setLocalUsage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fetched, keys, usage] = await Promise.all([
        listRecords("recent", 200),
        listLocalKeys(),
        getLocalUsageBytes(),
      ]);
      setRecords(fetched);
      setLocalKeys(new Set(keys));
      setLocalUsage(usage);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your files.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const savedRecords = useMemo(
    () => records.filter((record) => record.isSaved),
    [records],
  );

  const accountUsage = useMemo(
    () =>
      records
        .filter((record) => record.storagePath)
        .reduce((total, record) => total + record.sizeBytes, 0),
    [records],
  );

  const replaceRecord = (updated: FileRecord) => {
    setRecords((current) =>
      current.map((record) => (record.id === updated.id ? updated : record)),
    );
  };

  /**
   * Re-open a file in its viewer. Prefers the copy on this device, falls
   * back to the account copy, and otherwise sends the user to the viewer to
   * pick the file again.
   */
  const handleOpen = async (record: FileRecord) => {
    setBusyId(record.id);
    setError(null);
    try {
      const local = await getLocalFile(record.id);
      if (local) {
        setPendingFile(local);
        router.push(record.viewerSlug);
        return;
      }

      if (record.storagePath) {
        const url = await getDownloadUrl(record.id);
        const response = await fetch(url);
        if (!response.ok) throw new Error("Could not fetch the saved file.");
        const blob = await response.blob();
        setPendingFile(
          new File([blob], record.filename, {
            type: record.mimeType || blob.type,
          }),
        );
        router.push(record.viewerSlug);
        return;
      }

      // Metadata-only entry: open the viewer so the user can pick the file.
      router.push(record.viewerSlug);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the file.");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSaved = async (record: FileRecord) => {
    setBusyId(record.id);
    try {
      const updated = await updateRecord(record.id, {
        isSaved: !record.isSaved,
      });
      replaceRecord(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (record: FileRecord) => {
    setBusyId(record.id);
    try {
      await deleteRecord(record.id);
      await deleteLocalFile(record.id);
      setRecords((current) =>
        current.filter((item) => item.id !== record.id),
      );
      setLocalKeys((current) => {
        const next = new Set(current);
        next.delete(record.id);
        return next;
      });
      setLocalUsage(await getLocalUsageBytes());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove it.");
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateShare = async (
    record: FileRecord,
    patch: Parameters<typeof updateRecord>[1],
  ) => {
    const updated = await updateRecord(record.id, patch);
    replaceRecord(updated);
    return updated;
  };

  const handleClearHistory = async () => {
    await clearHistory(false);
    await load();
  };

  const visible = tab === "saved" ? savedRecords : records;

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-12 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-on-surface">
            {profile?.displayName || "Your account"}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">{email}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-high/60 transition-colors cursor-pointer bg-transparent"
          >
            <MdRefresh className="text-base" />
            Refresh
          </button>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.push("/");
              router.refresh();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-high/60 transition-colors cursor-pointer bg-transparent"
          >
            <MdLogout className="text-base" />
            Sign out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-outline-variant/30">
        {(
          [
            ["recent", "Recent files", MdHistory, records.length],
            ["saved", "Saved files", MdBookmark, savedRecords.length],
            ["settings", "Settings", MdSettings, null],
          ] as const
        ).map(([key, label, Icon, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer bg-transparent ${
              tab === key
                ? "border-primary text-primary"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Icon className="text-base" />
            {label}
            {count !== null && count > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-surface-container-high text-xs font-mono">
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <p
          className="px-4 py-3 rounded-xl bg-error-container text-on-surface text-sm"
          role="alert"
        >
          {error}
        </p>
      )}

      {tab === "settings" ? (
        <AccountSettings
          accountUsage={accountUsage}
          accountLimit={MAX_ACCOUNT_STORAGE_BYTES}
          localUsage={localUsage}
          onClearHistory={handleClearHistory}
          onLocalCleared={async () => {
            setLocalKeys(new Set());
            setLocalUsage(await getLocalUsageBytes());
          }}
        />
      ) : loading ? (
        <div className="py-16 flex flex-col items-center gap-3 text-on-surface-variant">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent" />
          <p className="text-sm">Loading your files...</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <p className="text-on-surface font-semibold">
            {tab === "saved" ? "No saved files yet" : "No files opened yet"}
          </p>
          <p className="text-sm text-on-surface-variant max-w-md mx-auto leading-relaxed">
            {tab === "saved"
              ? "Open a file in any viewer and press Save to keep it here."
              : "Files you open while signed in show up here so you can find them again."}
          </p>
        </div>
      ) : (
        <ul className="space-y-2 list-none p-0 m-0">
          {visible.map((record) => (
            <FileRecordCard
              key={record.id}
              record={record}
              hasLocalCopy={localKeys.has(record.id)}
              busy={busyId === record.id}
              onOpen={() => handleOpen(record)}
              onToggleSaved={() => handleToggleSaved(record)}
              onDelete={() => handleDelete(record)}
              onUpdateShare={(patch) => handleUpdateShare(record, patch)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
