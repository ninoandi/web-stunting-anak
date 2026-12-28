import { Suspense } from "react";
import { AssessmentLoadingState } from "@/components/assessment/assessment-loading";
import { EvaluationRecapPanel } from "@/components/assessment/evaluation-recap-panel";
import { PageHeader } from "@/components/ui/page-header";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";

async function StudentEvaluationRoute() {
  const lecturer = await requireUserRole("dosen");
  const recap = await createServices().assessments.listEvaluationAttempts(
    lecturer.id,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        description="Pantau skor, tingkat kelulusan, dan rincian jawaban evaluasi dari mahasiswa yang berada dalam bimbingan akademik Anda."
        eyebrow="Pemantauan Pengajar"
        title="Student Evaluation"
      />
      <EvaluationRecapPanel
        attempts={recap.items}
        scopeDescription="Menampilkan hasil pengerjaan evaluasi mahasiswa bimbingan Anda sesuai penugasan pembimbing akademik di MySQL."
        stats={recap.stats}
      />
    </div>
  );
}

export default function StudentEvaluationPage() {
  return (
    <Suspense fallback={<AssessmentLoadingState />}>
      <StudentEvaluationRoute />
    </Suspense>
  );
}
