import { Suspense } from "react";
import { AssessmentLoadingState } from "@/components/assessment/assessment-loading";
import { AssessmentManagerWorkspace } from "@/components/assessment/assessment-manager-workspace";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";

async function LearningAssessmentRoute() {
  const admin = await requireUserRole("admin");
  const services = createServices();

  const [assessmentsPage, recap] = await Promise.all([
    services.assessments.listManagedAssessments(
      admin.id,
      {},
      { limit: 100, offset: 0 },
    ),
    services.assessments.listEvaluationAttempts(admin.id),
  ]);

  return (
    <AssessmentManagerWorkspace
      initialAssessments={assessmentsPage.items}
      initialAttempts={recap.items}
      initialStats={recap.stats}
      mode="admin"
    />
  );
}

export default function LearningAssessmentPage() {
  return (
    <Suspense fallback={<AssessmentLoadingState />}>
      <LearningAssessmentRoute />
    </Suspense>
  );
}
