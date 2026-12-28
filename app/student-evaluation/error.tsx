"use client";

import { AssessmentErrorCard } from "@/components/assessment/assessment-error-card";

export default function StudentEvaluationError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <AssessmentErrorCard
      error={error}
      retry={retry}
      title="Rekap evaluasi mahasiswa gagal dimuat"
    />
  );
}
