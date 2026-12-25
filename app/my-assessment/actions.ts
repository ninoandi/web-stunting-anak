"use server";

import { revalidatePath } from "next/cache";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { ServiceError } from "@/lib/services/errors";
import type { AssessmentAttemptDetailView } from "@/types/assessment";

type ActionFailure = {
  ok: false;
  message: string;
};

export type SubmitAssessmentAttemptResult =
  | {
      ok: true;
      message: string;
      result: AssessmentAttemptDetailView;
    }
  | ActionFailure;

export type LoadMyAttemptResult =
  | {
      ok: true;
      result: AssessmentAttemptDetailView;
    }
  | ActionFailure;

function formatActionError(
  error: unknown,
  fallbackMessage: string,
): ActionFailure {
  if (error instanceof ServiceError) {
    return {
      ok: false,
      message: error.message,
    };
  }

  console.error(fallbackMessage, error);
  return {
    ok: false,
    message: fallbackMessage,
  };
}

export async function submitAssessmentAttemptAction(input: {
  assessmentId: string;
  answers: Record<string, string>;
}): Promise<SubmitAssessmentAttemptResult> {
  const student = await requireUserRole(["mahasiswa"]);

  try {
    const result = await createServices().assessments.submitAttempt(
      student.id,
      input.assessmentId,
      { answers: input.answers },
    );

    revalidatePath("/my-assessment");
    revalidatePath(`/my-assessment/${input.assessmentId}`);
    revalidatePath("/student-evaluation");
    revalidatePath("/learning-assessment");
    revalidatePath("/assessment-management");

    return {
      ok: true,
      message: result.passed
        ? `Selamat! Anda lulus evaluasi ini dengan nilai ${result.score}.`
        : `Evaluasi selesai dikumpulkan dengan nilai ${result.score}. Pelajari pembahasan di bawah untuk memperkuat pemahaman Anda.`,
      result,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menilai dan menyimpan jawaban evaluasi Anda.",
    );
  }
}

export async function getMyAttemptDetailAction(input: {
  attemptId: string;
}): Promise<LoadMyAttemptResult> {
  const student = await requireUserRole(["mahasiswa"]);

  try {
    const result = await createServices().assessments.getAttemptResult(
      student.id,
      input.attemptId,
    );
    return {
      ok: true,
      result,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memuat rincian hasil evaluasi.",
    );
  }
}
