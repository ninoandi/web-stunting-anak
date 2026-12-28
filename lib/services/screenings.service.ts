import "server-only";

import type {
  LecturerStudentAssignmentRepository,
  PageRequest,
  ScreeningListFilters,
  ScreeningRepository,
  UserRepository,
} from "@/lib/repositories/contracts";
import type { DatabaseChild, DatabaseScreeningRecord } from "@/types/database";
import type { DatabaseUuid } from "@/types/identity";
import { resolveLegacyScreeningId } from "@/lib/migrations/identity-mapping";
import { AccessControl } from "./access-control";
import {
  ConflictError,
  mapDatabaseConflict,
  NotFoundError,
  ValidationError,
  ForbiddenError,
} from "./errors";
import {
  getCurrentDateString,
  normalizePage,
  requireDate,
  requirePositiveNumber,
  requireText,
  requireUuid,
} from "./validation";

type ReviewStatus = DatabaseScreeningRecord["reviewStatus"];
type MeasurementMethod = DatabaseScreeningRecord["measurementMethod"];

type ScreeningQuery = {
  childId?: string;
  studentId?: string;
  reviewStatus?: ReviewStatus;
  fromDate?: string;
  toDate?: string;
};

type ScreeningCreateInput = Omit<
  DatabaseScreeningRecord,
  "id" | "createdAt" | "updatedAt" | "reviewStatus"
>;

type ScreeningUpdateInput = Partial<
  Pick<
    DatabaseScreeningRecord,
    | "examinationDate"
    | "weight"
    | "height"
    | "measurementMethod"
    | "breastfeedingHistory"
    | "dietaryPattern"
    | "diseaseHistory"
    | "sanitationCondition"
    | "socioeconomicCondition"
    | "observationNotes"
  >
>;

export class ScreeningsService {
  private readonly access: AccessControl;

  constructor(
    private readonly screenings: ScreeningRepository,
    private readonly children: {
      findById(id: DatabaseUuid): Promise<DatabaseChild | undefined>;
    },
    users: UserRepository,
    private readonly assignments: LecturerStudentAssignmentRepository,
  ) {
    this.access = new AccessControl(users, assignments, screenings);
  }

  async getById(actorId: string, screeningId: string) {
    const actor = await this.access.requireActor(actorId);
    const { screening } = await this.access.requireScreeningAccess(
      actor,
      screeningId,
    );
    return screening;
  }

  async getByLegacyId(actorId: string, legacyId: string) {
    const resolution = resolveLegacyScreeningId(legacyId);
    if (resolution.status !== "mapped") {
      throw new ValidationError(resolution.reason);
    }

    return this.getById(actorId, resolution.databaseId);
  }

  async list(
    actorId: string,
    query: ScreeningQuery = {},
    page?: Partial<PageRequest>,
  ) {
    const actor = await this.access.requireActor(actorId);
    const filters = normalizeScreeningQuery(query);
    const scopedFilters: ScreeningListFilters = { ...filters };

    if (actor.role === "mahasiswa") {
      if (filters.studentId && filters.studentId !== actor.id) {
        throw new ForbiddenError();
      }
      scopedFilters.studentId = actor.id;
    } else if (actor.role === "dosen") {
      const studentIds =
        await this.assignments.findStudentIdsByLecturer(actor.id);
      if (
        filters.studentId &&
        !studentIds.includes(filters.studentId)
      ) {
        throw new ForbiddenError();
      }
      scopedFilters.studentIds = studentIds;
    }

    return this.screenings.list(scopedFilters, normalizePage(page));
  }

  async create(
    actorId: string,
    input: Omit<ScreeningCreateInput, "studentId"> & { studentId?: string },
  ) {
    const actor = await this.access.requireRole(
      actorId,
      "admin",
      "mahasiswa",
    );
    const childId = requireUuid(input.childId, "childId");
    const child = await this.children.findById(childId);
    if (!child) {
      throw new NotFoundError("Anak tidak ditemukan.");
    }

    let studentId: DatabaseUuid;
    if (actor.role === "mahasiswa") {
      if (input.studentId !== undefined && input.studentId !== actor.id) {
        throw new ForbiddenError();
      }
      if (child.ownerStudentId !== actor.id) {
        throw new ForbiddenError(
          "Anda hanya dapat menambahkan pemeriksaan pada profil anak milik Anda.",
        );
      }
      studentId = actor.id;
    } else {
      studentId = requireUuid(input.studentId, "studentId");
      const student = await this.access.requireActor(studentId);
      if (student.role !== "mahasiswa") {
        throw new ValidationError("studentId harus merujuk ke akun mahasiswa.");
      }
    }

    const normalized = normalizeScreeningInput(
      { ...input, studentId },
      child,
    );

    try {
      return await this.screenings.create({
        ...normalized,
        childId,
        studentId,
        reviewStatus: "pending",
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async update(
    actorId: string,
    screeningId: string,
    input: ScreeningUpdateInput,
  ) {
    const actor = await this.access.requireActor(actorId);
    if (actor.role !== "admin" && actor.role !== "mahasiswa") {
      throw new ForbiddenError();
    }
    const id = requireUuid(screeningId, "screeningId");
    const { screening } = await this.access.requireScreeningAccess(actor, id);
    const child = await this.children.findById(screening.childId);
    if (!child) {
      throw new NotFoundError("Anak pada skrining tidak ditemukan.");
    }

    const updates: ScreeningUpdateInput = {};
    if (input.examinationDate !== undefined) {
      updates.examinationDate = requireDate(
        input.examinationDate,
        "examinationDate",
      );
    }
    if (input.weight !== undefined) {
      updates.weight = requirePositiveNumber(input.weight, "weight", 999.99);
    }
    if (input.height !== undefined) {
      updates.height = requirePositiveNumber(input.height, "height", 999.99);
    }
    if (input.measurementMethod !== undefined) {
      updates.measurementMethod = requireMeasurementMethod(
        input.measurementMethod,
      );
    }
    for (const field of narrativeFields) {
      const value = input[field];
      if (value !== undefined) {
        updates[field] = requireText(value, field, 10000, { allowEmpty: true });
      }
    }
    if (Object.keys(updates).length === 0) {
      throw new ValidationError("Setidaknya satu properti skrining harus diperbarui.");
    }

    validateExaminationDate(
      updates.examinationDate ?? screening.examinationDate,
      child.birthDate,
    );

    try {
      const updated = await this.screenings.update(id, updates);
      if (!updated) {
        throw new NotFoundError("Skrining tidak ditemukan.");
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async delete(
    actorId: string,
    screeningId: string,
    options: { confirmRelatedDataDeletion: boolean },
  ) {
    const actor = await this.access.requireRole(
      actorId,
      "admin",
      "mahasiswa",
    );
    const { screeningId: id } = await this.access.requireScreeningAccess(
      actor,
      screeningId,
    );
    if (options.confirmRelatedDataDeletion !== true) {
      throw new ConflictError(
        "Penghapusan skrining juga menghapus percakapan AI dan review terkait; konfirmasi eksplisit diperlukan.",
      );
    }

    try {
      if (!(await this.screenings.delete(id))) {
        throw new NotFoundError("Skrining tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }
}

const narrativeFields = [
  "breastfeedingHistory",
  "dietaryPattern",
  "diseaseHistory",
  "sanitationCondition",
  "socioeconomicCondition",
  "observationNotes",
] as const;

function normalizeScreeningQuery(
  query: ScreeningQuery,
): ScreeningListFilters {
  const filters: ScreeningListFilters = {};
  if (query.childId !== undefined) {
    filters.childId = requireUuid(query.childId, "childId");
  }
  if (query.studentId !== undefined) {
    filters.studentId = requireUuid(query.studentId, "studentId");
  }
  if (query.reviewStatus !== undefined) {
    filters.reviewStatus = requireReviewStatus(query.reviewStatus);
  }
  if (query.fromDate !== undefined) {
    filters.fromDate = requireDate(query.fromDate, "fromDate");
  }
  if (query.toDate !== undefined) {
    filters.toDate = requireDate(query.toDate, "toDate");
  }
  if (
    filters.fromDate &&
    filters.toDate &&
    filters.fromDate > filters.toDate
  ) {
    throw new ValidationError("fromDate tidak boleh melewati toDate.");
  }

  return filters;
}

function normalizeScreeningInput(
  input: ScreeningCreateInput,
  child: DatabaseChild,
): Omit<ScreeningCreateInput, "childId" | "studentId"> {
  const examinationDate = requireDate(
    input.examinationDate,
    "examinationDate",
  );
  validateExaminationDate(examinationDate, child.birthDate);

  return {
    examinationDate,
    weight: requirePositiveNumber(input.weight, "weight", 999.99),
    height: requirePositiveNumber(input.height, "height", 999.99),
    measurementMethod: requireMeasurementMethod(input.measurementMethod),
    breastfeedingHistory: requireText(
      input.breastfeedingHistory,
      "breastfeedingHistory",
      10000,
      { allowEmpty: true },
    ),
    dietaryPattern: requireText(input.dietaryPattern, "dietaryPattern", 10000, {
      allowEmpty: true,
    }),
    diseaseHistory: requireText(input.diseaseHistory, "diseaseHistory", 10000, {
      allowEmpty: true,
    }),
    sanitationCondition: requireText(
      input.sanitationCondition,
      "sanitationCondition",
      10000,
      { allowEmpty: true },
    ),
    socioeconomicCondition: requireText(
      input.socioeconomicCondition,
      "socioeconomicCondition",
      10000,
      { allowEmpty: true },
    ),
    observationNotes: requireText(
      input.observationNotes,
      "observationNotes",
      10000,
      { allowEmpty: true },
    ),
  };
}

function validateExaminationDate(examinationDate: string, birthDate: string) {
  const today = getCurrentDateString();
  if (examinationDate < birthDate) {
    throw new ValidationError(
      "examinationDate tidak boleh sebelum tanggal lahir anak.",
    );
  }
  if (examinationDate > today) {
    throw new ValidationError("examinationDate tidak boleh berada di masa depan.");
  }
}

function requireMeasurementMethod(value: unknown): MeasurementMethod {
  if (value !== "lying" && value !== "standing") {
    throw new ValidationError("measurementMethod harus lying atau standing.");
  }

  return value;
}

function requireReviewStatus(value: unknown): ReviewStatus {
  if (
    value !== "pending" &&
    value !== "reviewed" &&
    value !== "revision_requested"
  ) {
    throw new ValidationError("reviewStatus tidak valid.");
  }

  return value;
}
