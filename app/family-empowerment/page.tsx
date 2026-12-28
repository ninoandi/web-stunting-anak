import { Suspense } from "react";
import { FamilyEmpowermentLoadingState } from "@/components/family-empowerment/family-empowerment-loading";
import { FamilyEmpowermentWorkspace } from "@/components/family-empowerment/family-empowerment-workspace";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";

async function FamilyEmpowermentRoute() {
  const currentUser = await requireUserRole("admin", "dosen", "mahasiswa");
  const workspace = await createServices().familyEmpowerment.loadWorkspace(
    currentUser.id,
  );

  return (
    <FamilyEmpowermentWorkspace
      currentUser={currentUser}
      initialGuides={workspace.guides}
      initialPlans={workspace.plans}
      selectableChildren={workspace.selectableChildren}
    />
  );
}

export default function FamilyEmpowermentPage() {
  return (
    <Suspense fallback={<FamilyEmpowermentLoadingState />}>
      <FamilyEmpowermentRoute />
    </Suspense>
  );
}
