"use server";

import { revalidatePath } from "next/cache";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { ServiceError, ValidationError } from "@/lib/services/errors";
import type { CaseDifficulty } from "@/types/case-study";
import type { SubmittedCaseAnalysisView } from "@/types/student-case-analysis";

export type CaseStudyMutationResult =
  | {
      ok: true;
      message: string;
      slug?: string;
    }
  | {
      ok: false;
      message: string;
    };

export type SaveStudentCaseAnalysisResult =
  | {
      ok: true;
      message: string;
      analysis: SubmittedCaseAnalysisView;
    }
  | {
      ok: false;
      message: string;
    };

function parseLines(raw: FormDataEntryValue | null): string[] {
  return String(raw ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseEstimatedDuration(raw: FormDataEntryValue | null): number {
  const text = String(raw ?? "").trim();
  if (!text) {
    return 20;
  }

  const parsed = Number(text);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : Number.NaN;
}

function parseDifficulty(raw: FormDataEntryValue | null): CaseDifficulty {
  const value = String(raw ?? "").trim();
  if (value === "Pemula" || value === "Menengah" || value === "Lanjutan") {
    return value;
  }

  throw new ValidationError("Pilih tingkat kesulitan studi kasus yang valid.");
}

function formatActionError(
  error: unknown,
  fallbackMessage: string,
): { ok: false; message: string } {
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

export async function createCaseStudyAction(
  input: FormData,
): Promise<CaseStudyMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);

  try {
    const created =
      await createServices().caseStudies.createPublishedCaseStudy(actor.id, {
        title: String(input.get("title") ?? ""),
        description: String(input.get("description") ?? ""),
        category: String(input.get("category") ?? ""),
        difficulty: parseDifficulty(input.get("difficulty")),
        publishedAt: String(input.get("publishedAt") ?? ""),
        estimatedDuration: parseEstimatedDuration(
          input.get("estimatedDuration"),
        ),
        background: String(input.get("background") ?? ""),
        caseDescription: String(input.get("caseDescription") ?? ""),
        supportingData: parseLines(input.get("supportingData")),
        riskFactors: parseLines(input.get("riskFactors")),
        analysisQuestions: parseLines(input.get("analysisQuestions")),
        discussion: String(input.get("discussion") ?? ""),
        recommendations: parseLines(input.get("recommendations")),
        references: parseLines(input.get("references")),
      });

    revalidatePath("/case-studies");
    revalidatePath(`/case-studies/${created.slug}`);

    return {
      ok: true,
      slug: created.slug,
      message: `Studi kasus "${created.title}" berhasil disimpan.`,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menyimpan studi kasus baru.",
    );
  }
}

export async function updateCaseStudyAction(
  input: FormData,
): Promise<CaseStudyMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const caseStudyId = String(input.get("caseStudyId") ?? "").trim();

  try {
    const updated = await createServices().caseStudies.update(
      actor.id,
      caseStudyId,
      {
        title: String(input.get("title") ?? ""),
        description: String(input.get("description") ?? ""),
        category: String(input.get("category") ?? ""),
        difficulty: parseDifficulty(input.get("difficulty")),
        publishedAt: String(input.get("publishedAt") ?? ""),
        estimatedDuration: parseEstimatedDuration(
          input.get("estimatedDuration"),
        ),
        background: String(input.get("background") ?? ""),
        caseDescription: String(input.get("caseDescription") ?? ""),
        supportingData: parseLines(input.get("supportingData")),
        riskFactors: parseLines(input.get("riskFactors")),
        analysisQuestions: parseLines(input.get("analysisQuestions")),
        discussion: String(input.get("discussion") ?? ""),
        recommendations: parseLines(input.get("recommendations")),
        references: parseLines(input.get("references")),
      },
    );

    revalidatePath("/case-studies");
    revalidatePath(`/case-studies/${updated.slug}`);

    return {
      ok: true,
      slug: updated.slug,
      message: `Studi kasus "${updated.title}" berhasil diperbarui.`,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui studi kasus.",
    );
  }
}

export async function deleteCaseStudyAction(
  input: FormData,
): Promise<CaseStudyMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const caseStudyId = String(input.get("caseStudyId") ?? "").trim();

  try {
    const deleted = await createServices().caseStudies.delete(
      actor.id,
      caseStudyId,
    );

    revalidatePath("/case-studies");
    revalidatePath(`/case-studies/${deleted.slug}`);

    return {
      ok: true,
      slug: deleted.slug,
      message: `Studi kasus "${deleted.title}" berhasil dihapus.`,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus studi kasus.",
    );
  }
}

export async function saveStudentCaseAnalysisAction(
  input: FormData,
): Promise<SaveStudentCaseAnalysisResult> {
  const student = await requireUserRole(["mahasiswa"]);
  const caseStudyId = String(input.get("caseStudyId") ?? "").trim();
  const caseSlug = String(input.get("caseSlug") ?? "").trim();
  const reflection = String(input.get("reflection") ?? "");
  const answersJson = String(input.get("answersJson") ?? "{}");

  try {
    let parsedAnswers: unknown;
    try {
      parsedAnswers = JSON.parse(answersJson);
    } catch {
      throw new ValidationError("Format jawaban analisis tidak valid.");
    }

    if (
      typeof parsedAnswers !== "object" ||
      parsedAnswers === null ||
      Array.isArray(parsedAnswers)
    ) {
      throw new ValidationError("Format jawaban analisis tidak valid.");
    }

    const answersRecord: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsedAnswers)) {
      answersRecord[key] = typeof value === "string" ? value : "";
    }

    const saved = await createServices().caseStudies.submitMyAnalysis(
      student.id,
      caseStudyId,
      {
        answers: answersRecord,
        reflection,
      },
    );

    revalidatePath("/case-studies");
    if (caseSlug) {
      revalidatePath(`/case-studies/${caseSlug}`);
    }

    return {
      ok: true,
      message: "Jawaban analisis dan refleksi Anda berhasil disimpan ke server.",
      analysis: {
        id: saved.id,
        caseStudyId: saved.caseStudyId,
        studentId: saved.studentId,
        studentName: student.name,
        studentEmail: student.email,
        studentInitials: student.initials,
        answers: saved.answers,
        reflection: saved.reflection,
        status: saved.status,
        createdAtIso: saved.createdAt.toISOString(),
        updatedAtIso: saved.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menyimpan analisis studi kasus.",
    );
  }
}
