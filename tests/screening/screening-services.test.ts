import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import type {
  AIConversationUpdate,
  AIRepository,
  ChildRecordUpdate,
  ChildRepository,
  LecturerStudentAssignmentRepository,
  ManagedUserRecord,
  NewAIConversation,
  NewAIMessage,
  NewChildRecord,
  NewScreeningRecord,
  NewScreeningReview,
  PageRequest,
  PageResult,
  ScreeningListFilters,
  ScreeningRecordUpdate,
  ScreeningRepository,
  ScreeningReviewRepository,
  ScreeningReviewUpdate,
  UserAuthRecord,
  UserListFilters,
  UserRecord,
  UserRepository,
  UserRoleSummary,
} from "../../lib/repositories/contracts";
import { AIService } from "../../lib/services/ai.service";
import { ChildrenService } from "../../lib/services/children.service";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "../../lib/services/errors";
import { ScreeningReviewsService } from "../../lib/services/reviews.service";
import { ScreeningsService } from "../../lib/services/screenings.service";
import type {
  DatabaseAIConversation,
  DatabaseAIMessage,
  DatabaseChild,
  DatabaseScreeningRecord,
  DatabaseScreeningReview,
} from "../../types/database";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";
import type { UserRole } from "../../types/user";

const ADMIN_ID = databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b");
const DOSEN_ID = databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48");
const OTHER_DOSEN_ID = databaseUuid("11111111-2222-4333-8444-555555555555");
const ASSIGNED_MHS_ID = databaseUuid("f81b1d13-ccbe-5d15-ad5c-9ae3be311ff6");
const OTHER_MHS_ID = databaseUuid("22222222-3333-4444-8555-666666666666");

class StubUsersRepository implements UserRepository {
  private readonly users: UserRecord[] = [
    { id: ADMIN_ID, name: "Nino Andi", email: "admin@example.com", role: "admin" },
    {
      id: DOSEN_ID,
      name: "Siti Rahmawati, M.Kes.",
      email: "dosen@example.com",
      role: "dosen",
    },
    {
      id: OTHER_DOSEN_ID,
      name: "Dr. Budi Santoso",
      email: "budi@example.com",
      role: "dosen",
    },
    {
      id: ASSIGNED_MHS_ID,
      name: "Serenity",
      email: "mahasiswa@example.com",
      role: "mahasiswa",
    },
    {
      id: OTHER_MHS_ID,
      name: "Raka Pratama",
      email: "raka@example.com",
      role: "mahasiswa",
    },
  ];

  async findById(id: DatabaseUuid) {
    return this.users.find((u) => u.id === id);
  }
  async findManagedById(id: DatabaseUuid): Promise<ManagedUserRecord | undefined> {
    const u = await this.findById(id);
    return u ? { ...u, createdAt: new Date(0), updatedAt: new Date(0) } : undefined;
  }
  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email);
  }
  async findAuthByEmail(): Promise<UserAuthRecord | undefined> {
    return undefined;
  }
  async findByIds(ids: readonly DatabaseUuid[]) {
    return this.users.filter((u) => ids.includes(u.id));
  }
  async listByRole(role: UserRole, page: PageRequest): Promise<PageResult<UserRecord>> {
    const items = this.users.filter((u) => u.role === role);
    return { items, total: items.length, limit: page.limit, offset: page.offset };
  }
  async list(_filters: UserListFilters, page: PageRequest): Promise<PageResult<ManagedUserRecord>> {
    return { items: [], total: 0, limit: page.limit, offset: page.offset };
  }
  async countByRole(): Promise<UserRoleSummary> {
    return { total: 5, admin: 1, dosen: 2, mahasiswa: 2 };
  }
  async create(): Promise<ManagedUserRecord> {
    throw new Error("Unused");
  }
  async update(): Promise<ManagedUserRecord | undefined> {
    return undefined;
  }
  async delete(): Promise<boolean> {
    return false;
  }
}

class StubAssignmentsRepository implements LecturerStudentAssignmentRepository {
  private readonly pairs = [{ lecturerId: DOSEN_ID, studentId: ASSIGNED_MHS_ID }];

  async findStudentIdsByLecturer(lecturerId: DatabaseUuid) {
    return this.pairs
      .filter((p) => p.lecturerId === lecturerId)
      .map((p) => p.studentId);
  }
  async findLecturerIdsByStudent(studentId: DatabaseUuid) {
    return this.pairs
      .filter((p) => p.studentId === studentId)
      .map((p) => p.lecturerId);
  }
  async exists(lecturerId: DatabaseUuid, studentId: DatabaseUuid) {
    return this.pairs.some(
      (p) => p.lecturerId === lecturerId && p.studentId === studentId,
    );
  }
  async listAssignmentsForStudents(): Promise<
    Array<{ studentId: DatabaseUuid; lecturer: UserRecord }>
  > {
    return [];
  }
  async countStudentsByLecturerIds(): Promise<Record<string, number>> {
    return {};
  }
  async setLecturersForStudent(): Promise<void> {}
  async deleteByUserId(): Promise<void> {}
}

class InMemoryScreeningRepository implements ScreeningRepository {
  readonly records = new Map<DatabaseUuid, DatabaseScreeningRecord>();

  async findById(id: DatabaseUuid) {
    return this.records.get(id);
  }
  async list(filters: ScreeningListFilters, page: PageRequest) {
    if (filters.studentIds && filters.studentIds.length === 0) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }
    const items = [...this.records.values()]
      .filter((r) => {
        if (filters.childId && r.childId !== filters.childId) return false;
        if (filters.studentId && r.studentId !== filters.studentId) return false;
        if (filters.studentIds && !filters.studentIds.includes(r.studentId)) {
          return false;
        }
        if (filters.reviewStatus && r.reviewStatus !== filters.reviewStatus) {
          return false;
        }
        if (filters.fromDate && r.examinationDate < filters.fromDate) return false;
        if (filters.toDate && r.examinationDate > filters.toDate) return false;
        return true;
      })
      .sort((a, b) => b.examinationDate.localeCompare(a.examinationDate));
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async existsByChildId(childId: DatabaseUuid) {
    return [...this.records.values()].some((r) => r.childId === childId);
  }
  async create(input: NewScreeningRecord) {
    const id = databaseUuid(randomUUID());
    const now = new Date("2026-12-25T00:00:00.000Z");
    const row: DatabaseScreeningRecord = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(id, row);
    return row;
  }
  async update(id: DatabaseUuid, input: ScreeningRecordUpdate) {
    const existing = this.records.get(id);
    if (!existing) return undefined;
    const updated: DatabaseScreeningRecord = {
      ...existing,
      ...input,
      updatedAt: new Date("2026-12-25T01:00:00.000Z"),
    };
    this.records.set(id, updated);
    return updated;
  }
  async delete(id: DatabaseUuid) {
    return this.records.delete(id);
  }
}

class InMemoryChildRepository implements ChildRepository {
  readonly rows = new Map<DatabaseUuid, DatabaseChild>();

  constructor(private readonly screenings: InMemoryScreeningRepository) {}

  async findById(id: DatabaseUuid) {
    return this.rows.get(id);
  }
  async findByChildCode(childCode: string) {
    return [...this.rows.values()].find((c) => c.childCode === childCode);
  }
  async listCodesByPrefix(prefix: string) {
    return [...this.rows.values()]
      .filter((c) => c.childCode.startsWith(prefix))
      .map((c) => c.childCode);
  }
  async list(
    page: PageRequest,
    search?: string,
    scope?: {
      ownerStudentId?: DatabaseUuid;
      accessibleByStudentIds?: readonly DatabaseUuid[];
    },
  ) {
    if (
      scope?.accessibleByStudentIds &&
      scope.accessibleByStudentIds.length === 0
    ) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }
    const items = [...this.rows.values()]
      .filter((c) => {
        if (scope?.ownerStudentId && c.ownerStudentId !== scope.ownerStudentId) {
          return false;
        }
        if (scope?.accessibleByStudentIds) {
          const ownedByAssigned =
            c.ownerStudentId !== null &&
            scope.accessibleByStudentIds.includes(c.ownerStudentId);
          const screenedByAssigned = [...this.screenings.records.values()].some(
            (r) =>
              r.childId === c.id &&
              scope.accessibleByStudentIds?.includes(r.studentId),
          );
          if (!ownedByAssigned && !screenedByAssigned) {
            return false;
          }
        }
        if (search) {
          const q = search.toLowerCase();
          const matchesCode = c.childCode.toLowerCase().includes(q);
          const matchesName = (c.name ?? "").toLowerCase().includes(q);
          if (!matchesCode && !matchesName) return false;
        }
        return true;
      })
      .sort((a, b) => a.childCode.localeCompare(b.childCode));

    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async create(input: NewChildRecord) {
    const id = databaseUuid(randomUUID());
    const now = new Date("2026-12-25T00:00:00.000Z");
    const row: DatabaseChild = {
      id,
      childCode: input.childCode,
      name: input.name ?? null,
      birthDate: input.birthDate,
      gender: input.gender,
      ownerStudentId: input.ownerStudentId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.rows.set(id, row);
    return row;
  }
  async update(id: DatabaseUuid, input: ChildRecordUpdate) {
    const existing = this.rows.get(id);
    if (!existing) return undefined;
    const updated: DatabaseChild = {
      ...existing,
      ...input,
      updatedAt: new Date("2026-12-25T01:00:00.000Z"),
    };
    this.rows.set(id, updated);
    return updated;
  }
  async delete(id: DatabaseUuid) {
    return this.rows.delete(id);
  }
}

class InMemoryReviewRepository implements ScreeningReviewRepository {
  readonly rows = new Map<DatabaseUuid, DatabaseScreeningReview>();

  async findById(id: DatabaseUuid) {
    return this.rows.get(id);
  }
  async findByScreeningAndLecturer(
    screeningId: DatabaseUuid,
    lecturerId: DatabaseUuid,
  ) {
    return [...this.rows.values()].find(
      (r) => r.screeningId === screeningId && r.lecturerId === lecturerId,
    );
  }
  async listByScreening(screeningId: DatabaseUuid, page: PageRequest) {
    const items = [...this.rows.values()].filter(
      (r) => r.screeningId === screeningId,
    );
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async listByLecturer(lecturerId: DatabaseUuid, page: PageRequest) {
    const items = [...this.rows.values()].filter(
      (r) => r.lecturerId === lecturerId,
    );
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async create(input: NewScreeningReview) {
    const id = databaseUuid(randomUUID());
    const now = new Date("2026-12-25T00:00:00.000Z");
    const row: DatabaseScreeningReview = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.rows.set(id, row);
    return row;
  }
  async update(id: DatabaseUuid, input: ScreeningReviewUpdate) {
    const existing = this.rows.get(id);
    if (!existing) return undefined;
    const updated: DatabaseScreeningReview = {
      ...existing,
      ...input,
      updatedAt: new Date("2026-12-25T01:00:00.000Z"),
    };
    this.rows.set(id, updated);
    return updated;
  }
  async delete(id: DatabaseUuid) {
    return this.rows.delete(id);
  }
}

class InMemoryAIRepository implements AIRepository {
  readonly conversations = new Map<DatabaseUuid, DatabaseAIConversation>();
  readonly messages = new Map<DatabaseUuid, DatabaseAIMessage>();

  async findConversationById(id: DatabaseUuid) {
    return this.conversations.get(id);
  }
  async listConversationsByOwner(ownerId: DatabaseUuid, page: PageRequest) {
    const items = [...this.conversations.values()].filter(
      (c) => c.ownerId === ownerId,
    );
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async listConversationsByScreening(
    screeningId: DatabaseUuid,
    page: PageRequest,
  ) {
    const items = [...this.conversations.values()].filter(
      (c) => c.screeningId === screeningId,
    );
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async createConversation(input: NewAIConversation) {
    const id = databaseUuid(randomUUID());
    const now = new Date("2026-12-25T00:00:00.000Z");
    const row: DatabaseAIConversation = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.conversations.set(id, row);
    return row;
  }
  async updateConversation(id: DatabaseUuid, input: AIConversationUpdate) {
    const existing = this.conversations.get(id);
    if (!existing) return undefined;
    const updated: DatabaseAIConversation = {
      ...existing,
      ...input,
      updatedAt: new Date("2026-12-25T01:00:00.000Z"),
    };
    this.conversations.set(id, updated);
    return updated;
  }
  async deleteConversation(id: DatabaseUuid) {
    for (const [msgId, msg] of this.messages.entries()) {
      if (msg.conversationId === id) {
        this.messages.delete(msgId);
      }
    }
    return this.conversations.delete(id);
  }
  async listMessages(conversationId: DatabaseUuid, page: PageRequest) {
    const items = [...this.messages.values()].filter(
      (m) => m.conversationId === conversationId,
    );
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async createMessage(input: NewAIMessage) {
    const id = databaseUuid(randomUUID());
    const row: DatabaseAIMessage = {
      ...input,
      id,
      createdAt: new Date(),
    };
    this.messages.set(id, row);
    return row;
  }
}

function buildTestHarness() {
  const users = new StubUsersRepository();
  const assignments = new StubAssignmentsRepository();
  const screeningsRepo = new InMemoryScreeningRepository();
  const childrenRepo = new InMemoryChildRepository(screeningsRepo);
  const reviewsRepo = new InMemoryReviewRepository();
  const aiRepo = new InMemoryAIRepository();

  return {
    children: new ChildrenService(
      childrenRepo,
      screeningsRepo,
      users,
      assignments,
    ),
    screenings: new ScreeningsService(
      screeningsRepo,
      childrenRepo,
      users,
      assignments,
    ),
    reviews: new ScreeningReviewsService(
      reviewsRepo,
      screeningsRepo,
      users,
      assignments,
    ),
    ai: new AIService(
      aiRepo,
      screeningsRepo,
      childrenRepo,
      users,
      assignments,
    ),
  };
}

const sampleScreeningPayload = {
  examinationDate: "2026-11-10",
  weight: 10.4,
  height: 80.2,
  measurementMethod: "standing" as const,
  breastfeedingHistory: "ASI diberikan sejak lahir hingga usia 18 bulan.",
  dietaryPattern: "Makan tiga kali sehari bersama keluarga.",
  diseaseHistory: "Tidak ada riwayat keluhan berat.",
  sanitationCondition: "Menggunakan air bersih rumah tangga.",
  socioeconomicCondition: "Keluarga pedagang pasar.",
  observationNotes: "Catatan latihan lapangan.",
};

test("ChildrenService enforces 3-role ownership and auto-generates unique child codes across all records", async () => {
  const harness = buildTestHarness();

  // Admin creates a child with explicit code ANK-26-001 owned by OTHER_MHS_ID
  const otherChild = await harness.children.create(ADMIN_ID, {
    childCode: "ANK-26-001",
    name: "Anak Raka",
    birthDate: "2024-03-10",
    gender: "male",
    ownerStudentId: OTHER_MHS_ID,
  });
  assert.equal(otherChild.ownerStudentId, OTHER_MHS_ID);

  // Assigned Mahasiswa creates own child without passing childCode -> auto-generates ANK-26-002 (no collision with ANK-26-001!)
  const ownChild = await harness.children.create(ASSIGNED_MHS_ID, {
    name: "Anak Serenity",
    birthDate: "2024-05-12",
    gender: "female",
    referenceYearDate: "2026-11-10",
  });
  assert.equal(ownChild.ownerStudentId, ASSIGNED_MHS_ID);
  assert.equal(ownChild.childCode, "ANK-26-002");

  // Mahasiswa list only returns own child
  const mhsList = await harness.children.list(ASSIGNED_MHS_ID);
  assert.equal(mhsList.total, 1);
  assert.equal(mhsList.items[0]?.id, ownChild.id);

  // Mahasiswa can update own child, but cannot view, update, or delete another student's child
  const updatedOwn = await harness.children.update(
    ASSIGNED_MHS_ID,
    ownChild.id,
    { name: "Anak Serenity Terbarui" },
  );
  assert.equal(updatedOwn?.name, "Anak Serenity Terbarui");

  await assert.rejects(
    () => harness.children.getById(ASSIGNED_MHS_ID, otherChild.id),
    ForbiddenError,
  );
  await assert.rejects(
    () =>
      harness.children.update(ASSIGNED_MHS_ID, otherChild.id, {
        name: "Tidak Sah",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () => harness.children.delete(ASSIGNED_MHS_ID, ownChild.id),
    ForbiddenError,
  );

  // Assigned Dosen can view & list assigned student's child, but NOT unassigned student's child, and cannot mutate
  const dosenList = await harness.children.list(DOSEN_ID);
  assert.equal(dosenList.total, 1);
  assert.equal(dosenList.items[0]?.id, ownChild.id);

  const dosenRead = await harness.children.getById(DOSEN_ID, ownChild.id);
  assert.equal(dosenRead.id, ownChild.id);

  await assert.rejects(
    () => harness.children.getById(DOSEN_ID, otherChild.id),
    ForbiddenError,
  );
  await assert.rejects(
    () =>
      harness.children.create(DOSEN_ID, {
        childCode: "ANK-26-099",
        name: "Anak Dosen",
        birthDate: "2024-01-01",
        gender: "male",
      }),
    ForbiddenError,
  );

  // Admin sees all 2 children
  const adminList = await harness.children.list(ADMIN_ID);
  assert.equal(adminList.total, 2);
});

test("ScreeningsService allows mahasiswa to create, edit, and delete own screenings while scoping dosen to bimbingan read-only", async () => {
  const harness = buildTestHarness();

  const ownChild = await harness.children.create(ASSIGNED_MHS_ID, {
    childCode: "ANK-26-010",
    name: "Anak A",
    birthDate: "2024-02-01",
    gender: "female",
  });
  const otherChild = await harness.children.create(OTHER_MHS_ID, {
    childCode: "ANK-26-011",
    name: "Anak B",
    birthDate: "2024-04-01",
    gender: "male",
  });

  // Mahasiswa cannot create screening on another student's child
  await assert.rejects(
    () =>
      harness.screenings.create(ASSIGNED_MHS_ID, {
        ...sampleScreeningPayload,
        childId: otherChild.id,
        studentId: ASSIGNED_MHS_ID,
      }),
    ForbiddenError,
  );

  // Mahasiswa creates screening on own child
  const created = await harness.screenings.create(ASSIGNED_MHS_ID, {
    ...sampleScreeningPayload,
    childId: ownChild.id,
    studentId: ASSIGNED_MHS_ID,
  });
  assert.equal(created.studentId, ASSIGNED_MHS_ID);
  assert.equal(created.reviewStatus, "pending");

  // Other student also creates their own screening
  const otherScreening = await harness.screenings.create(OTHER_MHS_ID, {
    ...sampleScreeningPayload,
    childId: otherChild.id,
    studentId: OTHER_MHS_ID,
  });

  // Assigned Dosen sees only Serenity's screening, not Raka's
  const dosenList = await harness.screenings.list(DOSEN_ID);
  assert.equal(dosenList.total, 1);
  assert.equal(dosenList.items[0]?.id, created.id);

  await assert.rejects(
    () => harness.screenings.getById(DOSEN_ID, otherScreening.id),
    ForbiddenError,
  );

  // Dosen cannot create, update, or delete screenings
  await assert.rejects(
    () =>
      harness.screenings.update(DOSEN_ID, created.id, {
        weight: 11.2,
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () =>
      harness.screenings.delete(DOSEN_ID, created.id, {
        confirmRelatedDataDeletion: true,
      }),
    ForbiddenError,
  );

  // Mahasiswa updates own screening, blocked from updating other student's screening
  const updated = await harness.screenings.update(ASSIGNED_MHS_ID, created.id, {
    weight: 10.9,
  });
  assert.equal(updated.weight, 10.9);

  await assert.rejects(
    () =>
      harness.screenings.update(ASSIGNED_MHS_ID, otherScreening.id, {
        weight: 11.5,
      }),
    ForbiddenError,
  );

  // Mahasiswa deletes own screening (requires confirmRelatedDataDeletion: true), blocked from deleting other's
  await assert.rejects(
    () =>
      harness.screenings.delete(ASSIGNED_MHS_ID, created.id, {
        confirmRelatedDataDeletion: false,
      }),
    ConflictError,
  );
  await assert.rejects(
    () =>
      harness.screenings.delete(ASSIGNED_MHS_ID, otherScreening.id, {
        confirmRelatedDataDeletion: true,
      }),
    ForbiddenError,
  );

  await harness.screenings.delete(ASSIGNED_MHS_ID, created.id, {
    confirmRelatedDataDeletion: true,
  });
  const remainingForMhs = await harness.screenings.list(ASSIGNED_MHS_ID);
  assert.equal(remainingForMhs.total, 0);
});

test("ScreeningReviewsService allows dosen (in scope) and admin to review and synchronizes screening_records.review_status", async () => {
  const harness = buildTestHarness();

  const child = await harness.children.create(ASSIGNED_MHS_ID, {
    childCode: "ANK-26-020",
    name: "Anak Review",
    birthDate: "2024-01-15",
    gender: "female",
  });
  const screening = await harness.screenings.create(ASSIGNED_MHS_ID, {
    ...sampleScreeningPayload,
    childId: child.id,
    studentId: ASSIGNED_MHS_ID,
  });

  // Mahasiswa and unassigned dosen cannot review
  await assert.rejects(
    () =>
      harness.reviews.createOrUpdate(ASSIGNED_MHS_ID, screening.id, {
        feedback: "Review sendiri",
        riskFactorFeedback: "",
        recommendation: "",
        followUpQuestions: "",
        status: "reviewed",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () =>
      harness.reviews.createOrUpdate(OTHER_DOSEN_ID, screening.id, {
        feedback: "Di luar bimbingan",
        riskFactorFeedback: "",
        recommendation: "",
        followUpQuestions: "",
        status: "reviewed",
      }),
    ForbiddenError,
  );

  // Empty feedback is rejected
  await assert.rejects(
    () =>
      harness.reviews.createOrUpdate(DOSEN_ID, screening.id, {
        feedback: "   ",
        riskFactorFeedback: "",
        recommendation: "",
        followUpQuestions: "",
        status: "reviewed",
      }),
    ValidationError,
  );

  // 1. Assigned Dosen saves 'reviewed' -> screening.reviewStatus becomes 'reviewed'
  await harness.reviews.createOrUpdate(DOSEN_ID, screening.id, {
    feedback: "Pencatatan antropometri sudah rapi.",
    riskFactorFeedback: "Pertahankan bahasa deskriptif.",
    recommendation: "Diskusikan metode pengukuran.",
    followUpQuestions: "Apakah alat timbang sudah dikalibrasi?",
    status: "reviewed",
  });
  assert.equal(
    (await harness.screenings.getById(ADMIN_ID, screening.id)).reviewStatus,
    "reviewed",
  );

  // 2. Admin adds 'revision_requested' -> revision_requested wins over reviewed!
  const adminReview = await harness.reviews.createOrUpdate(
    ADMIN_ID,
    screening.id,
    {
      feedback: "Mohon lengkapi catatan frekuensi makan harian.",
      riskFactorFeedback: "",
      recommendation: "Konfirmasi kembali ke pengasuh.",
      followUpQuestions: "",
      status: "revision_requested",
    },
  );
  assert.equal(
    (await harness.screenings.getById(ADMIN_ID, screening.id)).reviewStatus,
    "revision_requested",
  );

  // 3. Admin deletes their revision_requested review -> status syncs back to 'reviewed' (from Dosen's review)
  await harness.reviews.delete(ADMIN_ID, adminReview.id);
  assert.equal(
    (await harness.screenings.getById(ADMIN_ID, screening.id)).reviewStatus,
    "reviewed",
  );

  // 4. Dosen updates their review to 'pending' -> status syncs back to 'pending'
  await harness.reviews.createOrUpdate(DOSEN_ID, screening.id, {
    feedback: "Menunggu kelengkapan tindak lanjut.",
    riskFactorFeedback: "",
    recommendation: "",
    followUpQuestions: "",
    status: "pending",
  });
  assert.equal(
    (await harness.screenings.getById(ADMIN_ID, screening.id)).reviewStatus,
    "pending",
  );
});

test("AIService persists conversations and simulated assistant replies with 3-role read scoping", async () => {
  const harness = buildTestHarness();

  const child = await harness.children.create(ASSIGNED_MHS_ID, {
    childCode: "ANK-26-030",
    name: "Anak AI",
    birthDate: "2024-05-10",
    gender: "female",
  });
  const screening = await harness.screenings.create(ASSIGNED_MHS_ID, {
    ...sampleScreeningPayload,
    childId: child.id,
    studentId: ASSIGNED_MHS_ID,
  });

  const started = await harness.ai.startConversation(
    ASSIGNED_MHS_ID,
    screening.id,
    { title: "Percakapan baru" },
  );
  assert.equal(started.ownerId, ASSIGNED_MHS_ID);

  const exchange = await harness.ai.sendSimulatedMessage(
    ASSIGNED_MHS_ID,
    started.id,
    "Bagaimana catatan pola makan anak pada pemeriksaan ini?",
  );
  assert.equal(exchange.userMessage.role, "user");
  assert.equal(exchange.assistantMessage.role, "assistant");
  assert.ok(exchange.assistantMessage.content.includes("ANK-26-030"));
  assert.equal(
    exchange.conversation.title,
    "Bagaimana catatan pola makan anak pada pemeriksaa...",
  );

  // Assigned Dosen and Admin can read messages; unassigned Dosen and other Mahasiswa cannot
  const dosenMessages = await harness.ai.listMessages(DOSEN_ID, started.id);
  assert.equal(dosenMessages.total, 2);

  const adminMessages = await harness.ai.listMessages(ADMIN_ID, started.id);
  assert.equal(adminMessages.total, 2);

  await assert.rejects(
    () => harness.ai.listMessages(OTHER_DOSEN_ID, started.id),
    ForbiddenError,
  );
  await assert.rejects(
    () => harness.ai.listMessages(OTHER_MHS_ID, started.id),
    ForbiddenError,
  );
});
