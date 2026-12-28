import "server-only";

import type {
  LecturerStudentAssignmentRepository,
  ScreeningRepository,
  UserRecord,
  UserRepository,
} from "@/lib/repositories/contracts";
import { ForbiddenError, NotFoundError } from "./errors";
import { requireRole, requireUuid } from "./validation";
import type { DatabaseUuid } from "@/types/identity";
import type { UserRole } from "@/types/user";

export class ActorAccess {
  constructor(private readonly users: UserRepository) {}

  async requireActor(actorId: string): Promise<UserRecord> {
    const id = requireUuid(actorId, "actorId");
    const actor = await this.users.findById(id);
    if (!actor) {
      throw new NotFoundError("Pengguna tidak ditemukan.");
    }

    return actor;
  }

  async requireRole(
    actorId: string,
    ...allowedRoles: readonly UserRole[]
  ): Promise<UserRecord> {
    const actor = await this.requireActor(actorId);
    requireRole(actor, ...allowedRoles);
    return actor;
  }
}

export class AccessControl extends ActorAccess {
  constructor(
    users: UserRepository,
    private readonly assignments: LecturerStudentAssignmentRepository,
    private readonly screenings: ScreeningRepository,
  ) {
    super(users);
  }

  async requireScreeningAccess(
    actor: UserRecord,
    screeningId: string,
  ): Promise<{
    screeningId: DatabaseUuid;
    screening: NonNullable<
      Awaited<ReturnType<ScreeningRepository["findById"]>>
    >;
  }> {
    const id = requireUuid(screeningId, "screeningId");
    const screening = await this.screenings.findById(id);
    if (!screening) {
      throw new NotFoundError("Skrining tidak ditemukan.");
    }

    if (actor.role === "admin") {
      return { screeningId: id, screening };
    }

    if (actor.role === "mahasiswa" && screening.studentId === actor.id) {
      return { screeningId: id, screening };
    }

    if (
      actor.role === "dosen" &&
      (await this.assignments.exists(actor.id, screening.studentId))
    ) {
      return { screeningId: id, screening };
    }

    throw new ForbiddenError();
  }
}
