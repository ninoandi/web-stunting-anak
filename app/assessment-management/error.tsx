"use client";

import { AssessmentErrorCard } from "@/components/assessment/assessment-error-card";

export default function AssessmentManagementError({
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
      title="Manajemen kuis evaluasi gagal dimuat"
    />
  );
}
