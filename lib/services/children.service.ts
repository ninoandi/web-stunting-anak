import "server-only";

import type {
  ChildRepository,
  LecturerStudentAssignmentRepository,
  PageRequest,
  ScreeningRepository,
  UserRecord,
  UserRepository,
} from "@/lib/repositories/contracts";
import type { DatabaseChild } from "@/types/database";
import type { DatabaseUuid } from "@/types/identity";
import { ActorAccess } from "./access-control";
import {
  ConflictError,
  DatabaseError,
  ForbiddenError,
  mapDatabaseConflict,
  NotFoundError,
  ValidationError,
} from "./errors";
import {
  getCurrentDateString,
  normalizePage,
  requireDate,
  requireText,
  requireUuid,
} from "./validation";

type ChildGender = DatabaseChild["gender"];

export class ChildrenService {
  private readonly access: ActorAccess;

  constructor(
    private readonly children: ChildRepository,
    private readonly screenings: ScreeningRepository,
    users: UserRepository,
    private readonly assignments: LecturerStudentAssignmentRepository,
  ) {
    this.access = new ActorAccess(users);
  }

  async list(
    actorId: string,
    page?: Partial<PageRequest>,
    search?: string,
  ) {
    const actor = await this.access.requireActor(actorId);
    const normalizedSearch =
      search === undefined
        ? undefined
        : requireText(search, "search", 191, { allowEmpty: true });
    const normalizedPage = normalizePage(page);

    if (actor.role === "admin") {
      return this.children.list(normalizedPage, normalizedSearch || undefined);
    }

    if (actor.role === "mahasiswa") {
      return this.children.list(
        normalizedPage,
        normalizedSearch || undefined,
        { ownerStudentId: actor.id },
      );
    }

    const assignedStudentIds =
      await this.assignments.findStudentIdsByLecturer(actor.id);
    return this.children.list(
      normalizedPage,
      normalizedSearch || undefined,
      { accessibleByStudentIds: assignedStudentIds },
    );
  }

  async getById(actorId: string, childId: string) {
    const actor = await this.access.requireActor(actorId);
    const child = await this.children.findById(
      requireUuid(childId, "childId"),
    );
    if (!child) {
      throw new NotFoundError("Anak tidak ditemukan.");
    }

    await this.assertChildReadAccess(actor, child);
    return child;
  }

  async getByChildCode(actorId: string, childCode: string) {
    const actor = await this.access.requireActor(actorId);
    const child = await this.children.findByChildCode(
      requireText(childCode, "childCode", 64),
    );
    if (!child) {
      throw new NotFoundError("Kode anak tidak ditemukan.");
    }

    await this.assertChildReadAccess(actor, child);
    return child;
  }

  async create(
    actorId: string,
    input: {
      childCode?: string;
      name: string | null;
      birthDate: string;
      gender: ChildGender;
      ownerStudentId?: string | null;
      referenceYearDate?: string;
    },
  ) {
    const actor = await this.access.requireRole(
      actorId,
      "admin",
      "mahasiswa",
    );
    const name =
      input.name === null
        ? null
        : requireText(input.name, "name", 191, { allowEmpty: true }) || null;
    const birthDate = requireDate(input.birthDate, "birthDate");
    const today = getCurrentDateString();
    if (birthDate > today) {
      throw new ValidationError("birthDate tidak boleh berada di masa depan.");
    }
    const gender = requireGender(input.gender);

    let ownerStudentId: DatabaseUuid | null;
    if (actor.role === "mahasiswa") {
      if (
        input.ownerStudentId !== undefined &&
        input.ownerStudentId !== null &&
        input.ownerStudentId !== actor.id
      ) {
        throw new ForbiddenError();
      }
      ownerStudentId = actor.id;
    } else if (
      input.ownerStudentId !== undefined &&
      input.ownerStudentId !== null
    ) {
      const targetStudentId = requireUuid(
        input.ownerStudentId,
        "ownerStudentId",
      );
      const owner = await this.access.requireActor(targetStudentId);
      if (owner.role !== "mahasiswa") {
        throw new ValidationError(
          "ownerStudentId harus merujuk ke akun mahasiswa.",
        );
      }
      ownerStudentId = owner.id;
    } else {
      ownerStudentId = null;
    }

    const explicitCode =
      input.childCode !== undefined && input.childCode.trim().length > 0
        ? requireText(input.childCode, "childCode", 64)
        : null;

    if (explicitCode) {
      try {
        return await this.children.create({
          childCode: explicitCode,
          name,
          birthDate,
          gender,
          ownerStudentId,
        });
      } catch (error) {
        mapDatabaseConflict(error);
      }
    }

    const referenceDate =
      input.referenceYearDate && /^\d{4}-\d{2}-\d{2}$/.test(input.referenceYearDate)
        ? input.referenceYearDate
        : today;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const childCode = await this.generateNextChildCode(referenceDate);
      try {
        return await this.children.create({
          childCode,
          name,
          birthDate,
          gender,
          ownerStudentId,
        });
      } catch (error) {
        if (
          attempt < 3 &&
          error instanceof DatabaseError &&
          error.databaseKind === "unique"
        ) {
          continue;
        }
        mapDatabaseConflict(error);
      }
    }

    throw new ConflictError("Gagal menghasilkan kode anak unik. Silakan coba lagi.");
  }

  async update(
    actorId: string,
    childId: string,
    input: {
      name?: string | null;
      birthDate?: string;
      gender?: ChildGender;
      ownerStudentId?: string | null;
    },
  ) {
    const actor = await this.access.requireRole(
      actorId,
      "admin",
      "mahasiswa",
    );
    const id = requireUuid(childId, "childId");
    const existing = await this.children.findById(id);
    if (!existing) {
      throw new NotFoundError("Anak tidak ditemukan.");
    }

    if (actor.role === "mahasiswa" && existing.ownerStudentId !== actor.id) {
      throw new ForbiddenError();
    }

    const updates: {
      name?: string | null;
      birthDate?: string;
      gender?: ChildGender;
      ownerStudentId?: DatabaseUuid | null;
    } = {};

    if (input.name !== undefined) {
      updates.name =
        input.name === null
          ? null
          : requireText(input.name, "name", 191, { allowEmpty: true }) || null;
    }
    if (input.birthDate !== undefined) {
      updates.birthDate = requireDate(input.birthDate, "birthDate");
      if (updates.birthDate > getCurrentDateString()) {
        throw new ValidationError("birthDate tidak boleh berada di masa depan.");
      }
      const existingScreenings = await this.screenings.list(
        { childId: id },
        { limit: 100, offset: 0 },
      );
      if (
        existingScreenings.items.some(
          (record) => record.examinationDate < updates.birthDate!,
        )
      ) {
        throw new ValidationError(
          "Tanggal lahir anak tidak boleh melewati tanggal pemeriksaan yang sudah tercatat.",
        );
      }
    }
    if (input.gender !== undefined) {
      updates.gender = requireGender(input.gender);
    }
    if (input.ownerStudentId !== undefined) {
      if (actor.role === "mahasiswa") {
        if (input.ownerStudentId !== actor.id) {
          throw new ForbiddenError();
        }
      } else if (input.ownerStudentId === null) {
        updates.ownerStudentId = null;
      } else {
        const targetStudentId = requireUuid(
          input.ownerStudentId,
          "ownerStudentId",
        );
        const owner = await this.access.requireActor(targetStudentId);
        if (owner.role !== "mahasiswa") {
          throw new ValidationError(
            "ownerStudentId harus merujuk ke akun mahasiswa.",
          );
        }
        updates.ownerStudentId = owner.id;
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError("Setidaknya satu properti anak harus diperbarui.");
    }

    try {
      return await this.children.update(id, updates);
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async delete(actorId: string, childId: string) {
    await this.access.requireRole(actorId, "admin");
    const id = requireUuid(childId, "childId");
    if (await this.screenings.existsByChildId(id)) {
      throw new ConflictError("Anak masih memiliki riwayat skrining.");
    }

    try {
      if (!(await this.children.delete(id))) {
        throw new NotFoundError("Anak tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  private async assertChildReadAccess(
    actor: UserRecord,
    child: DatabaseChild,
  ): Promise<void> {
    if (actor.role === "admin") {
      return;
    }

    if (actor.role === "mahasiswa") {
      if (child.ownerStudentId === actor.id) {
        return;
      }
      throw new ForbiddenError();
    }

    const assignedStudentIds =
      await this.assignments.findStudentIdsByLecturer(actor.id);
    if (
      child.ownerStudentId &&
      assignedStudentIds.includes(child.ownerStudentId)
    ) {
      return;
    }

    const relatedScreenings = await this.screenings.list(
      { childId: child.id, studentIds: assignedStudentIds },
      { limit: 1, offset: 0 },
    );
    if (relatedScreenings.total > 0) {
      return;
    }

    throw new ForbiddenError();
  }

  private async generateNextChildCode(referenceDate: string): Promise<string> {
    const yearSuffix = referenceDate.slice(2, 4);
    const prefix = `ANK-${yearSuffix}-`;
    const existingCodes = await this.children.listCodesByPrefix(prefix);
    const highestNumber = existingCodes.reduce((highest, code) => {
      if (!code.startsWith(prefix)) return highest;
      const parsed = Number(code.slice(prefix.length));
      return Number.isInteger(parsed) && parsed > 0
        ? Math.max(highest, parsed)
        : highest;
    }, 0);

    return `${prefix}${String(highestNumber + 1).padStart(3, "0")}`;
  }
}

function requireGender(value: unknown): ChildGender {
  if (value !== "male" && value !== "female") {
    throw new ValidationError("gender harus male atau female.");
  }

  return value;
}
