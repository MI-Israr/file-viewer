"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  FileRecord,
  RecordViewInput,
  ShareSettingsInput,
} from "@/lib/account/types";

/** Thrown for any non-2xx account API response, carrying the server text. */
export class AccountApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "AccountApiError";
    this.status = status;
  }
}

async function readError(response: Response): Promise<never> {
  let message = `Request failed (${response.status})`;
  try {
    const body = await response.json();
    if (body && typeof body.error === "string") message = body.error;
  } catch {
    // Non-JSON error body; keep the generic message.
  }
  throw new AccountApiError(message, response.status);
}

/** Record that the signed-in user opened a file. Metadata only. */
export async function recordView(
  input: RecordViewInput,
): Promise<FileRecord | null> {
  const response = await fetch("/api/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) return readError(response);
  const body = await response.json();
  return body.record ?? null;
}

/** List the user's recent or saved files. */
export async function listRecords(
  scope: "recent" | "saved" = "recent",
  limit = 50,
): Promise<FileRecord[]> {
  const response = await fetch(
    `/api/history?scope=${scope}&limit=${limit}`,
    { cache: "no-store" },
  );
  if (!response.ok) return readError(response);
  const body = await response.json();
  return body.records ?? [];
}

/** Update save state, local key, or share/embed settings for one record. */
export async function updateRecord(
  id: string,
  patch: ShareSettingsInput & {
    isSaved?: boolean;
    localKey?: string | null;
    rotateToken?: boolean;
  },
): Promise<FileRecord> {
  const response = await fetch(`/api/history/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!response.ok) return readError(response);
  const body = await response.json();
  return body.record;
}

/** Delete a record, plus its uploaded object when it has one. */
export async function deleteRecord(id: string): Promise<void> {
  const response = await fetch(`/api/history/${id}`, { method: "DELETE" });
  if (!response.ok) await readError(response);
}

/** Clear history. Saved files are kept unless includeSaved is true. */
export async function clearHistory(includeSaved = false): Promise<void> {
  const response = await fetch(
    `/api/history${includeSaved ? "?includeSaved=1" : ""}`,
    { method: "DELETE" },
  );
  if (!response.ok) await readError(response);
}

/**
 * Upload a file's bytes to the user's account (the opt-in path).
 *
 * The server issues a quota-checked signed URL, the browser writes straight
 * to storage, then the server verifies the object landed before marking the
 * record as uploaded.
 */
export async function uploadRecordFile(
  recordId: string,
  file: File,
): Promise<FileRecord> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new AccountApiError("Accounts are not available.", 503);
  }

  const urlResponse = await fetch("/api/files/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recordId }),
  });
  if (!urlResponse.ok) return readError(urlResponse);
  const { path, token, bucket } = await urlResponse.json();

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(path, token, file, {
      contentType: file.type || "application/octet-stream",
    });

  if (uploadError) {
    throw new AccountApiError(
      uploadError.message || "The upload failed.",
      500,
    );
  }

  const confirmResponse = await fetch("/api/files/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recordId, path }),
  });
  if (!confirmResponse.ok) return readError(confirmResponse);
  const body = await confirmResponse.json();
  return body.record;
}

/** Get a short-lived signed URL for a file the user uploaded. */
export async function getDownloadUrl(id: string): Promise<string> {
  const response = await fetch(`/api/files/${id}/download`);
  if (!response.ok) return readError(response);
  const body = await response.json();
  return body.url;
}
