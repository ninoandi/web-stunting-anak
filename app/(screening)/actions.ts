"use server";

import { revalidatePath } from "next/cache";
import { requireUserRole } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { createMysqlRepositories } from "@/lib/repositories/mysql";
import { createServices } from "@/lib/services/create-services";
import {
  NotFoundError,
  ServiceError,
  ValidationError,
} from "@/lib/services/errors";
import {
  toAIConversationSessionView,
  toAIMessageView,
  toChildProfileView,
  toScreeningRecordView,
  toScreeningReviewView,
} from "@/lib/services/screening-workspace";
import type { AIConversationSession } from "@/types/ai-conversation";
import type { AIMessage } from "@/types/ai-message";
import type { DatabaseChild } from "@/types/database";
import type {
  ChildGender,
  ChildProfile,
  MeasurementMethod,
  ScreeningRecord,
  ScreeningReview,
  ScreeningReviewStatus,
} from "@/types/screening";

export type ActionFailure = {
  ok: false;
  message: string;
};

export type ChildProfileMutationResult =
  | {
      ok: true;
      message: string;
      child: ChildProfile;
    }
  | ActionFailure;

export type ScreeningMutationResult =
  | {
      ok: true;
      message: string;
      child: ChildProfile;
      screening: ScreeningRecord;
    }
  | ActionFailure;

export type DeleteScreeningResult =
  | {
      ok: true;
      message: string;
      deletedScreeningId: string;
    }
  | ActionFailure;

export type SaveScreeningReviewResult =
  | {
      ok: true;
      message: string;
      review: ScreeningReview;
      screeningReviewStatus: ScreeningReviewStatus;
    }
  | ActionFailure;

export type StartAIConversationResult =
  | {
      ok: true;
      session: AIConversationSession;
    }
  | ActionFailure;

export type SendAIMessageResult =
  | {
      ok: true;
      conversationTitle: string;
      updatedAt: string;
      contextSummary: string;
      userMessage: AIMessage;
      assistantMessage: AIMessage;
    }
  | ActionFailure;

export type CreateChildProfileInput = {
  childCode?: string;
  name: string;
  birthDate: string;
  gender: ChildGender;
  ownerStudentId?: string | null;
  referenceYearDate?: string;
};

export type UpdateChildProfileInput = {
  childId: string;
  name: string;
  birthDate: string;
  gender: ChildGender;
  screeningId?: string;
};

export type CreateScreeningInput = {
  childMode: "new" | "existing";
  childId?: string;
  childName?: string;
  birthDate?: string;
  gender?: ChildGender;
  studentId?: string;
  examinationDate: string;
  weight: number;
  height: number;
  measurementMethod: MeasurementMethod;
  breastfeedingHistory: string;
  dietaryPattern: string;
  diseaseHistory: string;
  sanitationCondition: string;
  socioeconomicCondition: string;
  observationNotes: string;
};

export type UpdateScreeningInput = {
  screeningId: string;
  childName?: string;
  birthDate?: string;
  gender?: ChildGender;
  examinationDate: string;
  weight: number;
  height: number;
  measurementMethod: MeasurementMethod;
  breastfeedingHistory: string;
  dietaryPattern: string;
  diseaseHistory: string;
  sanitationCondition: string;
  socioeconomicCondition: string;
  observationNotes: string;
};

export type SaveScreeningReviewInput = {
  screeningId: string;
  feedback: string;
  riskFactorFeedback: string;
  recommendation: string;
  followUpQuestions: string;
  status: ScreeningReviewStatus;
};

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

function revalidateScreeningPaths(screeningId?: string) {
  revalidatePath("/stunting-screening");
  revalidatePath("/stunting-screening/new");
  revalidatePath("/screening-monitoring");
  if (screeningId) {
    revalidatePath(`/stunting-screening/${screeningId}`);
    revalidatePath(`/stunting-screening/${screeningId}/edit`);
    revalidatePath(`/stunting-screening/${screeningId}/report`);
    revalidatePath(`/stunting-screening/${screeningId}/ai`);
  }
}

export async function createChildProfileAction(
  input: CreateChildProfileInput,
): Promise<ChildProfileMutationResult> {
  const actor = await requireUserRole(["admin", "mahasiswa"]);

  try {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new ValidationError("Nama atau inisial anak wajib diisi.");
    }

    const created = await createServices().children.create(actor.id, {
      childCode: input.childCode?.trim() || undefined,
      name: trimmedName,
      birthDate: input.birthDate,
      gender: input.gender,
      ownerStudentId:
        actor.role === "admin" ? (input.ownerStudentId ?? null) : actor.id,
      referenceYearDate: input.referenceYearDate,
    });

    revalidateScreeningPaths();

    return {
      ok: true,
      message: `Profil anak ${created.childCode} berhasil disimpan.`,
      child: toChildProfileView(created),
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menyimpan profil anak.",
    );
  }
}

export async function updateChildProfileAction(
  input: UpdateChildProfileInput,
): Promise<ChildProfileMutationResult> {
  const actor = await requireUserRole(["admin", "mahasiswa"]);

  try {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new ValidationError("Nama atau inisial anak wajib diisi.");
    }

    const updated = await createServices().children.update(
      actor.id,
      input.childId,
      {
        name: trimmedName,
        birthDate: input.birthDate,
        gender: input.gender,
      },
    );
    if (!updated) {
      throw new NotFoundError("Profil anak tidak ditemukan.");
    }

    revalidateScreeningPaths(input.screeningId);

    return {
      ok: true,
      message: `Profil anak ${updated.childCode} berhasil diperbarui.`,
      child: toChildProfileView(updated),
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui profil anak.",
    );
  }
}

export async function createScreeningAction(
  input: CreateScreeningInput,
): Promise<ScreeningMutationResult> {
  const actor = await requireUserRole(["admin", "mahasiswa"]);
  const services = createServices();
  const repositories = createMysqlRepositories(db);

  let newlyCreatedChildId: DatabaseChild["id"] | null = null;

  try {
    if (!Number.isFinite(input.weight) || input.weight <= 0) {
      throw new ValidationError(
        "Berat badan harus berupa angka positif dalam satuan kg.",
      );
    }
    if (!Number.isFinite(input.height) || input.height <= 0) {
      throw new ValidationError(
        "Tinggi atau panjang badan harus berupa angka positif dalam satuan cm.",
      );
    }

    let child: DatabaseChild;
    let targetStudentId: string;

    if (input.childMode === "existing") {
      if (!input.childId?.trim()) {
        throw new ValidationError("Pilih profil anak terlebih dahulu.");
      }
      child = await services.children.getById(actor.id, input.childId.trim());
      if (actor.role === "mahasiswa") {
        targetStudentId = actor.id;
      } else {
        targetStudentId =
          input.studentId?.trim() || child.ownerStudentId || "";
        if (!targetStudentId) {
          throw new ValidationError(
            "Pilih mahasiswa pemeriksa untuk pemeriksaan ini.",
          );
        }
      }
    } else {
      const trimmedChildName = input.childName?.trim() ?? "";
      if (!trimmedChildName) {
        throw new ValidationError("Nama atau inisial anak wajib diisi.");
      }
      if (!input.birthDate) {
        throw new ValidationError("Tanggal lahir anak wajib diisi.");
      }
      if (!input.gender) {
        throw new ValidationError("Pilih jenis kelamin anak.");
      }
      if (input.birthDate > input.examinationDate) {
        throw new ValidationError(
          "Tanggal lahir tidak boleh melewati tanggal pemeriksaan.",
        );
      }

      if (actor.role === "mahasiswa") {
        targetStudentId = actor.id;
      } else {
        targetStudentId = input.studentId?.trim() ?? "";
        if (!targetStudentId) {
          throw new ValidationError(
            "Pilih mahasiswa pemeriksa untuk pemeriksaan ini.",
          );
        }
      }

      child = await services.children.create(actor.id, {
        name: trimmedChildName,
        birthDate: input.birthDate,
        gender: input.gender,
        ownerStudentId: targetStudentId,
        referenceYearDate: input.examinationDate,
      });
      newlyCreatedChildId = child.id;
    }

    const createdScreening = await services.screenings.create(actor.id, {
      childId: child.id,
      studentId: targetStudentId,
      examinationDate: input.examinationDate,
      weight: input.weight,
      height: input.height,
      measurementMethod: input.measurementMethod,
      breastfeedingHistory: input.breastfeedingHistory,
      dietaryPattern: input.dietaryPattern,
      diseaseHistory: input.diseaseHistory,
      sanitationCondition: input.sanitationCondition,
      socioeconomicCondition: input.socioeconomicCondition,
      observationNotes: input.observationNotes,
    });

    const studentRows = await repositories.users.findByIds([
      createdScreening.studentId,
    ]);
    const studentName = studentRows[0]?.name ?? actor.name;

    revalidateScreeningPaths(createdScreening.id);

    return {
      ok: true,
      message: "Pemeriksaan berhasil disimpan dan ditambahkan ke daftar.",
      child: toChildProfileView(child),
      screening: toScreeningRecordView(createdScreening, studentName),
    };
  } catch (error) {
    if (newlyCreatedChildId) {
      try {
        await repositories.children.delete(newlyCreatedChildId);
      } catch {
        // Ignore cleanup failure and return original business error
      }
    }
    return formatActionError(
      error,
      "Terjadi kendala saat menyimpan pemeriksaan.",
    );
  }
}

export async function updateScreeningAction(
  input: UpdateScreeningInput,
): Promise<ScreeningMutationResult> {
  const actor = await requireUserRole(["admin", "mahasiswa"]);
  const services = createServices();
  const repositories = createMysqlRepositories(db);

  try {
    const existingScreening = await services.screenings.getById(
      actor.id,
      input.screeningId,
    );
    const existingChild = await repositories.children.findById(
      existingScreening.childId,
    );
    if (!existingChild) {
      throw new NotFoundError("Profil anak pada pemeriksaan tidak ditemukan.");
    }

    const canEditChild =
      actor.role === "admin" || existingChild.ownerStudentId === actor.id;
    const nextChildName =
      input.childName !== undefined ? input.childName.trim() : undefined;
    const nextBirthDate = input.birthDate;
    const nextGender = input.gender;

    if (canEditChild && nextChildName !== undefined && !nextChildName) {
      throw new ValidationError("Nama atau inisial anak wajib diisi.");
    }
    if (
      canEditChild &&
      nextBirthDate !== undefined &&
      nextBirthDate > input.examinationDate
    ) {
      throw new ValidationError(
        "Tanggal lahir tidak boleh melewati tanggal pemeriksaan.",
      );
    }

    const shouldUpdateChild =
      canEditChild &&
      ((nextChildName !== undefined &&
        nextChildName !== (existingChild.name ?? "")) ||
        (nextBirthDate !== undefined &&
          nextBirthDate !== existingChild.birthDate) ||
        (nextGender !== undefined && nextGender !== existingChild.gender));

    const updateChildFirst =
      shouldUpdateChild &&
      (nextBirthDate === undefined ||
        nextBirthDate <= existingChild.birthDate);

    let finalChild: DatabaseChild = existingChild;

    if (shouldUpdateChild && updateChildFirst) {
      const updatedChild = await services.children.update(
        actor.id,
        existingChild.id,
        {
          name: nextChildName,
          birthDate: nextBirthDate,
          gender: nextGender,
        },
      );
      if (updatedChild) {
        finalChild = updatedChild;
      }
    }

    const updatedScreening = await services.screenings.update(
      actor.id,
      existingScreening.id,
      {
        examinationDate: input.examinationDate,
        weight: input.weight,
        height: input.height,
        measurementMethod: input.measurementMethod,
        breastfeedingHistory: input.breastfeedingHistory,
        dietaryPattern: input.dietaryPattern,
        diseaseHistory: input.diseaseHistory,
        sanitationCondition: input.sanitationCondition,
        socioeconomicCondition: input.socioeconomicCondition,
        observationNotes: input.observationNotes,
      },
    );

    if (shouldUpdateChild && !updateChildFirst) {
      const updatedChild = await services.children.update(
        actor.id,
        existingChild.id,
        {
          name: nextChildName,
          birthDate: nextBirthDate,
          gender: nextGender,
        },
      );
      if (updatedChild) {
        finalChild = updatedChild;
      }
    }

    const studentRows = await repositories.users.findByIds([
      updatedScreening.studentId,
    ]);
    const studentName = studentRows[0]?.name ?? "Mahasiswa";

    revalidateScreeningPaths(updatedScreening.id);

    return {
      ok: true,
      message: "Perubahan pemeriksaan berhasil disimpan.",
      child: toChildProfileView(finalChild),
      screening: toScreeningRecordView(updatedScreening, studentName),
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui pemeriksaan.",
    );
  }
}

export async function deleteScreeningAction(input: {
  screeningId: string;
}): Promise<DeleteScreeningResult> {
  const actor = await requireUserRole(["admin", "mahasiswa"]);

  try {
    await createServices().screenings.delete(actor.id, input.screeningId, {
      confirmRelatedDataDeletion: true,
    });

    revalidateScreeningPaths(input.screeningId);

    return {
      ok: true,
      message: "Pemeriksaan berhasil dihapus.",
      deletedScreeningId: input.screeningId,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus pemeriksaan.",
    );
  }
}

export async function saveScreeningReviewAction(
  input: SaveScreeningReviewInput,
): Promise<SaveScreeningReviewResult> {
  const reviewer = await requireUserRole(["dosen", "admin"]);
  const services = createServices();

  try {
    if (!input.feedback.trim()) {
      throw new ValidationError(
        "Catatan evaluasi analisis mahasiswa wajib diisi.",
      );
    }

    const saved = await services.reviews.createOrUpdate(
      reviewer.id,
      input.screeningId,
      {
        feedback: input.feedback,
        riskFactorFeedback: input.riskFactorFeedback,
        recommendation: input.recommendation,
        followUpQuestions: input.followUpQuestions,
        status: input.status,
      },
    );

    const updatedScreening = await services.screenings.getById(
      reviewer.id,
      input.screeningId,
    );

    revalidateScreeningPaths(input.screeningId);

    return {
      ok: true,
      message: "Review akademik berhasil disimpan.",
      review: toScreeningReviewView(saved, reviewer.name),
      screeningReviewStatus: updatedScreening.reviewStatus,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menyimpan review akademik.",
    );
  }
}

export async function startAIConversationAction(input: {
  screeningId: string;
}): Promise<StartAIConversationResult> {
  const actor = await requireUserRole(["mahasiswa"]);
  const services = createServices();

  try {
    const screening = await services.screenings.getById(
      actor.id,
      input.screeningId,
    );
    const conversation = await services.ai.startConversation(
      actor.id,
      screening.id,
      { title: "Percakapan baru" },
    );

    revalidateScreeningPaths(screening.id);

    return {
      ok: true,
      session: toAIConversationSessionView(conversation, screening.childId, []),
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat membuat percakapan baru.",
    );
  }
}

export async function sendAIMessageAction(input: {
  conversationId: string;
  content: string;
}): Promise<SendAIMessageResult> {
  const actor = await requireUserRole(["mahasiswa"]);
  const services = createServices();

  try {
    if (!input.content.trim()) {
      throw new ValidationError("Pesan tidak boleh kosong.");
    }

    const exchange = await services.ai.sendSimulatedMessage(
      actor.id,
      input.conversationId,
      input.content,
    );

    revalidateScreeningPaths(exchange.conversation.screeningId);

    return {
      ok: true,
      conversationTitle: exchange.conversation.title,
      updatedAt: exchange.conversation.updatedAt.toISOString(),
      contextSummary: exchange.conversation.contextSummary,
      userMessage: toAIMessageView(exchange.userMessage),
      assistantMessage: toAIMessageView(exchange.assistantMessage),
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memproses pesan percakapan AI.",
    );
  }
}
