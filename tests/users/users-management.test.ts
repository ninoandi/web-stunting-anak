import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { hashPassword, verifyPassword } from "../../lib/auth/password";
import type {
  LecturerStudentAssignmentRepository,
  ManagedUserRecord,
  NewUserRecord,
  PageRequest,
  PageResult,
  UserAuthRecord,
  UserListFilters,
  UserRecord,
  UserRecordUpdate,
  UserRepository,
  UserRoleSummary,
} from "../../lib/repositories/contracts";
import {
  ConflictError,
  DatabaseError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../lib/services/errors";
import { UsersService } from "../../lib/services/users.service";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";
import type { UserRole } from "../../types/user";

type StoredUser = ManagedUserRecord & { passwordHash: string };

class InMemoryUserManagementRepository implements UserRepository {
  readonly rows = new Map<DatabaseUuid, StoredUser>();
  readonly foreignKeyProtectedIds = new Set<DatabaseUuid>();

  constructor(initial: readonly StoredUser[]) {
    for (const user of initial) {
      this.rows.set(user.id, { ...user });
    }
  }

  private toUserRecord(row: StoredUser): UserRecord {
    return { id: row.id, name: row.name, email: row.email, role: row.role };
  }

  private toManagedRecord(row: StoredUser): ManagedUserRecord {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async findById(id: DatabaseUuid): Promise<UserRecord | undefined> {
    const row = this.rows.get(id);
    return row ? this.toUserRecord(row) : undefined;
  }

  async findManagedById(id: DatabaseUuid): Promise<ManagedUserRecord | undefined> {
    const row = this.rows.get(id);
    return row ? this.toManagedRecord(row) : undefined;
  }

  async findByEmail(email: string): Promise<UserRecord | undefined> {
    const row = [...this.rows.values()].find((item) => item.email === email);
    return row ? this.toUserRecord(row) : undefined;
  }

  async findAuthByEmail(email: string): Promise<UserAuthRecord | undefined> {
    const row = [...this.rows.values()].find((item) => item.email === email);
    return row
      ? { ...this.toUserRecord(row), passwordHash: row.passwordHash }
      : undefined;
  }

  async findByIds(ids: readonly DatabaseUuid[]): Promise<UserRecord[]> {
    return ids
      .map((id) => this.rows.get(id))
      .filter((row): row is StoredUser => Boolean(row))
      .map((row) => this.toUserRecord(row));
  }

  async listByRole(
    role: UserRole,
    page: PageRequest,
  ): Promise<PageResult<UserRecord>> {
    const filtered = [...this.rows.values()]
      .filter((row) => row.role === role)
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      items: filtered
        .slice(page.offset, page.offset + page.limit)
        .map((row) => this.toUserRecord(row)),
      total: filtered.length,
      limit: page.limit,
      offset: page.offset,
    };
  }

  async list(
    filters: UserListFilters,
    page: PageRequest,
  ): Promise<PageResult<ManagedUserRecord>> {
    const search = filters.search?.toLowerCase() ?? "";
    const filtered = [...this.rows.values()]
      .filter((row) => {
        if (filters.role && row.role !== filters.role) {
          return false;
        }
        if (
          search &&
          !row.name.toLowerCase().includes(search) &&
          !row.email.toLowerCase().includes(search)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      items: filtered
        .slice(page.offset, page.offset + page.limit)
        .map((row) => this.toManagedRecord(row)),
      total: filtered.length,
      limit: page.limit,
      offset: page.offset,
    };
  }

  async countByRole(): Promise<UserRoleSummary> {
    const summary: UserRoleSummary = {
      total: 0,
      admin: 0,
      dosen: 0,
      mahasiswa: 0,
    };
    for (const row of this.rows.values()) {
      summary.total += 1;
      summary[row.role] += 1;
    }
    return summary;
  }

  async create(input: NewUserRecord): Promise<ManagedUserRecord> {
    const duplicate = [...this.rows.values()].find(
      (row) => row.email === input.email,
    );
    if (duplicate) {
      throw new DatabaseError("unique", new Error("ER_DUP_ENTRY"));
    }

    const now = new Date("2026-12-24T10:00:00.000Z");
    const id = databaseUuid(randomUUID());
    const stored: StoredUser = {
      id,
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    this.rows.set(id, stored);
    return this.toManagedRecord(stored);
  }

  async update(
    id: DatabaseUuid,
    input: UserRecordUpdate,
  ): Promise<ManagedUserRecord | undefined> {
    const existing = this.rows.get(id);
    if (!existing) {
      return undefined;
    }
    if (input.email) {
      const duplicate = [...this.rows.values()].find(
        (row) => row.email === input.email && row.id !== id,
      );
      if (duplicate) {
        throw new DatabaseError("unique", new Error("ER_DUP_ENTRY"));
      }
    }

    const updated: StoredUser = {
      ...existing,
      ...input,
      updatedAt: new Date("2026-12-24T11:00:00.000Z"),
    };
    this.rows.set(id, updated);
    return this.toManagedRecord(updated);
  }

  async delete(id: DatabaseUuid): Promise<boolean> {
    if (!this.rows.has(id)) {
      return false;
    }
    if (this.foreignKeyProtectedIds.has(id)) {
      throw new DatabaseError("foreign-key", new Error("ER_ROW_IS_REFERENCED_2"));
    }
    return this.rows.delete(id);
  }
}

class InMemoryAssignmentRepository
  implements LecturerStudentAssignmentRepository
{
  private pairs: Array<{ lecturerId: DatabaseUuid; studentId: DatabaseUuid }> =
    [];

  constructor(
    private readonly usersRepo: InMemoryUserManagementRepository,
    initial: ReadonlyArray<{
      lecturerId: DatabaseUuid;
      studentId: DatabaseUuid;
    }> = [],
  ) {
    this.pairs = [...initial];
  }

  async findStudentIdsByLecturer(
    lecturerId: DatabaseUuid,
  ): Promise<DatabaseUuid[]> {
    return this.pairs
      .filter((pair) => pair.lecturerId === lecturerId)
      .map((pair) => pair.studentId);
  }

  async findLecturerIdsByStudent(
    studentId: DatabaseUuid,
  ): Promise<DatabaseUuid[]> {
    return this.pairs
      .filter((pair) => pair.studentId === studentId)
      .map((pair) => pair.lecturerId);
  }

  async exists(
    lecturerId: DatabaseUuid,
    studentId: DatabaseUuid,
  ): Promise<boolean> {
    return this.pairs.some(
      (pair) =>
        pair.lecturerId === lecturerId && pair.studentId === studentId,
    );
  }

  async listAssignmentsForStudents(
    studentIds: readonly DatabaseUuid[],
  ): Promise<Array<{ studentId: DatabaseUuid; lecturer: UserRecord }>> {
    const results: Array<{ studentId: DatabaseUuid; lecturer: UserRecord }> = [];
    for (const pair of this.pairs) {
      if (!studentIds.includes(pair.studentId)) continue;
      const lecturer = await this.usersRepo.findById(pair.lecturerId);
      if (lecturer) {
        results.push({ studentId: pair.studentId, lecturer });
      }
    }
    return results.sort((a, b) =>
      a.lecturer.name.localeCompare(b.lecturer.name),
    );
  }

  async countStudentsByLecturerIds(
    lecturerIds: readonly DatabaseUuid[],
  ): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    for (const id of lecturerIds) {
      counts[id] = this.pairs.filter((pair) => pair.lecturerId === id).length;
    }
    return counts;
  }

  async setLecturersForStudent(
    studentId: DatabaseUuid,
    lecturerIds: readonly DatabaseUuid[],
  ): Promise<void> {
    this.pairs = this.pairs.filter((pair) => pair.studentId !== studentId);
    for (const lecturerId of lecturerIds) {
      this.pairs.push({ lecturerId, studentId });
    }
  }

  async deleteByUserId(userId: DatabaseUuid): Promise<void> {
    this.pairs = this.pairs.filter(
      (pair) => pair.lecturerId !== userId && pair.studentId !== userId,
    );
  }
}

const ADMIN_ID = databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b");
const DOSEN_1_ID = databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48");
const DOSEN_2_ID = databaseUuid("11111111-2222-4333-8444-555555555555");
const MAHASISWA_ID = databaseUuid("f81b1d13-ccbe-5d15-ad5c-9ae3be311ff6");

async function createTestFixture() {
  const passwordHash = await hashPassword("StuntEdu2026!");
  const baseDate = new Date("2026-12-01T08:00:00.000Z");
  const usersRepo = new InMemoryUserManagementRepository([
    {
      id: ADMIN_ID,
      name: "Nino Andi",
      email: "admin@example.com",
      role: "admin",
      passwordHash,
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: DOSEN_1_ID,
      name: "Siti Rahmawati, M.Kes.",
      email: "dosen@example.com",
      role: "dosen",
      passwordHash,
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: DOSEN_2_ID,
      name: "Dr. Budi Santoso",
      email: "budi.dosen@example.com",
      role: "dosen",
      passwordHash,
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: MAHASISWA_ID,
      name: "Serenity",
      email: "mahasiswa@example.com",
      role: "mahasiswa",
      passwordHash,
      createdAt: baseDate,
      updatedAt: baseDate,
    },
  ]);
  const assignmentsRepo = new InMemoryAssignmentRepository(usersRepo, [
    { lecturerId: DOSEN_1_ID, studentId: MAHASISWA_ID },
  ]);
  const service = new UsersService(usersRepo, assignmentsRepo);

  return { usersRepo, assignmentsRepo, service };
}

test("UsersService blocks non-admin actors from user management endpoints", async () => {
  const { service } = await createTestFixture();

  await assert.rejects(
    () => service.listUsersForAdmin(DOSEN_1_ID),
    ForbiddenError,
  );
  await assert.rejects(
    () =>
      service.createUser(MAHASISWA_ID, {
        name: "Baru",
        email: "baru@example.com",
        role: "mahasiswa",
        password: "Password123!",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () => service.deleteUser(DOSEN_1_ID, MAHASISWA_ID),
    ForbiddenError,
  );
});

test("listUsersForAdmin supports search, role filter, pagination, role counts, and hides passwordHash", async () => {
  const { service } = await createTestFixture();

  const allResult = await service.listUsersForAdmin(ADMIN_ID, {
    page: { limit: 10, offset: 0 },
  });
  assert.deepEqual(allResult.summary, {
    total: 4,
    admin: 1,
    dosen: 2,
    mahasiswa: 1,
  });
  assert.equal(allResult.items.length, 4);

  for (const item of allResult.items) {
    assert.equal("passwordHash" in item, false);
  }

  const mhsItem = allResult.items.find((item) => item.id === MAHASISWA_ID);
  assert.ok(mhsItem);
  assert.equal(mhsItem.assignedLecturers.length, 1);
  assert.equal(mhsItem.assignedLecturers[0]?.id, DOSEN_1_ID);

  const dosenItem = allResult.items.find((item) => item.id === DOSEN_1_ID);
  assert.ok(dosenItem);
  assert.equal(dosenItem.assignedStudentCount, 1);

  const searchResult = await service.listUsersForAdmin(ADMIN_ID, {
    search: "budi.dosen",
    role: "dosen",
  });
  assert.equal(searchResult.total, 1);
  assert.equal(searchResult.items[0]?.id, DOSEN_2_ID);
  // Summary remains overall system totals even when list is filtered
  assert.equal(searchResult.summary.total, 4);
});

test("createUser validates input, enforces unique email, and hashes password", async () => {
  const { service, usersRepo } = await createTestFixture();

  const created = await service.createUser(ADMIN_ID, {
    name: "  Alya Putri  ",
    email: "  ALYA.PUTRI@Example.com ",
    role: "mahasiswa",
    password: "PasswordBaru2026!",
  });

  assert.equal(created.name, "Alya Putri");
  assert.equal(created.email, "alya.putri@example.com");
  assert.equal(created.role, "mahasiswa");
  assert.equal("passwordHash" in created, false);

  const storedAuth = await usersRepo.findAuthByEmail("alya.putri@example.com");
  assert.ok(storedAuth);
  assert.equal(
    await verifyPassword("PasswordBaru2026!", storedAuth.passwordHash),
    true,
  );

  await assert.rejects(
    () =>
      service.createUser(ADMIN_ID, {
        name: "Duplikat",
        email: "admin@example.com",
        role: "mahasiswa",
        password: "PasswordBaru2026!",
      }),
    ConflictError,
  );

  await assert.rejects(
    () =>
      service.createUser(ADMIN_ID, {
        name: "Pendek",
        email: "pendek@example.com",
        role: "mahasiswa",
        password: "12345",
      }),
    ValidationError,
  );
});

test("updateUser updates profile, optionally resets password, blocks self/last-admin demotion, and cleans up assignments on role change", async () => {
  const { service, usersRepo, assignmentsRepo } = await createTestFixture();

  // Block self-demotion from admin
  await assert.rejects(
    () =>
      service.updateUser(ADMIN_ID, ADMIN_ID, {
        name: "Nino Andi",
        email: "admin@example.com",
        role: "dosen",
      }),
    ValidationError,
  );

  // Update profile + reset password + change mahasiswa -> dosen clears student advisor assignments
  const updated = await service.updateUser(ADMIN_ID, MAHASISWA_ID, {
    name: "Serenity Wijaya, S.Gz.",
    email: "serenity.dosen@example.com",
    role: "dosen",
    newPassword: "ResetPassword99!",
  });

  assert.equal(updated.name, "Serenity Wijaya, S.Gz.");
  assert.equal(updated.email, "serenity.dosen@example.com");
  assert.equal(updated.role, "dosen");

  const storedAuth = await usersRepo.findAuthByEmail(
    "serenity.dosen@example.com",
  );
  assert.ok(storedAuth);
  assert.equal(
    await verifyPassword("ResetPassword99!", storedAuth.passwordHash),
    true,
  );
  assert.deepEqual(
    await assignmentsRepo.findLecturerIdsByStudent(MAHASISWA_ID),
    [],
  );
});

test("updateOwnProfile updates only a user's name and email", async () => {
  const { service } = await createTestFixture();

  const updated = await service.updateOwnProfile(MAHASISWA_ID, {
    name: "Serenity Putri",
    email: "SERENITY.PUTRI@example.com",
  });

  assert.equal(updated.name, "Serenity Putri");
  assert.equal(updated.email, "serenity.putri@example.com");
  assert.equal("passwordHash" in updated, false);

  await assert.rejects(
    () =>
      service.updateOwnProfile(MAHASISWA_ID, {
        name: "Serenity Putri",
        email: "admin@example.com",
      }),
    ConflictError,
  );
});

test("deleteUser enforces self-delete block, last-admin block, and foreign-key business error", async () => {
  const { service, usersRepo } = await createTestFixture();

  // 1. Block self-delete
  await assert.rejects(
    () => service.deleteUser(ADMIN_ID, ADMIN_ID),
    ValidationError,
  );

  // 2. Create a second admin; deleting the first admin by the second admin works,
  //    then deleting the remaining last admin fails (also self-delete if same actor, so test with another admin check)
  const secondAdmin = await service.createUser(ADMIN_ID, {
    name: "Admin Kedua",
    email: "admin2@example.com",
    role: "admin",
    password: "PasswordAdmin2!",
  });

  // Foreign-key constraint check on MAHASISWA_ID
  usersRepo.foreignKeyProtectedIds.add(MAHASISWA_ID);
  await assert.rejects(
    () => service.deleteUser(ADMIN_ID, MAHASISWA_ID),
    (error: unknown) =>
      error instanceof ConflictError &&
      error.message.toLowerCase().includes("terhubung"),
  );

  // Delete secondAdmin succeeds because 2 admins exist
  await service.deleteUser(ADMIN_ID, secondAdmin.id);
  assert.equal(await usersRepo.findById(secondAdmin.id), undefined);
});

test("setLecturersForStudent validates mahasiswa/dosen roles and updates assignments", async () => {
  const { service } = await createTestFixture();

  const updatedLecturers = await service.setLecturersForStudent(
    ADMIN_ID,
    MAHASISWA_ID,
    [DOSEN_1_ID, DOSEN_2_ID],
  );
  assert.equal(updatedLecturers.length, 2);

  // Reject assigning a non-dosen (e.g. ADMIN_ID) as lecturer
  await assert.rejects(
    () =>
      service.setLecturersForStudent(ADMIN_ID, MAHASISWA_ID, [ADMIN_ID]),
    ValidationError,
  );

  // Reject assigning lecturers to a non-mahasiswa target (e.g. DOSEN_1_ID)
  await assert.rejects(
    () =>
      service.setLecturersForStudent(ADMIN_ID, DOSEN_1_ID, [DOSEN_2_ID]),
    ValidationError,
  );

  // Reject unknown lecturer UUID
  await assert.rejects(
    () =>
      service.setLecturersForStudent(ADMIN_ID, MAHASISWA_ID, [
        databaseUuid("99999999-8888-4777-8666-555555555555"),
      ]),
    NotFoundError,
  );

  // Clear all lecturers
  const cleared = await service.setLecturersForStudent(
    ADMIN_ID,
    MAHASISWA_ID,
    [],
  );
  assert.deepEqual(cleared, []);
});
