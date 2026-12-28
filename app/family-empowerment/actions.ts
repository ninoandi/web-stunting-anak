"use server";

import { revalidatePath } from "next/cache";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { ServiceError } from "@/lib/services/errors";
import type {
  EmpowermentPlanStatus,
  FamilyEmpowermentPlanView,
  FamilyGuideCategory,
  FamilyGuideView,
} from "@/types/family-empowerment";

type ActionFailure = {
  ok: false;
  message: string;
};

export type FamilyGuideMutationResult =
  | {
      ok: true;
      message: string;
      guide: FamilyGuideView;
    }
  | ActionFailure;

export type DeleteFamilyGuideResult =
  | {
      ok: true;
      message: string;
      deletedGuideId: string;
    }
  | ActionFailure;

export type EmpowermentPlanMutationResult =
  | {
      ok: true;
      message: string;
      plan: FamilyEmpowermentPlanView;
    }
  | ActionFailure;

export type DeleteEmpowermentPlanResult =
  | {
      ok: true;
      message: string;
      deletedPlanId: string;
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

function revalidateFamilyEmpowermentRoute() {
  revalidatePath("/family-empowerment");
}

export async function createFamilyGuideAction(input: {
  title: string;
  category: FamilyGuideCategory;
  targetAudience: string;
  summary: string;
  actionSteps: string;
}): Promise<FamilyGuideMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    const created = await services.familyEmpowerment.createGuide(actor.id, {
      title: input.title,
      category: input.category,
      targetAudience: input.targetAudience,
      summary: input.summary,
      actionSteps: input.actionSteps,
    });
    const guide = await services.familyEmpowerment.getEnrichedGuideById(
      actor.id,
      created.id,
    );

    revalidateFamilyEmpowermentRoute();

    return {
      ok: true,
      message: `Panduan keluarga "${guide.title}" berhasil ditambahkan.`,
      guide,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menyimpan panduan keluarga baru.",
    );
  }
}

export async function updateFamilyGuideAction(input: {
  guideId: string;
  title: string;
  category: FamilyGuideCategory;
  targetAudience: string;
  summary: string;
  actionSteps: string;
}): Promise<FamilyGuideMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    await services.familyEmpowerment.updateGuide(actor.id, input.guideId, {
      title: input.title,
      category: input.category,
      targetAudience: input.targetAudience,
      summary: input.summary,
      actionSteps: input.actionSteps,
    });
    const guide = await services.familyEmpowerment.getEnrichedGuideById(
      actor.id,
      input.guideId,
    );

    revalidateFamilyEmpowermentRoute();

    return {
      ok: true,
      message: `Panduan keluarga "${guide.title}" berhasil diperbarui.`,
      guide,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui panduan keluarga.",
    );
  }
}

export async function deleteFamilyGuideAction(input: {
  guideId: string;
}): Promise<DeleteFamilyGuideResult> {
  const actor = await requireUserRole(["admin", "dosen"]);

  try {
    await createServices().familyEmpowerment.deleteGuide(
      actor.id,
      input.guideId,
    );

    revalidateFamilyEmpowermentRoute();

    return {
      ok: true,
      message: "Panduan keluarga berhasil dihapus.",
      deletedGuideId: input.guideId,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus panduan keluarga.",
    );
  }
}

export async function createEmpowermentPlanAction(input: {
  childId: string;
  guardianName: string;
  checklistAsiMpasi: boolean;
  checklistImunisasi: boolean;
  checklistSanitasiAir: boolean;
  checklistPhbs: boolean;
  checklistPosyandu: boolean;
  actionPlan: string;
  familyCommitment: string;
  followUpDate: string | null;
  status: EmpowermentPlanStatus;
}): Promise<EmpowermentPlanMutationResult> {
  const actor = await requireUserRole(["admin", "mahasiswa"]);
  const services = createServices();

  try {
    const created = await services.familyEmpowerment.createPlan(actor.id, {
      childId: input.childId,
      guardianName: input.guardianName,
      checklistAsiMpasi: input.checklistAsiMpasi,
      checklistImunisasi: input.checklistImunisasi,
      checklistSanitasiAir: input.checklistSanitasiAir,
      checklistPhbs: input.checklistPhbs,
      checklistPosyandu: input.checklistPosyandu,
      actionPlan: input.actionPlan,
      familyCommitment: input.familyCommitment,
      followUpDate: input.followUpDate,
      status: input.status,
    });
    const plan = await services.familyEmpowerment.getEnrichedPlanById(
      actor.id,
      created.id,
    );

    revalidateFamilyEmpowermentRoute();

    return {
      ok: true,
      message: `Rencana pendampingan keluarga untuk ${plan.childCode} berhasil disimpan.`,
      plan,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menyimpan rencana pendampingan keluarga.",
    );
  }
}

export async function updateEmpowermentPlanAction(input: {
  planId: string;
  childId: string;
  guardianName: string;
  checklistAsiMpasi: boolean;
  checklistImunisasi: boolean;
  checklistSanitasiAir: boolean;
  checklistPhbs: boolean;
  checklistPosyandu: boolean;
  actionPlan: string;
  familyCommitment: string;
  followUpDate: string | null;
  status: EmpowermentPlanStatus;
}): Promise<EmpowermentPlanMutationResult> {
  const actor = await requireUserRole(["admin", "mahasiswa"]);
  const services = createServices();

  try {
    await services.familyEmpowerment.updatePlan(actor.id, input.planId, {
      childId: input.childId,
      guardianName: input.guardianName,
      checklistAsiMpasi: input.checklistAsiMpasi,
      checklistImunisasi: input.checklistImunisasi,
      checklistSanitasiAir: input.checklistSanitasiAir,
      checklistPhbs: input.checklistPhbs,
      checklistPosyandu: input.checklistPosyandu,
      actionPlan: input.actionPlan,
      familyCommitment: input.familyCommitment,
      followUpDate: input.followUpDate,
      status: input.status,
    });
    const plan = await services.familyEmpowerment.getEnrichedPlanById(
      actor.id,
      input.planId,
    );

    revalidateFamilyEmpowermentRoute();

    return {
      ok: true,
      message: `Rencana pendampingan keluarga ${plan.childCode} berhasil diperbarui.`,
      plan,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui rencana pendampingan keluarga.",
    );
  }
}

export async function deleteEmpowermentPlanAction(input: {
  planId: string;
}): Promise<DeleteEmpowermentPlanResult> {
  const actor = await requireUserRole(["admin", "mahasiswa"]);

  try {
    await createServices().familyEmpowerment.deletePlan(actor.id, input.planId);

    revalidateFamilyEmpowermentRoute();

    return {
      ok: true,
      message: "Rencana pendampingan keluarga berhasil dihapus.",
      deletedPlanId: input.planId,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus rencana pendampingan keluarga.",
    );
  }
}
