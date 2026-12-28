import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";
import { AssessmentLoadingState } from "@/components/assessment/assessment-loading";
import { StudentQuizRunner } from "@/components/assessment/student-quiz-runner";
import { Card } from "@/components/ui/card";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/services/errors";
import type { AssessmentAttemptDetailView } from "@/types/assessment";

type StudentQuizPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    attempt?: string | string[];
  }>;
};

function AssessmentNotFoundCard() {
  return (
    <Card className="mx-auto max-w-xl border-dashed py-12 text-center shadow-none">
      <FileSearch
        aria-hidden="true"
        className="mx-auto size-10 text-neutral"
      />
      <h1 className="mt-4 font-heading text-xl font-bold text-foreground">
        Evaluasi tidak ditemukan
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Kuis mungkin belum diterbitkan, sudah dihapus, atau tautan evaluasi
        tidak valid.
      </p>
      <Link
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        href="/my-assessment"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Kembali ke daftar evaluasi
      </Link>
    </Card>
  );
}

async function StudentQuizRoute({
  params,
  searchParams,
}: StudentQuizPageProps) {
  const student = await requireUserRole("mahasiswa");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const services = createServices();

  let paper;
  try {
    paper = await services.assessments.getQuizPaperForStudent(student.id, id);
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      error instanceof ForbiddenError ||
      error instanceof ValidationError
    ) {
      return <AssessmentNotFoundCard />;
    }
    throw error;
  }

  let initialAttemptResult: AssessmentAttemptDetailView | null = null;
  const requestedAttemptId =
    typeof query.attempt === "string" ? query.attempt.trim() : "";
  if (requestedAttemptId) {
    try {
      const detail = await services.assessments.getAttemptResult(
        student.id,
        requestedAttemptId,
      );
      if (detail.assessmentId === paper.assessment.id) {
        initialAttemptResult = detail;
      }
    } catch (error) {
      if (
        !(
          error instanceof NotFoundError ||
          error instanceof ForbiddenError ||
          error instanceof ValidationError
        )
      ) {
        throw error;
      }
    }
  }

  return (
    <StudentQuizRunner
      assessment={paper.assessment}
      initialAttemptResult={initialAttemptResult}
      myAttempts={paper.myAttempts}
      questions={paper.questions}
    />
  );
}

export default function StudentQuizPage({
  params,
  searchParams,
}: StudentQuizPageProps) {
  return (
    <Suspense
      fallback={
        <AssessmentLoadingState label="Memuat lembar soal evaluasi..." />
      }
    >
      <StudentQuizRoute params={params} searchParams={searchParams} />
    </Suspense>
  );
}
