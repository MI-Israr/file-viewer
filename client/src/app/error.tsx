"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log exception to Sentry silently on error boundary catch
    Sentry.captureException(error);
  }, [error]);

  return (
    <>
      <TopNavBar />
      <main className="flex-grow flex flex-col items-center justify-center min-h-[60vh] px-margin-mobile md:px-margin-desktop text-center bg-background text-on-background">
        <div className="max-w-md space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-error/10 text-error mb-2">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h1 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
            Something went wrong
          </h1>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            An unexpected error occurred while loading this page. Our team has been notified automatically.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <button
              onClick={() => reset()}
              className="bg-primary hover:brightness-110 text-on-primary font-bold px-6 py-2.5 rounded-lg active:scale-95 transition-all cursor-pointer border-0 shadow-[0_4px_12px_rgba(68,229,194,0.18)]"
            >
              Try again
            </button>
            <Link
              href="/"
              className="bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant font-semibold px-6 py-2.5 rounded-lg active:scale-95 transition-all no-underline"
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
