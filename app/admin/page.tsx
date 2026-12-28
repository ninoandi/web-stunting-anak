import { Suspense } from "react";
import { RoleDashboardPage } from "@/components/dashboard/role-dashboard-page";
import { requireUserRole } from "@/lib/auth/current-user";

async function AdminDashboardGuard() {
  await requireUserRole("admin");
  return <RoleDashboardPage role="admin" />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminDashboardGuard />
    </Suspense>
  );
}
