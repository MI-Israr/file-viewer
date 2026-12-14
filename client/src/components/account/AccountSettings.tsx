"use client";

import { useState } from "react";
import { MdDelete, MdDevices, MdCloud, MdHistory } from "react-icons/md";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { clearLocalFiles } from "@/lib/storage/localFileStore";
import { formatBytes } from "./AccountClient";

interface AccountSettingsProps {
  accountUsage: number;
  accountLimit: number;
  localUsage: number;
  onClearHistory: () => Promise<void>;
  onLocalCleared: () => Promise<void>;
}

function UsageBar({ used, limit }: { used: number; limit: number }) {
  const percent = Math.min(100, Math.round((used / limit) * 100));
  return (
    <div className="space-y-1.5">
      <div className="h-2 w-full rounded-full bg-surface-container-high overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-xs text-on-surface-variant">
        {formatBytes(used)} of {formatBytes(limit)} used ({percent}%)
      </p>
    </div>
  );
}

function Section({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="p-4 md:p-5 rounded-xl border border-outline-variant/30 bg-surface-container-low space-y-3">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 shrink-0 rounded-lg bg-surface-container flex items-center justify-center text-primary text-lg">
          {icon}
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-on-surface">{title}</h2>
          <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
            {description}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function AccountSettings({
  accountUsage,
  accountLimit,
  localUsage,
  onClearHistory,
  onLocalCleared,
}: AccountSettingsProps) {
  const { profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const setKeepHistory = async (keep: boolean) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !profile) return;
    setBusy("history");
    setError(null);
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ keep_history: keep })
      .eq("id", profile.id);
    if (updateError) {
      setError(updateError.message);
    } else {
      await refreshProfile();
    }
    setBusy(null);
  };

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try {
      await action();
      setConfirming(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not work.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <Section
        icon={<MdHistory />}
        title="File history"
        description="When this is on, files you open while signed in are listed under Recent files. Only the file name, size, type and time are stored — never the contents."
      >
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={profile?.keepHistory ?? true}
            disabled={busy === "history" || !profile}
            onChange={(event) => void setKeepHistory(event.target.checked)}
            className="w-4 h-4 accent-[var(--color-primary)] cursor-pointer"
          />
          <span className="text-sm text-on-surface">
            Keep a history of the files I open
          </span>
        </label>

        {confirming === "history" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-on-surface-variant">
              Clear all unsaved history entries?
            </span>
            <button
              type="button"
              onClick={() => void run("clear-history", onClearHistory)}
              disabled={busy === "clear-history"}
              className="px-3 py-1.5 rounded-lg bg-error text-white text-xs font-bold cursor-pointer border-0 disabled:opacity-50"
            >
              {busy === "clear-history" ? "Clearing..." : "Clear history"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:bg-surface-container-high/60 cursor-pointer border-0 bg-transparent"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming("history")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-error transition-colors bg-transparent border-0 cursor-pointer p-0"
          >
            <MdDelete className="text-sm" />
            Clear history (saved files are kept)
          </button>
        )}
      </Section>

      <Section
        icon={<MdDevices />}
        title="Files on this device"
        description="Saved files are stored in this browser by default. They never leave your device, and they are not available in other browsers or on your phone."
      >
        <p className="text-sm text-on-surface font-mono">
          {formatBytes(localUsage)} stored here
        </p>
        {confirming === "local" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-on-surface-variant">
              Delete every local copy in this browser?
            </span>
            <button
              type="button"
              onClick={() =>
                void run("clear-local", async () => {
                  await clearLocalFiles();
                  await onLocalCleared();
                })
              }
              disabled={busy === "clear-local"}
              className="px-3 py-1.5 rounded-lg bg-error text-white text-xs font-bold cursor-pointer border-0 disabled:opacity-50"
            >
              {busy === "clear-local" ? "Deleting..." : "Delete local copies"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:bg-surface-container-high/60 cursor-pointer border-0 bg-transparent"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming("local")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-error transition-colors bg-transparent border-0 cursor-pointer p-0"
          >
            <MdDelete className="text-sm" />
            Delete local copies in this browser
          </button>
        )}
      </Section>

      <Section
        icon={<MdCloud />}
        title="Files in your account"
        description="Only files you explicitly ticked “To my account” are uploaded. These are the ones you can open on another device or embed on a website."
      >
        <UsageBar used={accountUsage} limit={accountLimit} />
        <p className="text-xs text-on-surface-variant leading-relaxed">
          To delete an uploaded file, remove it from your Recent or Saved list —
          that deletes the stored copy too.
        </p>
      </Section>

      {error && (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
