import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getRequestOrigin } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

/** Only same-origin, path-only redirects are followed after sign-in. */
function safeNextPath(raw: string | null): string {
  if (!raw) return "/account";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/account";
  return raw;
}

const OTP_TYPES: EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

function toOtpType(raw: string | null): EmailOtpType | null {
  return raw && (OTP_TYPES as string[]).includes(raw)
    ? (raw as EmailOtpType)
    : null;
}

/**
 * Landing route for every hosted auth flow.
 *
 * Handles the two shapes Supabase can send, because they fail in different
 * ways and only one of them survives being opened elsewhere:
 *
 *  - `token_hash` + `type` — email links. Verified with verifyOtp, which
 *    needs nothing from the browser that started the flow, so a
 *    confirmation opened in a different browser or on a phone still works.
 *  - `code` — OAuth and PKCE. exchangeCodeForSession needs the code
 *    verifier cookie written when the flow began, so it only works in the
 *    same browser and on the same origin.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = getRequestOrigin(request);

  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = toOtpType(searchParams.get("type"));

  const failure = (message: string) => {
    const url = new URL("/login", origin);
    url.searchParams.set("error", message.slice(0, 300));
    return NextResponse.redirect(url);
  };

  const providerError =
    searchParams.get("error_description") ?? searchParams.get("error");
  if (providerError) {
    return failure(providerError);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return failure("Accounts are not configured on this deployment.");
  }

  if (tokenHash && otpType) {
    const { error } = await supabase.auth.verifyOtp({
      type: otpType,
      token_hash: tokenHash,
    });
    if (error) {
      return failure(
        error.message ||
          "That confirmation link is invalid or has already been used.",
      );
    }
    // A recovery link must land on the password form, not the account page.
    const target = otpType === "recovery" ? "/reset-password" : next;
    return NextResponse.redirect(new URL(target, origin));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      // Nearly always a missing code verifier: the link was opened in a
      // different browser, or on a different origin than the one the flow
      // started on. Say so, rather than "try again", which does not help.
      return failure(
        `${error.message}. If you opened this link in a different browser than the one you signed up in, open it in the original browser instead.`,
      );
    }
    return NextResponse.redirect(new URL(next, origin));
  }

  return failure("That sign-in link is missing its token. Request a new one.");
}
