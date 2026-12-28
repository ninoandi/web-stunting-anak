import { Suspense } from "react";
import { AssessmentLoadingState } from "@/components/assessment/assessment-loading";
import { StudentAssessmentCatalog } from "@/components/assessment/student-assessment-catalog";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";

async function MyAssessmentCatalogRoute() {
  const student = await requireUserRole("mahasiswa");
  const items =
    await createServices().assessments.listPublishedCatalogForStudent(
      student.id,
    );

  return <StudentAssessmentCatalog items={items} />;
}

export default function MyAssessmentPage() {
  return (
    <Suspense fallback={<AssessmentLoadingState />}>
      <MyAssessmentCatalogRoute />
    </Suspense>
  );
}
