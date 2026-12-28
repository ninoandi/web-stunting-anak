"use server";

import { revalidatePath } from "next/cache";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { ServiceError } from "@/lib/services/errors";
import type {
  AssessmentAttemptDetailView,
  AssessmentCategory,
  AssessmentOptionKey,
  AssessmentStatus,
  AssessmentSummaryView,
  ManagedQuestionView,
} from "@/types/assessment";

type ActionFailure = {
  ok: false;
  message: string;
};

export type AssessmentMutationResult =
  | {
      ok: true;
      message: string;
      assessment: AssessmentSummaryView;
    }
  | ActionFailure;

export type DeleteAssessmentResult =
  | {
      ok: true;
      message: string;
      deletedAssessmentId: string;
    }
  | ActionFailure;

export type LoadManagedAssessmentResult =
  | {
      ok: true;
      assessment: AssessmentSummaryView;
      questions: ManagedQuestionView[];
    }
  | ActionFailure;

export type QuestionMutationResult =
  | {
      ok: true;
      message: string;
      assessment: AssessmentSummaryView;
      questions: ManagedQuestionView[];
    }
  | ActionFailure;

export type LoadEvaluationAttemptDetailResult =
  | {
      ok: true;
      detail: AssessmentAttemptDetailView;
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

function revalidateAssessmentRoutes(assessmentId?: string) {
  revalidatePath("/assessment-management");
  revalidatePath("/learning-assessment");
  revalidatePath("/student-evaluation");
  revalidatePath("/my-assessment");
  if (assessmentId) {
    revalidatePath(`/my-assessment/${assessmentId}`);
  }
}

export async function createAssessmentAction(input: {
  title: string;
  description: string;
  category: AssessmentCategory;
  durationMinutes: number;
  passingScore: number;
}): Promise<AssessmentMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    const created = await services.assessments.createAssessment(
      actor.id,
      input,
    );
    const { assessment } = await services.assessments.getManagedAssessmentById(
      actor.id,
      created.id,
    );

    revalidateAssessmentRoutes(created.id);

    return {
      ok: true,
      message: `Evaluasi "${assessment.title}" berhasil dibuat sebagai draf. Tambahkan soal sebelum menerbitkan.`,
      assessment,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat membuat evaluasi baru.",
    );
  }
}

export async function updateAssessmentAction(input: {
  assessmentId: string;
  title: string;
  description: string;
  category: AssessmentCategory;
  durationMinutes: number;
  passingScore: number;
}): Promise<AssessmentMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    await services.assessments.updateAssessment(
      actor.id,
      input.assessmentId,
      {
        title: input.title,
        description: input.description,
        category: input.category,
        durationMinutes: input.durationMinutes,
        passingScore: input.passingScore,
      },
    );
    const { assessment } = await services.assessments.getManagedAssessmentById(
      actor.id,
      input.assessmentId,
    );

    revalidateAssessmentRoutes(input.assessmentId);

    return {
      ok: true,
      message: "Informasi evaluasi berhasil diperbarui.",
      assessment,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui informasi evaluasi.",
    );
  }
}

export async function setAssessmentStatusAction(input: {
  assessmentId: string;
  status: AssessmentStatus;
}): Promise<AssessmentMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    await services.assessments.setAssessmentStatus(
      actor.id,
      input.assessmentId,
      input.status,
    );
    const { assessment } = await services.assessments.getManagedAssessmentById(
      actor.id,
      input.assessmentId,
    );

    revalidateAssessmentRoutes(input.assessmentId);

    return {
      ok: true,
      message:
        input.status === "published"
          ? `Evaluasi "${assessment.title}" berhasil diterbitkan untuk mahasiswa.`
          : `Evaluasi "${assessment.title}" dikembalikan ke status draf.`,
      assessment,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat mengubah status publikasi evaluasi.",
    );
  }
}

export async function deleteAssessmentAction(input: {
  assessmentId: string;
}): Promise<DeleteAssessmentResult> {
  const actor = await requireUserRole(["admin", "dosen"]);

  try {
    await createServices().assessments.deleteAssessment(
      actor.id,
      input.assessmentId,
    );

    revalidateAssessmentRoutes(input.assessmentId);

    return {
      ok: true,
      message: "Evaluasi beserta seluruh soal dan riwayatnya berhasil dihapus.",
      deletedAssessmentId: input.assessmentId,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus evaluasi.",
    );
  }
}

export async function loadManagedAssessmentQuestionsAction(input: {
  assessmentId: string;
}): Promise<LoadManagedAssessmentResult> {
  const actor = await requireUserRole(["admin", "dosen"]);

  try {
    const data = await createServices().assessments.getManagedAssessmentById(
      actor.id,
      input.assessmentId,
    );

    return {
      ok: true,
      assessment: data.assessment,
      questions: data.questions,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memuat daftar soal evaluasi.",
    );
  }
}

export async function addAssessmentQuestionAction(input: {
  assessmentId: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AssessmentOptionKey;
  explanation: string;
}): Promise<QuestionMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    await services.assessments.addQuestion(actor.id, input.assessmentId, {
      questionText: input.questionText,
      optionA: input.optionA,
      optionB: input.optionB,
      optionC: input.optionC,
      optionD: input.optionD,
      correctOption: input.correctOption,
      explanation: input.explanation,
    });

    const data = await services.assessments.getManagedAssessmentById(
      actor.id,
      input.assessmentId,
    );

    revalidateAssessmentRoutes(input.assessmentId);

    return {
      ok: true,
      message: "Soal pilihan ganda baru berhasil ditambahkan.",
      assessment: data.assessment,
      questions: data.questions,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menambahkan soal pilihan ganda.",
    );
  }
}

export async function updateAssessmentQuestionAction(input: {
  assessmentId: string;
  questionId: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AssessmentOptionKey;
  explanation: string;
}): Promise<QuestionMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    await services.assessments.updateQuestion(actor.id, input.questionId, {
      questionText: input.questionText,
      optionA: input.optionA,
      optionB: input.optionB,
      optionC: input.optionC,
      optionD: input.optionD,
      correctOption: input.correctOption,
      explanation: input.explanation,
    });

    const data = await services.assessments.getManagedAssessmentById(
      actor.id,
      input.assessmentId,
    );

    revalidateAssessmentRoutes(input.assessmentId);

    return {
      ok: true,
      message: "Soal evaluasi berhasil diperbarui.",
      assessment: data.assessment,
      questions: data.questions,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui soal evaluasi.",
    );
  }
}

export async function deleteAssessmentQuestionAction(input: {
  assessmentId: string;
  questionId: string;
}): Promise<QuestionMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    await services.assessments.deleteQuestion(actor.id, input.questionId);
    const data = await services.assessments.getManagedAssessmentById(
      actor.id,
      input.assessmentId,
    );

    revalidateAssessmentRoutes(input.assessmentId);

    return {
      ok: true,
      message:
        data.questions.length === 0
          ? "Soal terakhir dihapus. Status evaluasi otomatis dikembalikan ke draf."
          : "Soal evaluasi berhasil dihapus.",
      assessment: data.assessment,
      questions: data.questions,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus soal evaluasi.",
    );
  }
}

export async function getEvaluationAttemptDetailAction(input: {
  attemptId: string;
}): Promise<LoadEvaluationAttemptDetailResult> {
  const actor = await requireUserRole(["admin", "dosen"]);

  try {
    const detail = await createServices().assessments.getAttemptResult(
      actor.id,
      input.attemptId,
    );
    return {
      ok: true,
      detail,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memuat rincian jawaban mahasiswa.",
    );
  }
}
