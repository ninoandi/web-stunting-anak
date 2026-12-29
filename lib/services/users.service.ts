import "server-only";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import type {
  LecturerStudentAssignmentRepository,
  ManagedUserRecord,
  PageRequest,
  UserRecord,
  UserRecordUpdate,
  UserRepository,
  UserRoleSummary,
} from "@/lib/repositories/contracts";
import { isUserRole, type UserRole } from "@/types/user";
import { ActorAccess } from "./access-control";
import {
  ConflictError,
  DatabaseError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "./errors";
import { normalizePage, requireText, requireUuid } from "./validation";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

export type AdminManagedUserItem = ManagedUserRecord & {
  assignedLecturers: UserRecord[];
  assignedStudentCount: number;
};

export type AdminUsersPageResult = {
  items: AdminManagedUserItem[];
  total: number;
  limit: number;
  offset: number;
  summary: UserRoleSummary;
};

function validateEmail(rawEmail: unknown): string {
  const normalized = requireText(rawEmail, "Email", 254).toLowerCase();
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new ValidationError("Format alamat email tidak valid.");
  }

  return normalized;
}

function validateUserName(rawName: unknown): string {
  const normalized = requireText(rawName, "Nama lengkap", 191);
  if (normalized.length < 2) {
    throw new ValidationError("Nama lengkap minimal terdiri dari 2 karakter.");
  }

  return normalized;
}

function validateRole(rawRole: unknown): UserRole {
  if (!isUserRole(rawRole)) {
    throw new ValidationError("Peran pengguna tidak valid.");
  }

  return rawRole;
}

function validatePassword(rawPassword: unknown, fieldLabel = "Password"): string {
  if (typeof rawPassword !== "string" || rawPassword.length === 0) {
    throw new ValidationError(`${fieldLabel} wajib diisi.`);
  }
  if (rawPassword.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(
      `${fieldLabel} minimal terdiri dari ${MIN_PASSWORD_LENGTH} karakter.`,
    );
  }
  if (rawPassword.length > MAX_PASSWORD_LENGTH) {
    throw new ValidationError(
      `${fieldLabel} maksimal ${MAX_PASSWORD_LENGTH} karakter.`,
    );
  }

  return rawPassword;
}

export class UsersService {
  private readonly access: ActorAccess;

  constructor(
    private readonly users: UserRepository,
    private readonly assignments?: LecturerStudentAssignmentRepository,
  ) {
    this.access = new ActorAccess(users);
  }

  private requireAssignmentsRepo(): LecturerStudentAssignmentRepository {
    if (!this.assignments) {
      throw new Error(
        "LecturerStudentAssignmentRepository belum dikonfigurasi pada UsersService.",
      );
    }

    return this.assignments;
  }

  async getById(actorId: string, userId: string) {
    const actor = await this.access.requireActor(actorId);
    const targetId = requireUuid(userId, "userId");
    if (actor.role !== "admin" && actor.id !== targetId) {
      throw new ForbiddenError();
    }

    const user = await this.users.findById(targetId);
    if (!user) {
      throw new NotFoundError("Pengguna tidak ditemukan.");
    }

    return user;
  }

  async findByEmail(actorId: string, email: string) {
    await this.access.requireRole(actorId, "admin");
    const normalizedEmail = validateEmail(email);

    const user = await this.users.findByEmail(normalizedEmail);
    if (!user) {
      throw new NotFoundError("Pengguna dengan email tersebut tidak ditemukan.");
    }

    return user;
  }

  async findByIds(actorId: string, userIds: readonly string[]) {
    await this.access.requireRole(actorId, "admin");
    if (userIds.length > 100) {
      throw new ValidationError("Maksimal 100 user ID dapat dicari sekaligus.");
    }

    const ids = userIds.map((id) => requireUuid(id, "userId"));
    return this.users.findByIds(ids);
  }

  async listByRole(
    actorId: string,
    role: UserRole,
    page?: Partial<PageRequest>,
  ) {
    await this.access.requireRole(actorId, "admin");
    const validatedRole = validateRole(role);

    return this.users.listByRole(validatedRole, normalizePage(page));
  }

  async listAllLecturers(actorId: string): Promise<UserRecord[]> {
    await this.access.requireRole(actorId, "admin");
    const result = await this.users.listByRole("dosen", {
      limit: 100,
      offset: 0,
    });
    return result.items;
  }

  async listUsersForAdmin(
    actorId: string,
    input?: {
      search?: string;
      role?: UserRole;
      page?: Partial<PageRequest>;
    },
  ): Promise<AdminUsersPageResult> {
    await this.access.requireRole(actorId, "admin");
    const assignments = this.requireAssignmentsRepo();

    const search =
      input?.search !== undefined
        ? requireText(input.search, "Kata kunci pencarian", 191, {
            allowEmpty: true,
          })
        : "";
    const role =
      input?.role !== undefined ? validateRole(input.role) : undefined;
    const normalizedPage = normalizePage(input?.page);

    const [pageResult, summary] = await Promise.all([
      this.users.list(
        {
          ...(role ? { role } : {}),
          ...(search ? { search } : {}),
        },
        normalizedPage,
      ),
      this.users.countByRole(),
    ]);

    const studentIds = pageResult.items
      .filter((item) => item.role === "mahasiswa")
      .map((item) => item.id);
    const lecturerIds = pageResult.items
      .filter((item) => item.role === "dosen")
      .map((item) => item.id);

    const [studentAssignments, studentCountsByLecturer] = await Promise.all([
      assignments.listAssignmentsForStudents(studentIds),
      assignments.countStudentsByLecturerIds(lecturerIds),
    ]);

    const lecturersByStudent = new Map<string, UserRecord[]>();
    for (const pair of studentAssignments) {
      const current = lecturersByStudent.get(pair.studentId) ?? [];
      current.push(pair.lecturer);
      lecturersByStudent.set(pair.studentId, current);
    }

    const items: AdminManagedUserItem[] = pageResult.items.map((item) => ({
      ...item,
      assignedLecturers:
        item.role === "mahasiswa"
          ? (lecturersByStudent.get(item.id) ?? [])
          : [],
      assignedStudentCount:
        item.role === "dosen" ? (studentCountsByLecturer[item.id] ?? 0) : 0,
    }));

    return {
      items,
      total: pageResult.total,
      limit: pageResult.limit,
      offset: pageResult.offset,
      summary,
    };
  }

  async createUser(
    actorId: string,
    input: {
      name: string;
      email: string;
      role: UserRole;
      password: string;
    },
  ): Promise<ManagedUserRecord> {
    await this.access.requireRole(actorId, "admin");

    const name = validateUserName(input.name);
    const email = validateEmail(input.email);
    const role = validateRole(input.role);
    const password = validatePassword(input.password, "Password");

    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictError(
        "Alamat email tersebut sudah terdaftar pada akun lain.",
      );
    }

    const passwordHash = await hashPassword(password);

    try {
      return await this.users.create({
        name,
        email,
        role,
        passwordHash,
      });
    } catch (error) {
      if (error instanceof DatabaseError && error.databaseKind === "unique") {
        throw new ConflictError(
          "Alamat email tersebut sudah terdaftar pada akun lain.",
        );
      }

      throw error;
    }
  }

  async updateUser(
    actorId: string,
    userId: string,
    input: {
      name: string;
      email: string;
      role: UserRole;
      newPassword?: string;
    },
  ): Promise<ManagedUserRecord> {
    const actor = await this.access.requireRole(actorId, "admin");
    const targetId = requireUuid(userId, "userId");

    const existing = await this.users.findManagedById(targetId);
    if (!existing) {
      throw new NotFoundError("Pengguna tidak ditemukan.");
    }

    const name = validateUserName(input.name);
    const email = validateEmail(input.email);
    const role = validateRole(input.role);

    if (actor.id === targetId && role !== "admin") {
      throw new ValidationError(
        "Anda tidak dapat mengubah peran akun Anda sendiri dari Admin.",
      );
    }

    if (existing.role === "admin" && role !== "admin") {
      const summary = await this.users.countByRole();
      if (summary.admin <= 1) {
        throw new ConflictError(
          "Tidak dapat mengubah peran Admin aktif terakhir di sistem.",
        );
      }
    }

    if (email !== existing.email) {
      const duplicate = await this.users.findByEmail(email);
      if (duplicate && duplicate.id !== targetId) {
        throw new ConflictError(
          "Alamat email tersebut sudah terdaftar pada akun lain.",
        );
      }
    }

    const updatePayload: UserRecordUpdate = {
      name,
      email,
      role,
    };

    if (input.newPassword !== undefined && input.newPassword !== "") {
      const validatedPassword = validatePassword(
        input.newPassword,
        "Password baru",
      );
      updatePayload.passwordHash = await hashPassword(validatedPassword);
    }

    let updated: ManagedUserRecord | undefined;
    try {
      updated = await this.users.update(targetId, updatePayload);
    } catch (error) {
      if (error instanceof DatabaseError && error.databaseKind === "unique") {
        throw new ConflictError(
          "Alamat email tersebut sudah terdaftar pada akun lain.",
        );
      }

      throw error;
    }

    if (!updated) {
      throw new NotFoundError("Pengguna tidak ditemukan.");
    }

    if (
      existing.role !== role &&
      (existing.role === "mahasiswa" || existing.role === "dosen") &&
      this.assignments
    ) {
      await this.assignments.deleteByUserId(targetId);
    }

    return updated;
  }

  async updateOwnProfile(
    actorId: string,
    input: { name: string; email: string },
  ): Promise<ManagedUserRecord> {
    const actor = await this.access.requireActor(actorId);
    const name = validateUserName(input.name);
    const email = validateEmail(input.email);
    const updatePayload: UserRecordUpdate = { name, email };

    if (email !== actor.email) {
      const duplicate = await this.users.findByEmail(email);
      if (duplicate && duplicate.id !== actor.id) {
        throw new ConflictError(
          "Alamat email tersebut sudah terdaftar pada akun lain.",
        );
      }
    }

    let updated: ManagedUserRecord | undefined;
    try {
      updated = await this.users.update(actor.id, updatePayload);
    } catch (error) {
      if (error instanceof DatabaseError && error.databaseKind === "unique") {
        throw new ConflictError(
          "Alamat email tersebut sudah terdaftar pada akun lain.",
        );
      }

      throw error;
    }

    if (!updated) {
      throw new NotFoundError("Pengguna tidak ditemukan.");
    }

    return updated;
  }

  async updateOwnPassword(
    actorId: string,
    input: { currentPassword: string; newPassword: string },
  ): Promise<void> {
    const actorIdValue = requireUuid(actorId, "actorId");
    if (!this.users.findAuthById) {
      throw new NotFoundError("Pengguna tidak ditemukan.");
    }

    const actor = await this.users.findAuthById(actorIdValue);
    if (!actor) {
      throw new NotFoundError("Pengguna tidak ditemukan.");
    }

    const currentPassword = validatePassword(
      input.currentPassword,
      "Password saat ini",
    );
    const newPassword = validatePassword(input.newPassword, "Password baru");

    if (await verifyPassword(currentPassword, actor.passwordHash) === false) {
      throw new ValidationError("Password saat ini tidak sesuai.");
    }

    if (currentPassword === newPassword) {
      throw new ValidationError(
        "Password baru harus berbeda dari password saat ini.",
      );
    }

    await this.users.update(actor.id, {
      passwordHash: await hashPassword(newPassword),
    });
  }

  async deleteUser(actorId: string, userId: string): Promise<void> {
    const actor = await this.access.requireRole(actorId, "admin");
    const targetId = requireUuid(userId, "userId");

    if (actor.id === targetId) {
      throw new ValidationError(
        "Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif.",
      );
    }

    const existing = await this.users.findManagedById(targetId);
    if (!existing) {
      throw new NotFoundError("Pengguna tidak ditemukan.");
    }

    if (existing.role === "admin") {
      const summary = await this.users.countByRole();
      if (summary.admin <= 1) {
        throw new ConflictError(
          "Tidak dapat menghapus akun Admin aktif terakhir di sistem.",
        );
      }
    }

    try {
      const deleted = await this.users.delete(targetId);
      if (!deleted) {
        throw new NotFoundError("Pengguna tidak ditemukan.");
      }
    } catch (error) {
      if (
        error instanceof DatabaseError &&
        error.databaseKind === "foreign-key"
      ) {
        throw new ConflictError(
          "Akun tidak dapat dihapus karena masih terhubung dengan data akademik, materi, studi kasus, atau riwayat skrining.",
        );
      }

      throw error;
    }
  }

  async getLecturersForStudent(
    actorId: string,
    studentId: string,
  ): Promise<UserRecord[]> {
    await this.access.requireRole(actorId, "admin");
    const assignments = this.requireAssignmentsRepo();
    const targetStudentId = requireUuid(studentId, "studentId");

    const student = await this.users.findById(targetStudentId);
    if (!student) {
      throw new NotFoundError("Akun mahasiswa tidak ditemukan.");
    }
    if (student.role !== "mahasiswa") {
      throw new ValidationError(
        "Pengaturan dosen pembimbing hanya berlaku untuk akun Mahasiswa.",
      );
    }

    const pairs = await assignments.listAssignmentsForStudents([
      targetStudentId,
    ]);
    return pairs.map((pair) => pair.lecturer);
  }

  async setLecturersForStudent(
    actorId: string,
    studentId: string,
    lecturerIds: readonly string[],
  ): Promise<UserRecord[]> {
    await this.access.requireRole(actorId, "admin");
    const assignments = this.requireAssignmentsRepo();
    const targetStudentId = requireUuid(studentId, "studentId");

    if (lecturerIds.length > 20) {
      throw new ValidationError(
        "Maksimal 20 dosen pembimbing dapat ditetapkan untuk satu mahasiswa.",
      );
    }

    const uniqueLecturerIds = [
      ...new Set(lecturerIds.map((id) => requireUuid(id, "lecturerId"))),
    ];

    const student = await this.users.findById(targetStudentId);
    if (!student) {
      throw new NotFoundError("Akun mahasiswa tidak ditemukan.");
    }
    if (student.role !== "mahasiswa") {
      throw new ValidationError(
        "Pengaturan dosen pembimbing hanya berlaku untuk akun Mahasiswa.",
      );
    }

    if (uniqueLecturerIds.length === 0) {
      await assignments.setLecturersForStudent(targetStudentId, []);
      return [];
    }

    const lecturers = await this.users.findByIds(uniqueLecturerIds);
    if (lecturers.length !== uniqueLecturerIds.length) {
      throw new NotFoundError(
        "Salah satu akun dosen pembimbing tidak ditemukan.",
      );
    }

    if (lecturers.some((lecturer) => lecturer.role !== "dosen")) {
      throw new ValidationError(
        "Seluruh pembimbing yang dipilih harus merupakan akun dengan peran Dosen.",
      );
    }

    await assignments.setLecturersForStudent(
      targetStudentId,
      uniqueLecturerIds,
    );

    return [...lecturers].sort((a, b) =>
      a.name.localeCompare(b.name, "id-ID"),
    );
  }
}
