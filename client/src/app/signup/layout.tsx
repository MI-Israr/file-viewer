import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign Up - FileViewerHub",
  description: "Create a free account with FileViewerHub.",
  alternates: {
    canonical: "https://fileviewerhub.com/signup",
  },
};

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
