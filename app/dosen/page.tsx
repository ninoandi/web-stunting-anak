import { Suspense } from "react";
import { RoleDashboardPage } from "@/components/dashboard/role-dashboard-page";
import { requireUserRole } from "@/lib/auth/current-user";

async function DosenDashboardGuard() {
  await requireUserRole("dosen");
  return <RoleDashboardPage role="dosen" />;
}

export default function DosenPage() {
  return (
    <Suspense fallback={null}>
      <DosenDashboardGuard />
    </Suspense>
  );
}
