"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MdArrowBack, MdFolderOpen, MdErrorOutline, MdMarkEmailRead } from "react-icons/md";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getClientSiteUrl } from "@/lib/siteUrl";

type Mode = "login" | "signup";

const inputClass =
  "w-full px-md py-sm bg-auth-card border border-auth-border rounded-xl text-auth-text font-body-md placeholder:text-auth-muted/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all";

const socialButtonClass =
  "w-full flex items-center justify-center gap-3 px-lg py-md border border-auth-border rounded-xl bg-auth-card text-auth-text font-button-text text-button-text hover:bg-surface-container-low/50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

/**
 * Only allow same-origin, path-only redirects. Without this an attacker
 * could hand out /login?next=https://evil.example and have us bounce a
 * freshly signed-in user off-site.
 */
function safeNextPath(raw: string | null): string {
  if (!raw) return "/account";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/account";
  return raw;
}

export default function AuthPanel({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<null | "email" | "google" | "apple">(null);
  // The auth callback redirects here with ?error=... when a link fails to
  // verify. Seed the banner from it so the reason is visible on the page
  // rather than only in the address bar.
  const [error, setError] = useState<string | null>(
    searchParams.get("error"),
  );
  const [confirmSent, setConfirmSent] = useState(false);

  const configured = isSupabaseConfigured();
  const isSignup = mode === "signup";

  const handleOAuth = async (provider: "google" | "apple") => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setBusy(provider);
    setError(null);

    const callback = new URL("/auth/callback", getClientSiteUrl());
    callback.searchParams.set("next", nextPath);

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: callback.toString() },
    });

    if (oauthError) {
      setError(oauthError.message);
      setBusy(null);
    }
    // On success the browser navigates away to the provider.
  };

  const handleEmailSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setBusy("email");
    setError(null);

    try {
      if (isSignup) {
        const callback = new URL("/auth/callback", getClientSiteUrl());
        callback.searchParams.set("next", nextPath);

        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: callback.toString(),
            data: name ? { full_name: name } : undefined,
          },
        });
        if (signUpError) throw signUpError;

        // With email confirmation on, no session comes back yet.
        if (!data.session) {
          setConfirmSent(true);
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
      }

      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center px-margin-mobile md:px-margin-desktop py-2xl bg-auth-bg relative">
      <Link
        href="/"
        className="absolute top-lg left-lg flex items-center gap-1 text-auth-muted hover:text-primary transition-colors font-body-sm"
      >
        <MdArrowBack className="text-lg" />
        Back to Home
      </Link>

      <div className="w-full max-w-md space-y-lg">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 bg-primary-container rounded-2xl flex items-center justify-center shadow-lg">
            <MdFolderOpen className="text-on-primary-container text-3xl" />
          </div>
          <div className="text-center">
            <h1 className="font-headline-md text-headline-md text-auth-text">
              Welcome to
            </h1>
            <h1 className="font-headline-md text-headline-md text-primary">
              FileViewerHub
            </h1>
          </div>
        </div>

        {!configured && (
          <div className="flex gap-2 p-md rounded-xl border border-auth-border bg-auth-card text-auth-muted font-body-sm">
            <MdErrorOutline className="text-lg shrink-0 mt-0.5" />
            <span>
              Accounts are not configured on this deployment yet. Every viewer
              still works without an account.
            </span>
          </div>
        )}

        {confirmSent ? (
          <div className="space-y-md text-center">
            <div className="w-12 h-12 mx-auto bg-primary-container rounded-2xl flex items-center justify-center">
              <MdMarkEmailRead className="text-on-primary-container text-2xl" />
            </div>
            <h2 className="font-headline-md text-auth-text text-lg font-bold">
              Check your email
            </h2>
            <p className="text-auth-muted font-body-sm leading-relaxed">
              We sent a confirmation link to{" "}
              <span className="text-auth-text font-semibold">{email}</span>.
              Open it to finish creating your account.
            </p>
            <Link
              href="/login"
              className="inline-block text-primary font-semibold hover:underline font-body-sm"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <>
            {/* Social */}
            <div className="space-y-sm">
              <button
                type="button"
                onClick={() => handleOAuth("google")}
                disabled={!configured || busy !== null}
                className={socialButtonClass}
              >
                <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#FFC107"
                    d="M43.6 20.1H42V20H24v8h11.3C33.9 33.3 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 5.7 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"
                  />
                  <path
                    fill="#FF3D00"
                    d="M6.3 14.7l6.6 4.8C14.5 15.5 18.8 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 5.7 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
                  />
                  <path
                    fill="#4CAF50"
                    d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.8-3.4-11.4-8.1l-6.5 5C9.5 39.6 16.2 44 24 44z"
                  />
                  <path
                    fill="#1976D2"
                    d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"
                  />
                </svg>
                {busy === "google" ? "Redirecting..." : "Continue with Google"}
              </button>
              <button
                type="button"
                onClick={() => handleOAuth("apple")}
                disabled={!configured || busy !== null}
                className={socialButtonClass}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.52-3.23 0-1.44.62-2.2.44-3.06-.4C3.79 16.17 4.36 9.05 8.72 8.78c1.15.06 1.95.73 2.62.78.99-.2 1.94-.77 3-.83 1.27-.07 2.24.38 2.87 1.15-2.63 1.57-2 5.04.23 6.01-.47 1.25-.92 2.47-2.14 3.74l1.75.65zM12.05 8.72c-.15-2.23 1.66-4.07 3.74-4.22.32 2.32-2.08 4.35-3.74 4.22z" />
                </svg>
                {busy === "apple" ? "Redirecting..." : "Continue with Apple"}
              </button>
            </div>

            {/* Divider */}
            <div className="flex items-center gap-md">
              <div className="flex-1 h-px bg-auth-border" />
              <span className="text-auth-muted font-label-mono text-label-mono uppercase tracking-widest">
                or continue with
              </span>
              <div className="flex-1 h-px bg-auth-border" />
            </div>

            {/* Email form */}
            <form className="space-y-md" onSubmit={handleEmailSubmit}>
              {isSignup && (
                <div className="space-y-xs">
                  <label
                    htmlFor="signup-name"
                    className="block font-body-sm text-auth-text font-medium"
                  >
                    Name <span className="text-auth-muted">(optional)</span>
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your name"
                    className={inputClass}
                  />
                </div>
              )}

              <div className="space-y-xs">
                <label
                  htmlFor={`${mode}-email`}
                  className="block font-body-sm text-auth-text font-medium"
                >
                  Email
                </label>
                <input
                  id={`${mode}-email`}
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  className={inputClass}
                />
              </div>

              <div className="space-y-xs">
                <label
                  htmlFor={`${mode}-password`}
                  className="block font-body-sm text-auth-text font-medium"
                >
                  Password
                </label>
                <input
                  id={`${mode}-password`}
                  type="password"
                  required
                  minLength={isSignup ? 8 : undefined}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={
                    isSignup ? "At least 8 characters" : "Your password"
                  }
                  className={inputClass}
                />
              </div>

              {error && (
                <p
                  className="flex items-start gap-1.5 text-error font-body-sm"
                  role="alert"
                >
                  <MdErrorOutline className="text-base shrink-0 mt-0.5" />
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!configured || busy !== null}
                className="w-full bg-primary-container text-on-primary-container px-lg py-md rounded-xl font-button-text text-button-text font-bold hover:brightness-110 active:scale-[0.98] transition-all shadow-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy === "email"
                  ? isSignup
                    ? "Creating account..."
                    : "Signing in..."
                  : isSignup
                    ? "Sign up"
                    : "Sign in"}
              </button>
            </form>

            {/* Links */}
            <div className="text-center space-y-sm">
              {!isSignup && (
                <Link
                  href="/forgot-password"
                  className="block text-auth-muted hover:text-primary transition-colors font-body-sm"
                >
                  Forgot your password?
                </Link>
              )}
              <p className="text-auth-muted font-body-sm">
                {isSignup ? "Already have an account? " : "Don't have an account? "}
                <Link
                  href={isSignup ? "/login" : "/signup"}
                  className="text-primary font-semibold hover:underline"
                >
                  {isSignup ? "Sign in" : "Sign up"}
                </Link>
              </p>
            </div>

            <p className="text-center text-auth-muted/80 font-body-sm text-xs leading-relaxed">
              An account is optional. Every viewer works signed out, and your
              files are still opened in your browser &mdash; nothing is uploaded
              unless you ask for it.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
