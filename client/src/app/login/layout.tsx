import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login - FileViewerHub",
  description: "Sign in to your FileViewerHub account.",
  alternates: {
    canonical: "https://fileviewerhub.com/login",
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
