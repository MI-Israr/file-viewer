"use client";

/**
 * Browser-local store for files a signed-in user chose to save.
 *
 * This is the DEFAULT home for saved file contents: the bytes stay on the
 * user's device in IndexedDB and are never sent anywhere. Uploading to the
 * account is a separate, explicit opt-in handled by the upload API.
 *
 * Every entry is keyed by the file_records row id so a history row and its
 * local copy line up. All operations resolve rather than throw, because a
 * browser may block IndexedDB entirely (private mode, storage settings) and
 * saving is never allowed to break the viewer.
 */

const DB_NAME = "fvh-saved-files";
const DB_VERSION = 1;
const STORE = "files";

export interface LocalFileEntry {
  /** file_records.id — the shared key between server metadata and bytes. */
  key: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  savedAt: number;
  blob: Blob;
}

/** Metadata for a locally stored file, without loading its bytes. */
export type LocalFileMeta = Omit<LocalFileEntry, "blob">;

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
}

function runTx<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) {
          resolve(null);
          return;
        }
        let request: IDBRequest<T>;
        try {
          const tx = db.transaction(STORE, mode);
          request = work(tx.objectStore(STORE));
        } catch {
          db.close();
          resolve(null);
          return;
        }
        request.onsuccess = () => {
          resolve(request.result ?? null);
          db.close();
        };
        request.onerror = () => {
          resolve(null);
          db.close();
        };
      }),
  );
}

/** True when this browser can store files locally at all. */
export function isLocalStoreAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

/** Persist a file's bytes under the given record id. */
export async function putLocalFile(key: string, file: File): Promise<boolean> {
  const entry: LocalFileEntry = {
    key,
    filename: file.name,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    savedAt: Date.now(),
    blob: file,
  };
  const result = await runTx("readwrite", (store) => store.put(entry));
  return result !== null;
}

/** Read a saved file back as a File, or null when this device has no copy. */
export async function getLocalFile(key: string): Promise<File | null> {
  const entry = await runTx<LocalFileEntry>("readonly", (store) =>
    store.get(key),
  );
  if (!entry || !entry.blob) return null;
  return new File([entry.blob], entry.filename, {
    type: entry.mimeType,
    lastModified: entry.savedAt,
  });
}

/** Remove one locally saved file. */
export async function deleteLocalFile(key: string): Promise<void> {
  await runTx("readwrite", (store) => store.delete(key));
}

/** List which record ids have a copy on this device. */
export async function listLocalKeys(): Promise<string[]> {
  const keys = await runTx<IDBValidKey[]>("readonly", (store) =>
    store.getAllKeys(),
  );
  return (keys ?? []).map(String);
}

/** Total bytes held locally, for the account page's storage panel. */
export async function getLocalUsageBytes(): Promise<number> {
  const all = await runTx<LocalFileEntry[]>("readonly", (store) =>
    store.getAll(),
  );
  return (all ?? []).reduce((sum, entry) => sum + (entry.sizeBytes || 0), 0);
}

/** Drop every locally saved file (used by "clear local copies"). */
export async function clearLocalFiles(): Promise<void> {
  await runTx("readwrite", (store) => store.clear());
}
