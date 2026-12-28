import { Inter } from "next/font/google";
import type { ComponentType } from "react";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { DosenDashboard } from "@/components/dashboard/dosen-dashboard";
import { MahasiswaDashboard } from "@/components/dashboard/mahasiswa-dashboard";
import type { UserRole } from "@/types/user";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const dashboardByRole: Record<UserRole, ComponentType> = {
  admin: AdminDashboard,
  dosen: DosenDashboard,
  mahasiswa: MahasiswaDashboard,
};

export function RoleDashboardPage({ role }: { role: UserRole }) {
  const Dashboard = dashboardByRole[role];

  return (
    <div
      className={`${inter.variable} min-h-full`}
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      <Dashboard />
    </div>
  );
}
