"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MdLockReset } from "react-icons/md";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Supabase puts the recovery session in place via the link's hash before
  // firing PASSWORD_RECOVERY. Until that lands, updateUser would fail.
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    if (password !== confirm) {
      setError("Those passwords do not match.");
      return;
    }

    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    router.push("/account");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-margin-mobile py-2xl bg-auth-bg">
      <div className="w-full max-w-md space-y-lg">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 bg-primary-container rounded-2xl flex items-center justify-center shadow-lg">
            <MdLockReset className="text-on-primary-container text-3xl" />
          </div>
          <h1 className="font-headline-md text-headline-md text-auth-text text-center">
            Choose a new password
          </h1>
        </div>

        {!ready ? (
          <p className="text-auth-muted font-body-sm text-center leading-relaxed">
            Open this page from the reset link in your email.{" "}
            <Link href="/forgot-password" className="text-primary hover:underline">
              Request a new link
            </Link>
            .
          </p>
        ) : (
          <form className="space-y-md" onSubmit={handleSubmit}>
            <div className="space-y-xs">
              <label
                htmlFor="new-password"
                className="block font-body-sm text-auth-text font-medium"
              >
                New password
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-md py-sm bg-auth-card border border-auth-border rounded-xl text-auth-text font-body-md placeholder:text-auth-muted/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
            </div>

            <div className="space-y-xs">
              <label
                htmlFor="confirm-password"
                className="block font-body-sm text-auth-text font-medium"
              >
                Confirm password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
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
              disabled={busy}
              className="w-full bg-primary-container text-on-primary-container px-lg py-md rounded-xl font-button-text text-button-text font-bold hover:brightness-110 active:scale-[0.98] transition-all shadow-lg cursor-pointer disabled:opacity-50"
            >
              {busy ? "Saving..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
