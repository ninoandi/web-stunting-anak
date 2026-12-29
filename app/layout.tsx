import type { Metadata } from "next";
import { Montserrat, Plus_Jakarta_Sans } from "next/font/google";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { AppShell, AppShellLoading } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth/current-user";
import "./globals.css";

const headingFont = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

const bodyFont = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "StuntEdu",
  description: "Platform pembelajaran dan skrining awal pertumbuhan anak.",
};

async function AuthenticatedAppShell({ children }: { children: ReactNode }) {
  await connection();
  const initialUser = await getCurrentUser();

  return (
    <AuthProvider initialUser={initialUser}>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${headingFont.variable} ${bodyFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans text-foreground">
        <Suspense fallback={<AppShellLoading />}>
          <AuthenticatedAppShell>{children}</AuthenticatedAppShell>
        </Suspense>
      </body>
    </html>
  );
}
