"use client";

/**
 * Where an anonymous visitor's conversation lives.
 *
 * Nothing here is ever sent to a server. A visitor with no account has no
 * identity we could key a stored transcript to except their IP address, and
 * keeping chat logs against IP addresses on a privacy-first site is a worse
 * outcome than losing the thread on refresh. So it is kept in their own
 * browser and they can clear it themselves.
 *
 * Signed-in users get the server-side store instead (90-day retention), which
 * is what makes a thread follow them between devices.
 *
 * Mirrors the resilience of localFileStore: every call resolves rather than
 * throwing, because a private window can refuse IndexedDB outright and a
 * chat widget must not break the page.
 */

const DB_NAME = "fvh-support";
const DB_VERSION = 1;
const STORE = "threads";
/** One active thread per browser; a second would need a UI to switch. */
const THREAD_KEY = "active";

export interface StoredChatTurn {
  role: "user" | "assistant";
  content: string;
  /** Attachment count. The images themselves are not kept. */
  images?: number;
  note?: boolean;
}

interface ThreadRecord {
  key: string;
  turns: StoredChatTurn[];
  updatedAt: number;
}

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

/** Read the anonymous visitor's thread, or an empty list. */
export async function loadLocalThread(): Promise<StoredChatTurn[]> {
  const record = await runTx<ThreadRecord>("readonly", (store) =>
    store.get(THREAD_KEY),
  );
  return record?.turns ?? [];
}

/** Replace the stored thread. */
export async function saveLocalThread(
  turns: StoredChatTurn[],
): Promise<void> {
  const record: ThreadRecord = {
    key: THREAD_KEY,
    turns,
    updatedAt: Date.now(),
  };
  await runTx("readwrite", (store) => store.put(record));
}

/** Forget the conversation entirely. */
export async function clearLocalThread(): Promise<void> {
  await runTx("readwrite", (store) => store.delete(THREAD_KEY));
}
