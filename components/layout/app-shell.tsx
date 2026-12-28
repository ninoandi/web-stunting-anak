"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { TopHeader } from "@/components/layout/top-header";
import { useAuth } from "@/components/auth/auth-provider";
import { resolveRouteAccess } from "@/lib/auth/route-access";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <Suspense fallback={<AppShellLoading />}>
      <PathnameAwareAppShell>{children}</PathnameAwareAppShell>
    </Suspense>
  );
}

export function AppShellLoading() {
  return (
    <main
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-background px-page"
    >
      <span className="inline-flex items-center gap-3 text-sm text-muted-foreground">
        <span className="size-5 animate-spin rounded-full border-2 border-border border-t-primary" />
        Memuat sesi...
      </span>
    </main>
  );
}

function PathnameAwareAppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const { isLoading, logout, user } = useAuth();
  const isLoginRoute = pathname === "/login";
  const accessDecision = resolveRouteAccess(pathname, user?.role ?? null);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (accessDecision.action === "redirect") {
      router.replace(accessDecision.destination);
    }
  }, [accessDecision, isLoading, router]);

  if (isLoginRoute && !user) {
    return children;
  }

  if (isLoading || accessDecision.action === "redirect") {
    return <AppShellLoading />;
  }

  if (!user) {
    return null;
  }

  async function handleLogout() {
    setIsMobileNavOpen(false);
    await logout();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
        onNavigate={() => setIsMobileNavOpen(false)}
        onToggleCollapsed={() =>
          setIsSidebarCollapsed((collapsed) => !collapsed)
        }
        pathname={pathname}
        user={user}
      />
      {isMobileNavOpen ? (
        <button
          aria-label="Tutup menu navigasi"
          className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden"
          onClick={() => setIsMobileNavOpen(false)}
          type="button"
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          onLogout={handleLogout}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
          pathname={pathname}
          user={user}
        />
        <main className="min-w-0 flex-1 px-page py-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
