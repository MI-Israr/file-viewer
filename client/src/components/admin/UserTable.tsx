"use client";

import { useEffect, useState } from "react";
import { MdRefresh } from "react-icons/md";
import UserActions from "./UserActions";

/** Registered users, with the per-account figures the dashboard asked for. */

interface AdminUser {
  id: string;
  email: string | null;
  displayName: string | null;
  role: string;
  historyEnabled: boolean;
  provider: string;
  confirmed: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  filesOpened: number;
  filesSaved: number;
  filesUploaded: number;
  storageBytes: number;
  suspended: boolean;
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${parseFloat((bytes / Math.pow(1024, index)).toFixed(1))} ${units[index]}`;
}

function shortDate(iso: string | null): string {
  if (!iso) return "never";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString();
}

export default function UserTable() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);
  const [impersonationEnabled, setImpersonationEnabled] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (which = page) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/users?page=${which}`, {
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body.error === "string" ? body.error : "Could not load.");
        return;
      }
      setUsers(body.users ?? []);
      setCurrentAdminId(body.currentAdminId ?? null);
      setImpersonationEnabled(Boolean(body.impersonationEnabled));
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Users</h1>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container cursor-pointer bg-transparent"
        >
          <MdRefresh className="text-base" />
          Refresh
        </button>
      </div>

      {error && (
        <p className="px-4 py-3 rounded-xl bg-error-container text-sm" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-on-surface-variant">Loading...</p>
      ) : users.length === 0 ? (
        <p className="text-sm text-on-surface-variant">No users on this page.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
          <table className="w-full text-sm">
            <thead className="bg-surface-container-low text-on-surface-variant">
              <tr>
                <th className="text-left px-3 py-2 font-semibold">Email</th>
                <th className="text-left px-3 py-2 font-semibold">Signed up</th>
                <th className="text-left px-3 py-2 font-semibold">Last seen</th>
                <th className="text-left px-3 py-2 font-semibold">Via</th>
                <th className="text-right px-3 py-2 font-semibold">Opened</th>
                <th className="text-right px-3 py-2 font-semibold">Saved</th>
                <th className="text-right px-3 py-2 font-semibold">Uploaded</th>
                <th className="text-right px-3 py-2 font-semibold">Storage</th>
                <th className="text-right px-3 py-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-outline-variant/20">
                  <td className="px-3 py-2">
                    <span className="font-medium">{user.email}</span>
                    {user.role === "admin" && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-bold">
                        admin
                      </span>
                    )}
                    {user.suspended && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-error text-white text-[10px] font-bold">
                        suspended
                      </span>
                    )}
                    {!user.confirmed && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-error-container text-[10px] font-bold">
                        unconfirmed
                      </span>
                    )}
                    {user.displayName && (
                      <span className="block text-xs text-on-surface-variant">
                        {user.displayName}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-on-surface-variant whitespace-nowrap">
                    {shortDate(user.createdAt)}
                  </td>
                  <td className="px-3 py-2 text-on-surface-variant whitespace-nowrap">
                    {shortDate(user.lastSignInAt)}
                  </td>
                  <td className="px-3 py-2 text-on-surface-variant">
                    {user.provider}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {user.filesOpened}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {user.filesSaved}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {user.filesUploaded}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatBytes(user.storageBytes)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end">
                      <UserActions
                        user={{
                          id: user.id,
                          email: user.email,
                          role: user.role,
                          suspended: user.suspended,
                          filesUploaded: user.filesUploaded,
                          storageBytes: user.storageBytes,
                        }}
                        isSelf={user.id === currentAdminId}
                        impersonationEnabled={impersonationEnabled}
                        onChanged={() => void load(page)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="px-3 py-1.5 rounded-lg border border-outline-variant text-sm font-semibold cursor-pointer bg-transparent disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <span className="text-sm text-on-surface-variant">Page {page}</span>
        <button
          type="button"
          disabled={users.length < 50 || loading}
          onClick={() => setPage((p) => p + 1)}
          className="px-3 py-1.5 rounded-lg border border-outline-variant text-sm font-semibold cursor-pointer bg-transparent disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  );
}
