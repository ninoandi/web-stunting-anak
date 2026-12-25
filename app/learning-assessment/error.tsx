"use client";

import { AssessmentErrorCard } from "@/components/assessment/assessment-error-card";

export default function LearningAssessmentError({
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
      title="Learning Assessment gagal dimuat"
    />
  );
}
