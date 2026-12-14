import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext, forbidden } from "@/lib/admin/auth";
import { isImpersonationEnabled } from "@/lib/admin/userActions";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/users
 *
 * The registered-user list. auth.users is not exposed over PostgREST, so the
 * Admin Auth API is used for identities and the profiles/file_records tables
 * are joined in application code for the per-user counts.
 */
export async function GET(request: NextRequest) {
  const context = await getAdminContext();
  if (!context) return forbidden();
  if (!context.admin) {
    return NextResponse.json(
      { error: "SUPABASE_SECRET_KEY is not configured." },
      { status: 503 },
    );
  }

  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page")) || 1);
  const perPage = 50;

  const { data: listed, error } = await context.admin.auth.admin.listUsers({
    page,
    perPage,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const ids = listed.users.map((u) => u.id);

  const [{ data: profiles }, { data: records }] = await Promise.all([
    context.admin.from("profiles").select("id, display_name, role, keep_history").in("id", ids),
    context.admin
      .from("file_records")
      .select("user_id, is_saved, storage_path, size_bytes")
      .in("user_id", ids),
  ]);

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const statsById = new Map<
    string,
    { opened: number; saved: number; uploaded: number; bytes: number }
  >();
  for (const row of records ?? []) {
    const stats =
      statsById.get(row.user_id) ?? { opened: 0, saved: 0, uploaded: 0, bytes: 0 };
    stats.opened += 1;
    if (row.is_saved) stats.saved += 1;
    if (row.storage_path) {
      stats.uploaded += 1;
      stats.bytes += Number(row.size_bytes) || 0;
    }
    statsById.set(row.user_id, stats);
  }

  return NextResponse.json({
    page,
    perPage,
    // The UI needs both to decide which buttons to show at all.
    currentAdminId: context.user.id,
    impersonationEnabled: isImpersonationEnabled(),
    users: listed.users.map((user) => {
      const profile = profileById.get(user.id);
      const stats = statsById.get(user.id);
      return {
        id: user.id,
        email: user.email,
        displayName: profile?.display_name ?? null,
        role: profile?.role ?? "user",
        historyEnabled: profile?.keep_history ?? true,
        // "email" when they signed up with a password, otherwise the OAuth
        // provider that created the identity.
        provider: user.app_metadata?.provider ?? "email",
        confirmed: Boolean(user.email_confirmed_at),
        /*
         * Supabase has no boolean for this: a suspended account is one with
         * a ban that has not expired. The field is not in the typed User
         * shape, so it is read defensively.
         */
        suspended: (() => {
          const until = (user as unknown as { banned_until?: string | null })
            .banned_until;
          return Boolean(until && Date.parse(until) > Date.now());
        })(),
        createdAt: user.created_at,
        lastSignInAt: user.last_sign_in_at ?? null,
        filesOpened: stats?.opened ?? 0,
        filesSaved: stats?.saved ?? 0,
        filesUploaded: stats?.uploaded ?? 0,
        storageBytes: stats?.bytes ?? 0,
      };
    }),
  });
}
