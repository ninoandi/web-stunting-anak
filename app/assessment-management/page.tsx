import { Suspense } from "react";
import { AssessmentLoadingState } from "@/components/assessment/assessment-loading";
import { AssessmentManagerWorkspace } from "@/components/assessment/assessment-manager-workspace";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";

async function AssessmentManagementRoute() {
  const lecturer = await requireUserRole("dosen");
  const assessmentsPage =
    await createServices().assessments.listManagedAssessments(
      lecturer.id,
      {},
      { limit: 100, offset: 0 },
    );

  return (
    <AssessmentManagerWorkspace
      initialAssessments={assessmentsPage.items}
      mode="dosen"
    />
  );
}

export default function AssessmentManagementPage() {
  return (
    <Suspense fallback={<AssessmentLoadingState />}>
      <AssessmentManagementRoute />
    </Suspense>
  );
}
