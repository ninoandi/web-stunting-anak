import { Suspense } from "react";
import { RoleDashboardPage } from "@/components/dashboard/role-dashboard-page";
import { requireUserRole } from "@/lib/auth/current-user";

async function MahasiswaDashboardGuard() {
  await requireUserRole("mahasiswa");
  return <RoleDashboardPage role="mahasiswa" />;
}

export default function MahasiswaPage() {
  return (
    <Suspense fallback={null}>
      <MahasiswaDashboardGuard />
    </Suspense>
  );
}
