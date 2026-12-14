"use client";

import { Suspense } from "react";
import AuthPanel from "@/components/auth/AuthPanel";
import AuthShowcasePanel from "@/components/auth/AuthShowcasePanel";

export default function SignupPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <Suspense fallback={<div className="bg-auth-bg min-h-screen" />}>
        <AuthPanel mode="signup" />
      </Suspense>
      <AuthShowcasePanel />
    </div>
  );
}
