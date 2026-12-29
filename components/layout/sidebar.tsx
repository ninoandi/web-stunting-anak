import Link from "next/link";
import {
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { navigationByRole } from "@/lib/mock-data/navigation";
import { Brand } from "@/components/layout/brand";
import type { DemoUser } from "@/types/user";

type SidebarProps = {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: () => void;
  onToggleCollapsed: () => void;
  pathname: string;
  user: DemoUser;
};

export function Sidebar({
  isCollapsed,
  isMobileOpen,
  onCloseMobile,
  onNavigate,
  onToggleCollapsed,
  pathname,
  user,
}: SidebarProps) {
  const menuItems = navigationByRole[user.role];

  return (
    <aside
      aria-label="Navigasi utama"
      className={`fixed inset-y-0 left-0 z-50 flex h-screen w-72 flex-col border-r border-border bg-card transition-[width,transform,visibility] duration-200 lg:sticky lg:top-0 lg:z-20 ${
        isMobileOpen
          ? "visible translate-x-0"
          : "invisible -translate-x-full lg:visible lg:translate-x-0"
      } ${isCollapsed ? "lg:w-20" : "lg:w-72"}`}
    >
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
        <Link
          aria-label="StuntEdu - Dashboard"
          className="flex min-w-0 items-center gap-3"
          href={`/${user.role}`}
          onClick={onNavigate}
        >
          <Brand nameClassName={isCollapsed ? "lg:hidden" : ""} />
        </Link>
        <button
          aria-label="Tutup navigasi"
          className="rounded-lg p-2 text-neutral hover:bg-muted-background lg:hidden"
          onClick={onCloseMobile}
          type="button"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
        <button
          aria-label={isCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          aria-expanded={!isCollapsed}
          className="hidden rounded-lg p-2 text-neutral hover:bg-muted-background lg:inline-flex"
          onClick={onToggleCollapsed}
          type="button"
        >
          {isCollapsed ? (
            <PanelLeftOpen aria-hidden="true" className="size-5" />
          ) : (
            <PanelLeftClose aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Menu">
        {menuItems.map(({ href, icon: Icon, label }) => {
          const destination = href === "/dashboard" ? `/${user.role}` : href;
          const isActive =
            destination === pathname ||
            pathname.startsWith(`${destination}/`);

          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              aria-label={label}
              className={`relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-neutral hover:bg-muted-background hover:text-foreground"
              } ${isCollapsed ? "lg:justify-center lg:px-2" : ""}`}
              href={destination}
              key={href}
              onClick={onNavigate}
              title={isCollapsed ? label : undefined}
            >
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-primary"
                />
              ) : null}
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <span className={isCollapsed ? "lg:hidden" : ""}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div
        className={`shrink-0 border-t border-border p-4 text-xs text-muted-foreground ${
          isCollapsed ? "lg:hidden" : ""
        }`}
      >
        Sesi aktif · {user.roleLabel}
      </div>
    </aside>
  );
}
