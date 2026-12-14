/**
 * Local storage for comic reading progress and bookmarks.
 * Uses a privacy-friendly fingerprint based on file size + byte samples.
 * No filenames or file contents are persisted.
 */

import type { ComicProgress, ReadingDirection } from "@/types/comicArchive";

const STORAGE_PREFIX = "fvh:comic-progress:v1:";
const MAX_HISTORY = 100;
const SAMPLE_SIZE = 64 * 1024; // 64 KB from start and end

/**
 * Compute a SHA-256 fingerprint for a File.
 * Uses file.size + first 64KB + last 64KB to avoid hashing the entire archive.
 */
export async function computeFingerprint(file: File): Promise<string> {
  const size = file.size;
  const startSample = await file
    .slice(0, Math.min(SAMPLE_SIZE, size))
    .arrayBuffer();
  const endSample = await file
    .slice(Math.max(0, size - SAMPLE_SIZE), size)
    .arrayBuffer();

  const encoder = new TextEncoder();
  const sizeBytes = encoder.encode(String(size));
  const combined = new Uint8Array(
    startSample.byteLength + endSample.byteLength + sizeBytes.length,
  );
  combined.set(new Uint8Array(startSample), 0);
  combined.set(new Uint8Array(endSample), startSample.byteLength);
  combined.set(sizeBytes, startSample.byteLength + endSample.byteLength);

  const hashBuffer = await crypto.subtle.digest("SHA-256", combined);
  const hashArray = new Uint8Array(hashBuffer);
  return Array.from(hashArray)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Check if localStorage is available. */
function isStorageAvailable(): boolean {
  try {
    const test = "__fvh_test__";
    localStorage.setItem(test, "1");
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/** Get the storage key for a fingerprint. */
function storageKey(fingerprint: string): string {
  return `${STORAGE_PREFIX}${fingerprint}`;
}

/** Load reading progress for a comic fingerprint. Returns null if not found or storage unavailable. */
export function loadProgress(fingerprint: string): ComicProgress | null {
  if (!isStorageAvailable()) return null;
  try {
    const raw = localStorage.getItem(storageKey(fingerprint));
    if (!raw) return null;
    const data = JSON.parse(raw) as ComicProgress;
    if (
      typeof data.currentPage !== "number" ||
      !Array.isArray(data.bookmarks) ||
      typeof data.direction !== "string"
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

/** Save reading progress for a comic fingerprint. */
export function saveProgress(
  fingerprint: string,
  progress: ComicProgress,
): void {
  if (!isStorageAvailable()) return;
  try {
    progress.updatedAt = Date.now();
    localStorage.setItem(storageKey(fingerprint), JSON.stringify(progress));
    pruneOldEntries();
  } catch {
    // Storage full or unavailable — silently ignore
  }
}

/** Forget saved progress for a specific comic fingerprint. */
export function forgetProgress(fingerprint: string): void {
  if (!isStorageAvailable()) return;
  try {
    localStorage.removeItem(storageKey(fingerprint));
  } catch {
    // ignore
  }
}

/** Prune oldest entries beyond MAX_HISTORY. */
function pruneOldEntries(): void {
  try {
    const entries: { key: string; updatedAt: number }[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(STORAGE_PREFIX)) continue;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const data = JSON.parse(raw) as ComicProgress;
        entries.push({ key, updatedAt: data.updatedAt ?? 0 });
      } catch {
        // skip invalid entries
      }
    }
    if (entries.length <= MAX_HISTORY) return;
    entries.sort((a, b) => a.updatedAt - b.updatedAt);
    const toRemove = entries.length - MAX_HISTORY;
    for (let i = 0; i < toRemove; i++) {
      localStorage.removeItem(entries[i].key);
    }
  } catch {
    // ignore
  }
}

/** Default progress for a new comic. */
export function createDefaultProgress(
  direction: ReadingDirection = "ltr",
  mangaMode = false,
): ComicProgress {
  return {
    currentPage: 0,
    bookmarks: [],
    direction,
    mangaMode,
    updatedAt: Date.now(),
  };
}