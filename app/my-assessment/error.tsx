"use client";

import { AssessmentErrorCard } from "@/components/assessment/assessment-error-card";

export default function MyAssessmentError({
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
      title="Daftar evaluasi gagal dimuat"
    />
  );
}
