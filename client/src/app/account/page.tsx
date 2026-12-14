import Link from "next/link";
import { redirect } from "next/navigation";
import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import AccountClient from "@/components/account/AccountClient";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  // Without Supabase there is no account to show; say so plainly rather
  // than bouncing the visitor to a sign-in page that cannot work.
  if (!isSupabaseConfigured()) {
    return (
      <>
        <TopNavBar />
        <main className="flex-grow bg-background text-on-surface">
          <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
            <h1 className="text-2xl font-bold">Accounts are not set up yet</h1>
            <p className="text-on-surface-variant leading-relaxed">
              This deployment has no account backend configured. Every viewer
              still works without an account.
            </p>
            <Link
              href="/"
              className="inline-block px-4 py-2.5 rounded-xl bg-primary text-on-primary font-bold no-underline"
            >
              Back to the viewers
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  return (
    <>
      <TopNavBar />
      <main className="flex-grow bg-background text-on-surface">
        <AccountClient
          email={user.email ?? ""}
          userId={user.id}
        />
      </main>
      <Footer />
    </>
  );
}
