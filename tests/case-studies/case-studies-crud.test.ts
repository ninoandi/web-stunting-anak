import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { buildInitialSeedData } from "../../lib/db/seed-data";
import { resolveCaseStudySlug } from "../../lib/migrations/identity-mapping";
import { caseStudies as mockCaseStudies } from "../../lib/mock-data/case-studies";
import type {
  CaseStudyFilters,
  CaseStudyRepository,
  CaseStudyUpdate,
  LecturerStudentAssignmentRepository,
  ManagedUserRecord,
  NewCaseStudy,
  NewStudentCaseAnalysis,
  NewUserRecord,
  PageRequest,
  PageResult,
  StudentCaseAnalysisFilters,
  UserAuthRecord,
  UserListFilters,
  UserRecord,
  UserRecordUpdate,
  UserRepository,
  UserRoleSummary,
} from "../../lib/repositories/contracts";
import { CaseStudiesService } from "../../lib/services/case-studies.service";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "../../lib/services/errors";
import type {
  DatabaseCaseStudy,
  DatabaseStudentCaseAnalysis,
} from "../../types/database";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";
import type { UserRole } from "../../types/user";

const ADMIN_ID = databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b");
const DOSEN_ID = databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48");
const OTHER_DOSEN_ID = databaseUuid("11111111-2222-4333-8444-555555555555");
const ASSIGNED_MHS_ID = databaseUuid("f81b1d13-ccbe-5d15-ad5c-9ae3be311ff6");
const UNASSIGNED_MHS_ID = databaseUuid("22222222-3333-4444-8555-666666666666");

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
      id: UNASSIGNED_MHS_ID,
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
  async findAuthByEmail(_email: string): Promise<UserAuthRecord | undefined> {
    void _email;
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
    void _filters;
    return { items: [], total: 0, limit: page.limit, offset: page.offset };
  }
  async countByRole(): Promise<UserRoleSummary> {
    return { total: 5, admin: 1, dosen: 2, mahasiswa: 2 };
  }
  async create(_input: NewUserRecord): Promise<ManagedUserRecord> {
    void _input;
    throw new Error("Unused");
  }
  async update(_id: DatabaseUuid, _input: UserRecordUpdate): Promise<ManagedUserRecord | undefined> {
    void _id;
    void _input;
    return undefined;
  }
  async delete(_id: DatabaseUuid): Promise<boolean> {
    void _id;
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

class InMemoryCaseStudyRepository implements CaseStudyRepository {
  readonly studies = new Map<DatabaseUuid, DatabaseCaseStudy>();
  readonly analyses = new Map<DatabaseUuid, DatabaseStudentCaseAnalysis>();

  async findById(id: DatabaseUuid) {
    return this.studies.get(id);
  }
  async findBySlug(slug: string) {
    return [...this.studies.values()].find((s) => s.slug === slug);
  }
  async listCategories(status?: DatabaseCaseStudy["status"]) {
    return [
      ...new Set(
        [...this.studies.values()]
          .filter((s) => !status || s.status === status)
          .map((s) => s.category),
      ),
    ].sort();
  }
  async list(filters: CaseStudyFilters, page: PageRequest) {
    const items = [...this.studies.values()].filter((s) => {
      if (filters.status && s.status !== filters.status) return false;
      if (filters.category && s.category !== filters.category) return false;
      if (filters.difficulty && s.difficulty !== filters.difficulty) return false;
      if (filters.authorId && s.authorId !== filters.authorId) return false;
      if (
        filters.search &&
        !s.title.toLowerCase().includes(filters.search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async create(input: NewCaseStudy) {
    const id = databaseUuid(randomUUID());
    const now = new Date("2026-12-25T00:00:00.000Z");
    const row: DatabaseCaseStudy = {
      ...input,
      id,
      authorId: input.authorId ?? null,
      authorName: input.authorName ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.studies.set(id, row);
    return row;
  }
  async update(id: DatabaseUuid, input: CaseStudyUpdate) {
    const existing = this.studies.get(id);
    if (!existing) return undefined;
    const updated: DatabaseCaseStudy = {
      ...existing,
      ...input,
      updatedAt: new Date("2026-12-25T01:00:00.000Z"),
    };
    this.studies.set(id, updated);
    return updated;
  }
  async delete(id: DatabaseUuid) {
    return this.studies.delete(id);
  }
  async findAnalysisById(id: DatabaseUuid) {
    return this.analyses.get(id);
  }
  async findAnalysisByStudentAndCase(
    studentId: DatabaseUuid,
    caseStudyId: DatabaseUuid,
  ) {
    return [...this.analyses.values()].find(
      (a) => a.studentId === studentId && a.caseStudyId === caseStudyId,
    );
  }
  async listAnalysesByCase(
    caseStudyId: DatabaseUuid,
    filters: StudentCaseAnalysisFilters,
    page: PageRequest,
  ) {
    if (filters.studentIds && filters.studentIds.length === 0) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }
    const items = [...this.analyses.values()].filter((a) => {
      if (a.caseStudyId !== caseStudyId) return false;
      if (filters.studentId && a.studentId !== filters.studentId) return false;
      if (filters.studentIds && !filters.studentIds.includes(a.studentId))
        return false;
      return true;
    });
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async listAnalysesByStudent(studentId: DatabaseUuid, page: PageRequest) {
    const items = [...this.analyses.values()].filter(
      (a) => a.studentId === studentId,
    );
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async createOrUpdateAnalysis(input: NewStudentCaseAnalysis) {
    const existing = await this.findAnalysisByStudentAndCase(
      input.studentId,
      input.caseStudyId,
    );
    const now = new Date("2026-12-25T02:00:00.000Z");
    if (existing) {
      const updated: DatabaseStudentCaseAnalysis = {
        ...existing,
        answers: input.answers,
        reflection: input.reflection,
        status: input.status,
        updatedAt: now,
      };
      this.analyses.set(existing.id, updated);
      return updated;
    }
    const id = databaseUuid(randomUUID());
    const created: DatabaseStudentCaseAnalysis = {
      id,
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    this.analyses.set(id, created);
    return created;
  }
  async hasAnalyses(caseStudyId: DatabaseUuid) {
    return [...this.analyses.values()].some(
      (a) => a.caseStudyId === caseStudyId,
    );
  }
}

const samplePayload = {
  title: "Pendampingan Gizi & Posyandu!",
  description: "Deskripsi singkat kasus posyandu.",
  category: "Pertumbuhan Anak",
  difficulty: "Pemula" as const,
  publishedAt: "2026-12-25",
  estimatedDuration: 20,
  background: "Latar belakang kegiatan posyandu desa.",
  caseDescription: "Kondisi keluarga yang memerlukan pemantauan rutin.",
  supportingData: ["Buku KIA belum lengkap"],
  riskFactors: ["Jarak rumah cukup jauh"],
  analysisQuestions: [
    "Data tambahan apa yang diperlukan?",
    "Bagaimana langkah komunikasi dengan pengasuh?",
  ],
  discussion: "Pembahasan kasus secara empatik.",
  recommendations: ["Jadwalkan kunjungan rutin"],
  references: ["Buku KIA Kemenkes RI"],
};

test("CaseStudiesService creates published case studies with unique auto-slugs and enforces dosen ownership", async () => {
  const repo = new InMemoryCaseStudyRepository();
  const service = new CaseStudiesService(
    repo,
    new StubUsersRepository(),
    new StubAssignmentsRepository(),
  );

  // Mahasiswa cannot create
  await assert.rejects(
    () => service.createPublishedCaseStudy(ASSIGNED_MHS_ID, samplePayload),
    ForbiddenError,
  );

  const first = await service.createPublishedCaseStudy(DOSEN_ID, samplePayload);
  assert.equal(first.slug, "pendampingan-gizi-posyandu");
  assert.equal(first.status, "published");
  assert.equal(first.authorId, DOSEN_ID);
  assert.equal(first.authorName, "Siti Rahmawati, M.Kes.");

  const second = await service.createPublishedCaseStudy(ADMIN_ID, samplePayload);
  assert.equal(second.slug, "pendampingan-gizi-posyandu-2");
  assert.equal(second.authorId, ADMIN_ID);

  // Other dosen cannot update or delete Siti's case study
  await assert.rejects(
    () =>
      service.update(OTHER_DOSEN_ID, first.id, {
        title: "Perubahan Tidak Sah",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () => service.delete(OTHER_DOSEN_ID, first.id),
    ForbiddenError,
  );

  // Admin CAN update Siti's case study
  const updatedByAdmin = await service.update(ADMIN_ID, first.id, {
    title: "Pendampingan Gizi Posyandu Terbarui",
  });
  assert.equal(updatedByAdmin.title, "Pendampingan Gizi Posyandu Terbarui");
});

test("Student analysis submission upserts 1 row per (caseStudyId, studentId), scopes visibility for dosen/admin, and blocks deleting analyzed cases", async () => {
  const repo = new InMemoryCaseStudyRepository();
  const service = new CaseStudiesService(
    repo,
    new StubUsersRepository(),
    new StubAssignmentsRepository(),
  );

  const study = await service.createPublishedCaseStudy(DOSEN_ID, samplePayload);

  // Reject incomplete answers
  await assert.rejects(
    () =>
      service.submitMyAnalysis(ASSIGNED_MHS_ID, study.id, {
        answers: { "Data tambahan apa yang diperlukan?": "Riwayat berat badan" },
        reflection: "Refleksi singkat.",
      }),
    ValidationError,
  );

  // Assigned student submits complete analysis
  const saved1 = await service.submitMyAnalysis(ASSIGNED_MHS_ID, study.id, {
    answers: {
      "Data tambahan apa yang diperlukan?": "Riwayat penimbangan 3 bulan",
      "Bagaimana langkah komunikasi dengan pengasuh?": "Dialog terbuka tanpa menyalahkan",
    },
    reflection: "Komunikasi empatik sangat membantu pengasuh.",
  });

  // Submitting a second time updates the exact same record in place
  const saved2 = await service.submitMyAnalysis(ASSIGNED_MHS_ID, study.id, {
    answers: {
      "Data tambahan apa yang diperlukan?": "Riwayat penimbangan 6 bulan terakhir",
      "Bagaimana langkah komunikasi dengan pengasuh?": "Dialog terbuka dan jadwal bersama",
    },
    reflection: "Refleksi diperbarui setelah diskusi.",
  });
  assert.equal(saved2.id, saved1.id);
  assert.equal(saved2.reflection, "Refleksi diperbarui setelah diskusi.");

  // Unassigned student also submits
  await service.submitMyAnalysis(UNASSIGNED_MHS_ID, study.id, {
    answers: {
      "Data tambahan apa yang diperlukan?": "Catatan imunisasi dan KMS",
      "Bagaimana langkah komunikasi dengan pengasuh?": "Pendekatan keluarga",
    },
    reflection: "Pentingnya kelengkapan buku KIA.",
  });

  // Mahasiswa reads back own analysis
  const own = await service.getMyAnalysisForCase(ASSIGNED_MHS_ID, study.id);
  assert.ok(own);
  assert.equal(own.id, saved1.id);

  // Dosen sees ONLY their assigned student (Serenity), NOT unassigned Raka
  const dosenView = await service.listEnrichedAnalysesByCase(
    DOSEN_ID,
    study.id,
  );
  assert.equal(dosenView.total, 1);
  assert.equal(dosenView.items[0]?.studentName, "Serenity");
  assert.equal(dosenView.items[0]?.studentEmail, "mahasiswa@example.com");

  // Admin sees ALL 2 student submissions
  const adminView = await service.listEnrichedAnalysesByCase(
    ADMIN_ID,
    study.id,
  );
  assert.equal(adminView.total, 2);

  // Deleting a case study that already has student analyses throws ConflictError
  await assert.rejects(() => service.delete(ADMIN_ID, study.id), ConflictError);
});

test("buildInitialSeedData includes all 10 initial case studies with stable identity-mapping UUIDs", async () => {
  const seed = await buildInitialSeedData();
  assert.equal(seed.caseStudies.length, mockCaseStudies.length);

  for (const mockItem of mockCaseStudies) {
    const resolution = resolveCaseStudySlug(mockItem.slug);
    assert.equal(resolution.status, "mapped");
    if (resolution.status === "mapped") {
      const seeded = seed.caseStudies.find((row) => row.slug === mockItem.slug);
      assert.ok(seeded, `Expected seeded case study for slug ${mockItem.slug}`);
      assert.equal(seeded.id, resolution.databaseId);
      assert.equal(seeded.status, "published");
    }
  }
});
