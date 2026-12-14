import type { SupabaseClient } from "@supabase/supabase-js";
import { SAVED_FILES_BUCKET } from "@/lib/supabase/config";
import { isAllowlistedAdmin } from "./auth";

/**
 * Destructive and privileged actions on a user account.
 *
 * Kept out of the route so the guards are in one readable place. Every
 * function here refuses rather than throws, and the reason is returned so
 * the UI can say what happened instead of showing a generic failure.
 */

export type UserActionRefusal =
  | "not-found"
  | "self"
  | "target-is-admin"
  | "impersonation-disabled"
  | "storage-failed"
  | "failed";

export interface ActionResult<T = undefined> {
  ok: boolean;
  reason?: UserActionRefusal;
  detail?: string;
  data?: T;
}

/** Suspended accounts get this far-future ban; Supabase has no boolean. */
const SUSPEND_DURATION = "876000h";

/**
 * Is this user an admin?
 *
 * Checks both mechanisms, because either one alone would miss half of them:
 * the profile role, and the environment allowlist the database cannot see.
 */
export async function isTargetAdmin(
  admin: SupabaseClient,
  userId: string,
  email: string | null | undefined,
): Promise<boolean> {
  if (isAllowlistedAdmin(email)) return true;
  const { data } = await admin
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  return data?.role === "admin";
}

/**
 * Delete every stored object belonging to a user.
 *
 * This is the part that is easy to miss. `file_records` cascades when the
 * auth user is deleted, but Storage is a separate service with no foreign
 * key — so deleting the account without this leaves the user's uploaded
 * files sitting in the bucket forever, owned by nobody, consuming quota, and
 * still retrievable by anyone who kept a signed URL.
 *
 * On a product whose main promise is about file privacy, that is the
 * difference between "we deleted your account" being true and being a lie.
 */
export async function purgeUserStorage(
  admin: SupabaseClient,
  userId: string,
): Promise<ActionResult<{ removed: number }>> {
  try {
    // Objects are keyed <user_id>/<record_id>/<filename>, so everything for
    // this user sits under one prefix.
    const { data: recordFolders, error: listError } = await admin.storage
      .from(SAVED_FILES_BUCKET)
      .list(userId, { limit: 1000 });

    if (listError) {
      return { ok: false, reason: "storage-failed", detail: listError.message };
    }
    if (!recordFolders || recordFolders.length === 0) {
      return { ok: true, data: { removed: 0 } };
    }

    // list() is not recursive, so each record folder has to be walked to
    // find the file inside it.
    const paths: string[] = [];
    for (const folder of recordFolders) {
      const { data: files } = await admin.storage
        .from(SAVED_FILES_BUCKET)
        .list(`${userId}/${folder.name}`, { limit: 100 });
      for (const file of files ?? []) {
        paths.push(`${userId}/${folder.name}/${file.name}`);
      }
    }

    if (paths.length === 0) return { ok: true, data: { removed: 0 } };

    const { error: removeError } = await admin.storage
      .from(SAVED_FILES_BUCKET)
      .remove(paths);

    if (removeError) {
      return { ok: false, reason: "storage-failed", detail: removeError.message };
    }

    return { ok: true, data: { removed: paths.length } };
  } catch (err) {
    return {
      ok: false,
      reason: "storage-failed",
      detail: err instanceof Error ? err.message : undefined,
    };
  }
}

/** Suspend or restore an account. */
export async function setSuspended(
  admin: SupabaseClient,
  userId: string,
  suspended: boolean,
): Promise<ActionResult> {
  const { error } = await admin.auth.admin.updateUserById(userId, {
    ban_duration: suspended ? SUSPEND_DURATION : "none",
  });
  if (error) return { ok: false, reason: "failed", detail: error.message };

  // Existing sessions survive a ban, so a suspended user would stay signed
  // in until their token expired. Revoking sessions is what makes "suspend"
  // take effect now rather than within the hour.
  if (suspended) {
    await admin.auth.admin
      .signOut(userId, "global")
      .then(
        () => undefined,
        () => undefined,
      );
  }

  return { ok: true };
}

/**
 * Delete an account and everything belonging to it.
 *
 * Storage is purged first, deliberately. If it fails, nothing is deleted and
 * the caller is told — the alternative is a half-deleted account with
 * orphaned files and no record of whose they were.
 *
 * What survives, by design: support tickets, whose `user_id` is set to null
 * rather than cascading, so a support history and its email trail are not
 * destroyed by an account deletion.
 */
export async function deleteUserAccount(
  admin: SupabaseClient,
  userId: string,
): Promise<ActionResult<{ storageRemoved: number }>> {
  const storage = await purgeUserStorage(admin, userId);
  if (!storage.ok) {
    return { ok: false, reason: storage.reason, detail: storage.detail };
  }

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { ok: false, reason: "failed", detail: error.message };

  return { ok: true, data: { storageRemoved: storage.data?.removed ?? 0 } };
}

/** Promote or demote. */
export async function setRole(
  admin: SupabaseClient,
  userId: string,
  role: "user" | "admin",
): Promise<ActionResult> {
  const { error } = await admin
    .from("profiles")
    .update({ role })
    .eq("id", userId);
  if (error) return { ok: false, reason: "failed", detail: error.message };
  return { ok: true };
}

/** True when impersonation has been explicitly switched on for this deployment. */
export function isImpersonationEnabled(): boolean {
  return process.env.ALLOW_IMPERSONATION === "true";
}
