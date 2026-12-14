import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your account - FileViewerHub",
  description:
    "Your recently opened files, saved files and account settings on FileViewerHub.",
  // Private, per-user pages must never be indexed.
  robots: { index: false, follow: false },
};

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
