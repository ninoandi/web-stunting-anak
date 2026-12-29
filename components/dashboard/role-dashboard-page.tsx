import { Inter } from "next/font/google";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { DosenDashboard } from "@/components/dashboard/dosen-dashboard";
import { MahasiswaDashboard } from "@/components/dashboard/mahasiswa-dashboard";
import { loadRoleDashboardData } from "@/lib/services/dashboard-data";
import type { SessionUser } from "@/types/user";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export async function RoleDashboardPage({ actor }: { actor: SessionUser }) {
  const dashboard = await loadRoleDashboardData(actor);

  return (
    <div
      className={`${inter.variable} min-h-full`}
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      {dashboard.role === "admin" ? (
        <AdminDashboard data={dashboard.data} />
      ) : dashboard.role === "dosen" ? (
        <DosenDashboard data={dashboard.data} />
      ) : (
        <MahasiswaDashboard data={dashboard.data} />
      )}
    </div>
  );
}
