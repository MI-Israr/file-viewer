"use client";

import { useState } from "react";
import Link from "next/link";
import { MdArrowBack, MdLockReset, MdMarkEmailRead } from "react-icons/md";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getClientSiteUrl } from "@/lib/siteUrl";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    setError(null);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email,
      {
        // Route through the callback so the recovery token_hash is verified
        // server-side before the password form loads.
        redirectTo: new URL(
          "/auth/callback?type=recovery&next=/reset-password",
          getClientSiteUrl(),
        ).toString(),
      },
    );
    setBusy(false);

    // Always report success: telling a stranger whether an address has an
    // account here would leak who our users are.
    if (resetError && resetError.status !== 400) {
      setError(resetError.message);
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-margin-mobile py-2xl bg-auth-bg relative">
      <Link
        href="/login"
        className="absolute top-lg left-lg flex items-center gap-1 text-auth-muted hover:text-primary transition-colors font-body-sm"
      >
        <MdArrowBack className="text-lg" />
        Back to sign in
      </Link>

      <div className="w-full max-w-md space-y-lg">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 bg-primary-container rounded-2xl flex items-center justify-center shadow-lg">
            {sent ? (
              <MdMarkEmailRead className="text-on-primary-container text-3xl" />
            ) : (
              <MdLockReset className="text-on-primary-container text-3xl" />
            )}
          </div>
          <h1 className="font-headline-md text-headline-md text-auth-text text-center">
            {sent ? "Check your email" : "Reset your password"}
          </h1>
        </div>

        {sent ? (
          <p className="text-auth-muted font-body-sm text-center leading-relaxed">
            If an account exists for{" "}
            <span className="text-auth-text font-semibold">{email}</span>, a
            reset link is on its way.
          </p>
        ) : (
          <form className="space-y-md" onSubmit={handleSubmit}>
            <div className="space-y-xs">
              <label
                htmlFor="reset-email"
                className="block font-body-sm text-auth-text font-medium"
              >
                Email
              </label>
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                className="w-full px-md py-sm bg-auth-card border border-auth-border rounded-xl text-auth-text font-body-md placeholder:text-auth-muted/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
            </div>

            {error && (
              <p className="text-error font-body-sm" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!configured || busy}
              className="w-full bg-primary-container text-on-primary-container px-lg py-md rounded-xl font-button-text text-button-text font-bold hover:brightness-110 active:scale-[0.98] transition-all shadow-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busy ? "Sending..." : "Send reset link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
