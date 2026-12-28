import "server-only";

import type {
  ChildRepository,
  FamilyEmpowermentPlanFilters,
  FamilyEmpowermentPlanUpdate,
  FamilyEmpowermentRepository,
  FamilyGuideFilters,
  FamilyGuideUpdate,
  LecturerStudentAssignmentRepository,
  PageRequest,
  PageResult,
  UserRecord,
  UserRepository,
} from "@/lib/repositories/contracts";
import type {
  DatabaseChild,
  DatabaseFamilyEmpowermentPlan,
  DatabaseFamilyGuide,
} from "@/types/database";
import {
  calculateFamilyPillarCompliance,
  computeFamilyEmpowermentSummaryStats,
  empowermentPlanStatusLabels,
  familyGuideCategoryLabels,
  isEmpowermentPlanStatus,
  isFamilyGuideCategory,
  splitActionSteps,
  type EmpowermentPlanStatus,
  type FamilyEmpowermentPlanView,
  type FamilyEmpowermentSummaryStats,
  type FamilyGuideCategory,
  type FamilyGuideView,
  type SelectableChildOption,
} from "@/types/family-empowerment";
import type { DatabaseUuid } from "@/types/identity";
import { ActorAccess } from "./access-control";
import {
  ForbiddenError,
  mapDatabaseConflict,
  NotFoundError,
  ValidationError,
} from "./errors";
import { normalizePage, requireDate, requireUuid } from "./validation";

const MIN_GUIDE_TITLE_LENGTH = 3;
const MAX_GUIDE_TITLE_LENGTH = 191;
const MIN_TARGET_AUDIENCE_LENGTH = 3;
const MAX_TARGET_AUDIENCE_LENGTH = 120;
const MIN_GUIDE_SUMMARY_LENGTH = 10;
const MAX_GUIDE_SUMMARY_LENGTH = 1500;
const MIN_ACTION_STEPS_LENGTH = 10;
const MAX_ACTION_STEPS_LENGTH = 4000;

const MIN_GUARDIAN_NAME_LENGTH = 2;
const MAX_GUARDIAN_NAME_LENGTH = 191;
const MIN_ACTION_PLAN_LENGTH = 10;
const MAX_ACTION_PLAN_LENGTH = 4000;
const MIN_FAMILY_COMMITMENT_LENGTH = 5;
const MAX_FAMILY_COMMITMENT_LENGTH = 2500;
const MAX_SEARCH_LENGTH = 120;

export type CreateFamilyGuideInput = {
  title: string;
  category: FamilyGuideCategory;
  targetAudience: string;
  summary: string;
  actionSteps: string;
};

export type UpdateFamilyGuideInput = {
  title?: string;
  category?: FamilyGuideCategory;
  targetAudience?: string;
  summary?: string;
  actionSteps?: string;
};

export type CreateEmpowermentPlanInput = {
  childId: string;
  studentId?: string;
  guardianName: string;
  checklistAsiMpasi?: boolean;
  checklistImunisasi?: boolean;
  checklistSanitasiAir?: boolean;
  checklistPhbs?: boolean;
  checklistPosyandu?: boolean;
  actionPlan: string;
  familyCommitment: string;
  followUpDate?: string | null;
  status?: EmpowermentPlanStatus;
};

export type UpdateEmpowermentPlanInput = {
  childId?: string;
  guardianName?: string;
  checklistAsiMpasi?: boolean;
  checklistImunisasi?: boolean;
  checklistSanitasiAir?: boolean;
  checklistPhbs?: boolean;
  checklistPosyandu?: boolean;
  actionPlan?: string;
  familyCommitment?: string;
  followUpDate?: string | null;
  status?: EmpowermentPlanStatus;
};

export class FamilyEmpowermentService {
  private readonly access: ActorAccess;

  constructor(
    private readonly repository: FamilyEmpowermentRepository,
    private readonly children: ChildRepository,
    private readonly users: UserRepository,
    private readonly assignments: LecturerStudentAssignmentRepository,
  ) {
    this.access = new ActorAccess(users);
  }

  async listGuides(
    actorId: string,
    query: { search?: string; category?: string } = {},
    page?: Partial<PageRequest>,
  ) {
    await this.access.requireActor(actorId);
    const filters = normalizeGuideFilters(query);
    return this.repository.listGuides(filters, normalizePage(page));
  }

  async listEnrichedGuides(
    actorId: string,
    query: { search?: string; category?: string } = {},
    page?: Partial<PageRequest>,
  ): Promise<PageResult<FamilyGuideView>> {
    const actor = await this.access.requireActor(actorId);
    const filters = normalizeGuideFilters(query);
    const guidePage = await this.repository.listGuides(
      filters,
      normalizePage(page),
    );
    if (guidePage.items.length === 0) {
      return {
        ...guidePage,
        items: [],
      };
    }

    const creatorIds = [
      ...new Set(guidePage.items.map((item) => item.createdBy)),
    ];
    const creators = await this.users.findByIds(creatorIds);
    const creatorById = new Map(creators.map((user) => [user.id, user]));

    return {
      ...guidePage,
      items: guidePage.items.map((guide) =>
        toFamilyGuideView(guide, creatorById.get(guide.createdBy), actor),
      ),
    };
  }

  async getGuideById(actorId: string, guideId: string) {
    await this.access.requireActor(actorId);
    const id = requireUuid(guideId, "guideId");
    const guide = await this.repository.findGuideById(id);
    if (!guide) {
      throw new NotFoundError("Panduan keluarga tidak ditemukan.");
    }

    return guide;
  }

  async getEnrichedGuideById(
    actorId: string,
    guideId: string,
  ): Promise<FamilyGuideView> {
    const actor = await this.access.requireActor(actorId);
    const id = requireUuid(guideId, "guideId");
    const guide = await this.repository.findGuideById(id);
    if (!guide) {
      throw new NotFoundError("Panduan keluarga tidak ditemukan.");
    }

    const creators = await this.users.findByIds([guide.createdBy]);
    return toFamilyGuideView(guide, creators[0], actor);
  }

  async createGuide(actorId: string, input: CreateFamilyGuideInput) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const title = sanitizeBoundedText(input.title, {
      fieldLabel: "Judul panduan",
      minLength: MIN_GUIDE_TITLE_LENGTH,
      maxLength: MAX_GUIDE_TITLE_LENGTH,
      multiline: false,
    });
    const category = requireGuideCategory(input.category);
    const targetAudience = sanitizeBoundedText(input.targetAudience, {
      fieldLabel: "Sasaran keluarga",
      minLength: MIN_TARGET_AUDIENCE_LENGTH,
      maxLength: MAX_TARGET_AUDIENCE_LENGTH,
      multiline: false,
    });
    const summary = sanitizeBoundedText(input.summary, {
      fieldLabel: "Ringkasan panduan",
      minLength: MIN_GUIDE_SUMMARY_LENGTH,
      maxLength: MAX_GUIDE_SUMMARY_LENGTH,
      multiline: true,
    });
    const actionSteps = sanitizeBoundedText(input.actionSteps, {
      fieldLabel: "Langkah praktis keluarga",
      minLength: MIN_ACTION_STEPS_LENGTH,
      maxLength: MAX_ACTION_STEPS_LENGTH,
      multiline: true,
    });

    try {
      return await this.repository.createGuide({
        title,
        category,
        targetAudience,
        summary,
        actionSteps,
        createdBy: actor.id,
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async updateGuide(
    actorId: string,
    guideId: string,
    input: UpdateFamilyGuideInput,
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(guideId, "guideId");
    const existing = await this.repository.findGuideById(id);
    if (!existing) {
      throw new NotFoundError("Panduan keluarga tidak ditemukan.");
    }

    if (actor.role === "dosen" && existing.createdBy !== actor.id) {
      throw new ForbiddenError(
        "Dosen hanya dapat mengubah panduan keluarga yang dibuat sendiri.",
      );
    }

    const updates: FamilyGuideUpdate = {};
    if (input.title !== undefined) {
      updates.title = sanitizeBoundedText(input.title, {
        fieldLabel: "Judul panduan",
        minLength: MIN_GUIDE_TITLE_LENGTH,
        maxLength: MAX_GUIDE_TITLE_LENGTH,
        multiline: false,
      });
    }
    if (input.category !== undefined) {
      updates.category = requireGuideCategory(input.category);
    }
    if (input.targetAudience !== undefined) {
      updates.targetAudience = sanitizeBoundedText(input.targetAudience, {
        fieldLabel: "Sasaran keluarga",
        minLength: MIN_TARGET_AUDIENCE_LENGTH,
        maxLength: MAX_TARGET_AUDIENCE_LENGTH,
        multiline: false,
      });
    }
    if (input.summary !== undefined) {
      updates.summary = sanitizeBoundedText(input.summary, {
        fieldLabel: "Ringkasan panduan",
        minLength: MIN_GUIDE_SUMMARY_LENGTH,
        maxLength: MAX_GUIDE_SUMMARY_LENGTH,
        multiline: true,
      });
    }
    if (input.actionSteps !== undefined) {
      updates.actionSteps = sanitizeBoundedText(input.actionSteps, {
        fieldLabel: "Langkah praktis keluarga",
        minLength: MIN_ACTION_STEPS_LENGTH,
        maxLength: MAX_ACTION_STEPS_LENGTH,
        multiline: true,
      });
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError(
        "Setidaknya satu properti panduan keluarga harus diperbarui.",
      );
    }

    try {
      const updated = await this.repository.updateGuide(id, updates);
      if (!updated) {
        throw new NotFoundError("Panduan keluarga tidak ditemukan.");
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async deleteGuide(actorId: string, guideId: string) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(guideId, "guideId");
    const existing = await this.repository.findGuideById(id);
    if (!existing) {
      throw new NotFoundError("Panduan keluarga tidak ditemukan.");
    }

    if (actor.role === "dosen" && existing.createdBy !== actor.id) {
      throw new ForbiddenError(
        "Dosen hanya dapat menghapus panduan keluarga yang dibuat sendiri.",
      );
    }

    try {
      if (!(await this.repository.deleteGuide(id))) {
        throw new NotFoundError("Panduan keluarga tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async listSelectableChildren(
    actorId: string,
  ): Promise<SelectableChildOption[]> {
    const actor = await this.access.requireActor(actorId);
    if (actor.role === "dosen") {
      return [];
    }

    const childPage =
      actor.role === "mahasiswa"
        ? await this.children.list({ limit: 100, offset: 0 }, undefined, {
            ownerStudentId: actor.id,
          })
        : await this.children.list({ limit: 100, offset: 0 });

    return childPage.items.map((child) => ({
      id: child.id,
      childCode: child.childCode,
      name: child.name ?? child.childCode,
      birthDate: child.birthDate,
      gender: child.gender,
      ownerStudentId: child.ownerStudentId,
    }));
  }

  async listPlans(
    actorId: string,
    query: {
      search?: string;
      status?: string;
      childId?: string;
    } = {},
    page?: Partial<PageRequest>,
  ) {
    const actor = await this.access.requireActor(actorId);
    const filters = await this.buildScopedPlanFilters(actor, query);
    return this.repository.listPlans(filters, normalizePage(page));
  }

  async listEnrichedPlans(
    actorId: string,
    query: {
      search?: string;
      status?: string;
      childId?: string;
    } = {},
    page?: Partial<PageRequest>,
  ): Promise<PageResult<FamilyEmpowermentPlanView>> {
    const actor = await this.access.requireActor(actorId);
    const filters = await this.buildScopedPlanFilters(actor, query);
    const planPage = await this.repository.listPlans(
      filters,
      normalizePage(page),
    );
    if (planPage.items.length === 0) {
      return {
        ...planPage,
        items: [],
      };
    }

    const items = await this.enrichPlans(planPage.items, actor);
    return {
      ...planPage,
      items,
    };
  }

  async getPlanById(actorId: string, planId: string) {
    const actor = await this.access.requireActor(actorId);
    const id = requireUuid(planId, "planId");
    const plan = await this.repository.findPlanById(id);
    if (!plan) {
      throw new NotFoundError(
        "Rencana pendampingan keluarga tidak ditemukan.",
      );
    }

    await this.assertPlanReadAccess(actor, plan);
    return plan;
  }

  async getEnrichedPlanById(
    actorId: string,
    planId: string,
  ): Promise<FamilyEmpowermentPlanView> {
    const actor = await this.access.requireActor(actorId);
    const id = requireUuid(planId, "planId");
    const plan = await this.repository.findPlanById(id);
    if (!plan) {
      throw new NotFoundError(
        "Rencana pendampingan keluarga tidak ditemukan.",
      );
    }

    await this.assertPlanReadAccess(actor, plan);
    const [enriched] = await this.enrichPlans([plan], actor);
    return enriched!;
  }

  async createPlan(actorId: string, input: CreateEmpowermentPlanInput) {
    const actor = await this.access.requireRole(actorId, "admin", "mahasiswa");
    const childId = requireUuid(input.childId, "childId");
    const child = await this.children.findById(childId);
    if (!child) {
      throw new NotFoundError("Profil anak tidak ditemukan.");
    }

    let studentId: DatabaseUuid;
    if (actor.role === "mahasiswa") {
      if (child.ownerStudentId !== actor.id) {
        throw new ForbiddenError(
          "Anda hanya dapat membuat rencana pendampingan untuk profil anak hasil survei Anda sendiri.",
        );
      }
      studentId = actor.id;
    } else if (input.studentId !== undefined) {
      const targetStudentId = requireUuid(input.studentId, "studentId");
      await this.access.requireActor(targetStudentId);
      studentId = targetStudentId;
    } else {
      studentId = child.ownerStudentId ?? actor.id;
    }

    const guardianName = sanitizeBoundedText(input.guardianName, {
      fieldLabel: "Nama orang tua atau wali",
      minLength: MIN_GUARDIAN_NAME_LENGTH,
      maxLength: MAX_GUARDIAN_NAME_LENGTH,
      multiline: false,
    });
    const checklistAsiMpasi = normalizeBoolean(
      input.checklistAsiMpasi,
      "checklistAsiMpasi",
      false,
    );
    const checklistImunisasi = normalizeBoolean(
      input.checklistImunisasi,
      "checklistImunisasi",
      false,
    );
    const checklistSanitasiAir = normalizeBoolean(
      input.checklistSanitasiAir,
      "checklistSanitasiAir",
      false,
    );
    const checklistPhbs = normalizeBoolean(
      input.checklistPhbs,
      "checklistPhbs",
      false,
    );
    const checklistPosyandu = normalizeBoolean(
      input.checklistPosyandu,
      "checklistPosyandu",
      false,
    );
    const actionPlan = sanitizeBoundedText(input.actionPlan, {
      fieldLabel: "Rencana tindak lanjut keluarga",
      minLength: MIN_ACTION_PLAN_LENGTH,
      maxLength: MAX_ACTION_PLAN_LENGTH,
      multiline: true,
    });
    const familyCommitment = sanitizeBoundedText(input.familyCommitment, {
      fieldLabel: "Kesepakatan atau komitmen keluarga",
      minLength: MIN_FAMILY_COMMITMENT_LENGTH,
      maxLength: MAX_FAMILY_COMMITMENT_LENGTH,
      multiline: true,
    });
    const followUpDate = normalizeFollowUpDate(input.followUpDate);
    const status =
      input.status === undefined
        ? "direncanakan"
        : requirePlanStatus(input.status);

    try {
      return await this.repository.createPlan({
        childId: child.id,
        studentId,
        guardianName,
        checklistAsiMpasi,
        checklistImunisasi,
        checklistSanitasiAir,
        checklistPhbs,
        checklistPosyandu,
        actionPlan,
        familyCommitment,
        followUpDate,
        status,
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async updatePlan(
    actorId: string,
    planId: string,
    input: UpdateEmpowermentPlanInput,
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "mahasiswa");
    const id = requireUuid(planId, "planId");
    const existing = await this.repository.findPlanById(id);
    if (!existing) {
      throw new NotFoundError(
        "Rencana pendampingan keluarga tidak ditemukan.",
      );
    }

    if (actor.role === "mahasiswa" && existing.studentId !== actor.id) {
      throw new ForbiddenError(
        "Anda hanya dapat mengubah rencana pendampingan keluarga milik sendiri.",
      );
    }

    const updates: FamilyEmpowermentPlanUpdate = {};

    if (input.childId !== undefined) {
      const targetChildId = requireUuid(input.childId, "childId");
      const targetChild = await this.children.findById(targetChildId);
      if (!targetChild) {
        throw new NotFoundError("Profil anak tidak ditemukan.");
      }
      if (
        actor.role === "mahasiswa" &&
        targetChild.ownerStudentId !== actor.id
      ) {
        throw new ForbiddenError(
          "Anda hanya dapat memilih profil anak hasil survei Anda sendiri.",
        );
      }
      updates.childId = targetChild.id;
    }

    if (input.guardianName !== undefined) {
      updates.guardianName = sanitizeBoundedText(input.guardianName, {
        fieldLabel: "Nama orang tua atau wali",
        minLength: MIN_GUARDIAN_NAME_LENGTH,
        maxLength: MAX_GUARDIAN_NAME_LENGTH,
        multiline: false,
      });
    }
    if (input.checklistAsiMpasi !== undefined) {
      updates.checklistAsiMpasi = requireBooleanValue(
        input.checklistAsiMpasi,
        "checklistAsiMpasi",
      );
    }
    if (input.checklistImunisasi !== undefined) {
      updates.checklistImunisasi = requireBooleanValue(
        input.checklistImunisasi,
        "checklistImunisasi",
      );
    }
    if (input.checklistSanitasiAir !== undefined) {
      updates.checklistSanitasiAir = requireBooleanValue(
        input.checklistSanitasiAir,
        "checklistSanitasiAir",
      );
    }
    if (input.checklistPhbs !== undefined) {
      updates.checklistPhbs = requireBooleanValue(
        input.checklistPhbs,
        "checklistPhbs",
      );
    }
    if (input.checklistPosyandu !== undefined) {
      updates.checklistPosyandu = requireBooleanValue(
        input.checklistPosyandu,
        "checklistPosyandu",
      );
    }
    if (input.actionPlan !== undefined) {
      updates.actionPlan = sanitizeBoundedText(input.actionPlan, {
        fieldLabel: "Rencana tindak lanjut keluarga",
        minLength: MIN_ACTION_PLAN_LENGTH,
        maxLength: MAX_ACTION_PLAN_LENGTH,
        multiline: true,
      });
    }
    if (input.familyCommitment !== undefined) {
      updates.familyCommitment = sanitizeBoundedText(input.familyCommitment, {
        fieldLabel: "Kesepakatan atau komitmen keluarga",
        minLength: MIN_FAMILY_COMMITMENT_LENGTH,
        maxLength: MAX_FAMILY_COMMITMENT_LENGTH,
        multiline: true,
      });
    }
    if (input.followUpDate !== undefined) {
      updates.followUpDate = normalizeFollowUpDate(input.followUpDate);
    }
    if (input.status !== undefined) {
      updates.status = requirePlanStatus(input.status);
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError(
        "Setidaknya satu properti rencana pendampingan harus diperbarui.",
      );
    }

    try {
      const updated = await this.repository.updatePlan(id, updates);
      if (!updated) {
        throw new NotFoundError(
          "Rencana pendampingan keluarga tidak ditemukan.",
        );
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async deletePlan(actorId: string, planId: string) {
    const actor = await this.access.requireRole(actorId, "admin", "mahasiswa");
    const id = requireUuid(planId, "planId");
    const existing = await this.repository.findPlanById(id);
    if (!existing) {
      throw new NotFoundError(
        "Rencana pendampingan keluarga tidak ditemukan.",
      );
    }

    if (actor.role === "mahasiswa" && existing.studentId !== actor.id) {
      throw new ForbiddenError(
        "Anda hanya dapat menghapus rencana pendampingan keluarga milik sendiri.",
      );
    }

    try {
      if (!(await this.repository.deletePlan(id))) {
        throw new NotFoundError(
          "Rencana pendampingan keluarga tidak ditemukan.",
        );
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async loadWorkspace(actorId: string): Promise<{
    guides: FamilyGuideView[];
    plans: FamilyEmpowermentPlanView[];
    selectableChildren: SelectableChildOption[];
    stats: FamilyEmpowermentSummaryStats;
  }> {
    const [guidesPage, plansPage, selectableChildren] = await Promise.all([
      this.listEnrichedGuides(actorId, {}, { limit: 100, offset: 0 }),
      this.listEnrichedPlans(actorId, {}, { limit: 100, offset: 0 }),
      this.listSelectableChildren(actorId),
    ]);

    const stats = buildFamilyEmpowermentSummaryStats(
      guidesPage.total,
      plansPage.items,
    );

    return {
      guides: guidesPage.items,
      plans: plansPage.items,
      selectableChildren,
      stats,
    };
  }

  private async buildScopedPlanFilters(
    actor: UserRecord,
    query: {
      search?: string;
      status?: string;
      childId?: string;
    },
  ): Promise<FamilyEmpowermentPlanFilters> {
    const filters = normalizePlanQueryFilters(query);

    if (actor.role === "admin") {
      return filters;
    }

    if (actor.role === "mahasiswa") {
      return {
        ...filters,
        studentId: actor.id,
      };
    }

    const assignedStudentIds =
      await this.assignments.findStudentIdsByLecturer(actor.id);
    return {
      ...filters,
      studentIds: assignedStudentIds,
    };
  }

  private async assertPlanReadAccess(
    actor: UserRecord,
    plan: DatabaseFamilyEmpowermentPlan,
  ): Promise<void> {
    if (actor.role === "admin") {
      return;
    }
    if (actor.role === "mahasiswa" && plan.studentId === actor.id) {
      return;
    }
    if (
      actor.role === "dosen" &&
      (await this.assignments.exists(actor.id, plan.studentId))
    ) {
      return;
    }

    throw new ForbiddenError();
  }

  private async enrichPlans(
    plans: readonly DatabaseFamilyEmpowermentPlan[],
    actor: UserRecord,
  ): Promise<FamilyEmpowermentPlanView[]> {
    const uniqueChildIds = [...new Set(plans.map((plan) => plan.childId))];
    const uniqueStudentIds = [...new Set(plans.map((plan) => plan.studentId))];

    const [childRows, students] = await Promise.all([
      Promise.all(uniqueChildIds.map((id) => this.children.findById(id))),
      this.users.findByIds(uniqueStudentIds),
    ]);

    const childById = new Map<DatabaseUuid, DatabaseChild>();
    for (const row of childRows) {
      if (row) {
        childById.set(row.id, row);
      }
    }
    const studentById = new Map(students.map((user) => [user.id, user]));

    return plans.map((plan) =>
      toFamilyEmpowermentPlanView(
        plan,
        childById.get(plan.childId),
        studentById.get(plan.studentId),
        actor,
      ),
    );
  }
}

export function buildFamilyEmpowermentSummaryStats(
  totalGuides: number,
  plans: readonly FamilyEmpowermentPlanView[],
): FamilyEmpowermentSummaryStats {
  return computeFamilyEmpowermentSummaryStats(totalGuides, plans);
}

function sanitizeText(
  raw: unknown,
  fieldLabel: string,
  multiline: boolean,
): string {
  if (typeof raw !== "string") {
    throw new ValidationError(`${fieldLabel} harus berupa teks.`);
  }

  const withoutControls = raw.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
    "",
  );

  if (!multiline) {
    return withoutControls.replace(/\s+/g, " ").trim();
  }

  return withoutControls
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function sanitizeBoundedText(
  raw: unknown,
  options: {
    fieldLabel: string;
    minLength: number;
    maxLength: number;
    multiline: boolean;
  },
): string {
  const sanitized = sanitizeText(raw, options.fieldLabel, options.multiline);
  if (sanitized.length === 0) {
    throw new ValidationError(`${options.fieldLabel} wajib diisi.`);
  }
  if (sanitized.length < options.minLength) {
    throw new ValidationError(
      `${options.fieldLabel} minimal ${options.minLength} karakter.`,
    );
  }
  if (sanitized.length > options.maxLength) {
    throw new ValidationError(
      `${options.fieldLabel} maksimal ${options.maxLength} karakter.`,
    );
  }

  return sanitized;
}

function requireGuideCategory(value: unknown): FamilyGuideCategory {
  if (!isFamilyGuideCategory(value)) {
    throw new ValidationError("Kategori panduan keluarga tidak valid.");
  }

  return value;
}

function requirePlanStatus(value: unknown): EmpowermentPlanStatus {
  if (!isEmpowermentPlanStatus(value)) {
    throw new ValidationError("Status rencana pendampingan tidak valid.");
  }

  return value;
}

function requireBooleanValue(value: unknown, fieldLabel: string): boolean {
  if (typeof value !== "boolean") {
    throw new ValidationError(`${fieldLabel} harus bernilai boolean.`);
  }

  return value;
}

function normalizeBoolean(
  value: unknown,
  fieldLabel: string,
  fallback: boolean,
): boolean {
  if (value === undefined) {
    return fallback;
  }

  return requireBooleanValue(value, fieldLabel);
}

function normalizeFollowUpDate(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== "string") {
    throw new ValidationError(
      "Tanggal kunjungan berikutnya harus berupa teks tanggal YYYY-MM-DD.",
    );
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }

  return requireDate(trimmed, "Tanggal kunjungan berikutnya");
}

function normalizeGuideFilters(query: {
  search?: string;
  category?: string;
}): FamilyGuideFilters {
  const filters: FamilyGuideFilters = {};

  if (query.category !== undefined && query.category !== "") {
    filters.category = requireGuideCategory(query.category);
  }

  if (query.search !== undefined) {
    const search = sanitizeText(query.search, "Kata kunci pencarian", false);
    if (search.length > MAX_SEARCH_LENGTH) {
      throw new ValidationError(
        `Kata kunci pencarian maksimal ${MAX_SEARCH_LENGTH} karakter.`,
      );
    }
    if (search.length > 0) {
      filters.search = search;
    }
  }

  return filters;
}

function normalizePlanQueryFilters(query: {
  search?: string;
  status?: string;
  childId?: string;
}): FamilyEmpowermentPlanFilters {
  const filters: FamilyEmpowermentPlanFilters = {};

  if (query.status !== undefined && query.status !== "") {
    filters.status = requirePlanStatus(query.status);
  }
  if (query.childId !== undefined && query.childId !== "") {
    filters.childId = requireUuid(query.childId, "childId");
  }
  if (query.search !== undefined) {
    const search = sanitizeText(query.search, "Kata kunci pencarian", false);
    if (search.length > MAX_SEARCH_LENGTH) {
      throw new ValidationError(
        `Kata kunci pencarian maksimal ${MAX_SEARCH_LENGTH} karakter.`,
      );
    }
    if (search.length > 0) {
      filters.search = search;
    }
  }

  return filters;
}

export function toFamilyGuideView(
  guide: DatabaseFamilyGuide,
  creator: UserRecord | undefined,
  actor: UserRecord,
): FamilyGuideView {
  const canManage =
    actor.role === "admin" ||
    (actor.role === "dosen" && guide.createdBy === actor.id);

  return {
    id: guide.id,
    title: guide.title,
    category: guide.category,
    categoryLabel: familyGuideCategoryLabels[guide.category],
    targetAudience: guide.targetAudience,
    summary: guide.summary,
    actionSteps: guide.actionSteps,
    actionStepList: splitActionSteps(guide.actionSteps),
    createdBy: guide.createdBy,
    creatorName: creator?.name ?? "Pengajar StuntEdu",
    creatorRole: creator?.role ?? "dosen",
    canManage,
    createdAtIso: guide.createdAt.toISOString(),
    updatedAtIso: guide.updatedAt.toISOString(),
  };
}

export function toFamilyEmpowermentPlanView(
  plan: DatabaseFamilyEmpowermentPlan,
  child: DatabaseChild | undefined,
  student: UserRecord | undefined,
  actor: UserRecord,
): FamilyEmpowermentPlanView {
  const compliance = calculateFamilyPillarCompliance({
    checklistAsiMpasi: plan.checklistAsiMpasi,
    checklistImunisasi: plan.checklistImunisasi,
    checklistSanitasiAir: plan.checklistSanitasiAir,
    checklistPhbs: plan.checklistPhbs,
    checklistPosyandu: plan.checklistPosyandu,
  });

  const canManage =
    actor.role === "admin" ||
    (actor.role === "mahasiswa" && plan.studentId === actor.id);

  return {
    id: plan.id,
    childId: plan.childId,
    childCode: child?.childCode ?? "ANK-TIDAK-TERSEDIA",
    childName: child?.name ?? child?.childCode ?? "Anak",
    childBirthDate: child?.birthDate ?? "",
    childGender: child?.gender ?? "female",
    studentId: plan.studentId,
    studentName: student?.name ?? "Mahasiswa",
    studentEmail: student?.email ?? "",
    guardianName: plan.guardianName,
    checklistAsiMpasi: plan.checklistAsiMpasi,
    checklistImunisasi: plan.checklistImunisasi,
    checklistSanitasiAir: plan.checklistSanitasiAir,
    checklistPhbs: plan.checklistPhbs,
    checklistPosyandu: plan.checklistPosyandu,
    fulfilledPillars: compliance.fulfilledPillars,
    totalPillars: compliance.totalPillars,
    compliancePercent: compliance.compliancePercent,
    complianceLabel: compliance.complianceLabel,
    actionPlan: plan.actionPlan,
    familyCommitment: plan.familyCommitment,
    followUpDate: plan.followUpDate ?? null,
    status: plan.status,
    statusLabel: empowermentPlanStatusLabels[plan.status],
    canManage,
    createdAtIso: plan.createdAt.toISOString(),
    updatedAtIso: plan.updatedAt.toISOString(),
  };
}
