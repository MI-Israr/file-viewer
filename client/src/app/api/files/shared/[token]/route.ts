import { NextResponse, type NextRequest } from "next/server";
import { resolveSharedFile } from "@/lib/account/sharedFiles";

export const dynamic = "force-dynamic";

/**
 * POST /api/files/shared/:token  { password?, forEmbed? }
 *
 * Exchanges a share token (plus password, when set) for a short-lived
 * signed URL. Used by the password gate on share and embed pages.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    // An empty body is valid — it means "no password supplied".
  }

  const result = await resolveSharedFile(token, {
    password: typeof body.password === "string" ? body.password : null,
    forEmbed: body.forEmbed === true,
  });

  if (!result.ok) {
    const status =
      result.reason === "password-required" || result.reason === "wrong-password"
        ? 401
        : result.reason === "not-found"
          ? 404
          : result.reason === "expired"
            ? 410
            : 403;
    return NextResponse.json({ error: result.reason }, { status });
  }

  return NextResponse.json({
    url: result.url,
    filename: result.meta.filename,
    viewerSlug: result.meta.viewerSlug,
    viewerId: result.meta.viewerId,
    sizeBytes: result.meta.sizeBytes,
  });
}
