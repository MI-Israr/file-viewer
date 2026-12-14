"use client";

import { Suspense } from "react";
import AuthPanel from "@/components/auth/AuthPanel";
import AuthShowcasePanel from "@/components/auth/AuthShowcasePanel";

export default function LoginPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* useSearchParams reads the ?next= redirect, so the panel needs a
          Suspense boundary to keep this route prerenderable. */}
      <Suspense fallback={<div className="bg-auth-bg min-h-screen" />}>
        <AuthPanel mode="login" />
      </Suspense>
      <AuthShowcasePanel />
    </div>
  );
}
