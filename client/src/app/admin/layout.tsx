import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminContext, isAdminConfigured } from "@/lib/admin/auth";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin - FileViewerHub",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/tickets", label: "Support tickets" },
  { href: "/admin/users", label: "Users" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getAdminContext();

  if (!context) {
    // Distinguish "not signed in" from "signed in but not an admin": the
    // first is fixable by signing in, the second is not, and bouncing an
    // authenticated non-admin to a login page is a dead end.
    const user = await getCurrentUser();
    if (!user) redirect("/login?next=/admin");

    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-background text-on-surface">
        <div className="max-w-md text-center space-y-3">
          <h1 className="text-xl font-bold">Not an admin account</h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            This area is restricted. You are signed in as{" "}
            <span className="font-mono">{user.email}</span>.
            {!isAdminConfigured() && (
              <>
                {" "}
                No admin has been configured on this deployment yet: set
                <span className="font-mono"> ADMIN_EMAILS</span> or set a
                profile&apos;s role to <span className="font-mono">admin</span>.
              </>
            )}
          </p>
          <Link
            href="/"
            className="inline-block px-4 py-2.5 rounded-xl bg-primary text-on-primary font-bold no-underline"
          >
            Back to the viewers
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      <header className="flex-none border-b border-outline-variant/30 bg-surface-bright">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/" className="font-bold no-underline text-on-surface">
            FileViewerHub{" "}
            <span className="text-primary">admin</span>
          </Link>
          <nav className="flex items-center gap-1 flex-wrap">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3 py-1.5 rounded-lg text-sm font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors no-underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <span className="ml-auto text-xs text-on-surface-variant">
            {context.user.email}
            {context.via === "allowlist" && " (via ADMIN_EMAILS)"}
          </span>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
