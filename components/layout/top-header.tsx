"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getNavigationItemByHref } from "@/lib/mock-data/navigation";
import type { DemoUser } from "@/types/user";

type TopHeaderProps = {
  onLogout: () => void;
  onOpenMobileNav: () => void;
  pathname: string;
  user: DemoUser;
};

export function TopHeader({
  onLogout,
  onOpenMobileNav,
  pathname,
  user,
}: TopHeaderProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const page =
    getNavigationItemByHref(pathname) ??
    getNavigationItemByHref(`/${pathname.split("/")[1]}`);
  const pageTitle = page?.label ?? "Dashboard";

  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-card/95 px-page py-3 backdrop-blur">
      <div className="flex min-w-0 items-center gap-3">
        <button
          aria-label="Buka navigasi"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-neutral hover:bg-muted-background lg:hidden"
          onClick={onOpenMobileNav}
          type="button"
        >
          <Menu aria-hidden="true" className="size-5" />
        </button>
        <div className="min-w-0">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1 text-xs text-muted-foreground">
              <li>
                <Link className="hover:text-primary" href={`/${user.role}`}>
                  StuntEdu
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="size-3.5" />
              </li>
              <li aria-current="page" className="truncate">
                {pageTitle}
              </li>
            </ol>
          </nav>
          <h1 className="mt-0.5 truncate font-heading text-base font-semibold text-foreground sm:text-lg">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="relative">
          <button
            aria-expanded={isNotificationsOpen}
            aria-label="Notifikasi"
            className="relative inline-flex size-10 items-center justify-center rounded-xl text-neutral hover:bg-muted-background"
            onClick={() => setIsNotificationsOpen((open) => !open)}
            type="button"
          >
            <Bell aria-hidden="true" className="size-5" />
            <span className="absolute right-2 top-2 size-2 rounded-full bg-tertiary" />
          </button>
          {isNotificationsOpen ? (
            <div
              className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-border bg-card p-4 shadow-card"
              role="status"
            >
              <p className="font-semibold text-foreground">Notifikasi</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Belum ada notifikasi baru.
              </p>
            </div>
          ) : null}
        </div>

        <div className="relative">
          <button
            aria-expanded={isProfileOpen}
            aria-label={`Profil ${user.name}, ${user.roleLabel}`}
            className="flex items-center gap-2 rounded-xl p-1.5 text-left hover:bg-muted-background sm:gap-3 sm:px-2"
            onClick={() => setIsProfileOpen((open) => !open)}
            type="button"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
              {user.initials}
            </span>
            <span className="hidden min-w-0 sm:block">
              <span className="block max-w-40 truncate text-sm font-semibold text-foreground">
                {user.name}
              </span>
              <span className="block text-xs text-muted-foreground">
                {user.roleLabel}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className="hidden size-4 text-neutral sm:block"
            />
          </button>

          {isProfileOpen ? (
            <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-border bg-card p-2 shadow-card">
              <Link
                aria-label="Buka pengaturan profil"
                className="block rounded-xl border-b border-border px-3 py-2 hover:bg-muted-background"
                href="/pengaturan"
                onClick={() => setIsProfileOpen(false)}
              >
                <p className="truncate text-sm font-semibold text-foreground">
                  {user.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-primary">
                    {user.roleLabel}
                  </p>
                  <span className="text-xs font-medium text-primary">
                    Kelola profil
                  </span>
                </div>
              </Link>
              <div className="pt-1">
                <Button
                  className="w-full justify-start text-rose-700 hover:bg-rose-50"
                  onClick={() => {
                    setIsProfileOpen(false);
                    onLogout();
                  }}
                  variant="ghost"
                >
                  <LogOut aria-hidden="true" className="size-4" />
                  Keluar
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
