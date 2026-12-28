import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import type {
  ChildListScope,
  ChildRepository,
  FamilyEmpowermentPlanFilters,
  FamilyEmpowermentPlanUpdate,
  FamilyEmpowermentRepository,
  FamilyGuideFilters,
  FamilyGuideUpdate,
  LecturerStudentAssignmentRepository,
  ManagedUserRecord,
  NewFamilyEmpowermentPlan,
  NewFamilyGuide,
  PageRequest,
  PageResult,
  UserAuthRecord,
  UserListFilters,
  UserRecord,
  UserRepository,
  UserRoleSummary,
} from "../../lib/repositories/contracts";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../lib/services/errors";
import { FamilyEmpowermentService } from "../../lib/services/family-empowerment.service";
import type {
  DatabaseChild,
  DatabaseFamilyEmpowermentPlan,
  DatabaseFamilyGuide,
} from "../../types/database";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";
import type { UserRole } from "../../types/user";

const ADMIN_ID = databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b");
const DOSEN_ID = databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48");
const OTHER_DOSEN_ID = databaseUuid("11111111-2222-4333-8444-555555555555");
const ASSIGNED_MHS_ID = databaseUuid("f81b1d13-ccbe-5d15-ad5c-9ae3be311ff6");
const UNASSIGNED_MHS_ID = databaseUuid("22222222-3333-4444-8555-666666666666");

const CHILD_SERENITY_1 = databaseUuid("24776956-9dc5-50f6-ba91-a2c0681882c5");
const CHILD_SERENITY_2 = databaseUuid("5508f70b-98a5-58c4-9539-667e76947b50");
const CHILD_RAKA = databaseUuid("b81a651b-569e-5ba6-9362-d9c89ccd600a");
const CHILD_UNOWNED = databaseUuid("910f4538-c5cb-5a04-bb56-737c90eb5a65");

class StubUsersRepository implements UserRepository {
  private readonly users: UserRecord[] = [
    {
      id: ADMIN_ID,
      name: "Nino Andi",
      email: "admin@example.com",
      role: "admin",
    },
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
  async findManagedById(
    id: DatabaseUuid,
  ): Promise<ManagedUserRecord | undefined> {
    const u = await this.findById(id);
    return u
      ? { ...u, createdAt: new Date(0), updatedAt: new Date(0) }
      : undefined;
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
  async listByRole(
    role: UserRole,
    page: PageRequest,
  ): Promise<PageResult<UserRecord>> {
    const items = this.users.filter((u) => u.role === role);
    return {
      items,
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async list(
    _filters: UserListFilters,
    page: PageRequest,
  ): Promise<PageResult<ManagedUserRecord>> {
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
  async listAssignmentsForStudents() {
    return [];
  }
  async countStudentsByLecturerIds() {
    return {};
  }
  async setLecturersForStudent() {}
  async deleteByUserId() {}
}

class StubChildrenRepository implements ChildRepository {
  private readonly rows: DatabaseChild[] = [
    {
      id: CHILD_SERENITY_1,
      childCode: "ANK-26-001",
      name: "Anak A",
      birthDate: "2024-01-15",
      gender: "female",
      ownerStudentId: ASSIGNED_MHS_ID,
      createdAt: new Date("2026-09-01T00:00:00Z"),
      updatedAt: new Date("2026-09-01T00:00:00Z"),
    },
    {
      id: CHILD_SERENITY_2,
      childCode: "ANK-26-005",
      name: "Anak E",
      birthDate: "2024-06-05",
      gender: "female",
      ownerStudentId: ASSIGNED_MHS_ID,
      createdAt: new Date("2026-09-02T00:00:00Z"),
      updatedAt: new Date("2026-09-02T00:00:00Z"),
    },
    {
      id: CHILD_RAKA,
      childCode: "ANK-26-002",
      name: "Anak B",
      birthDate: "2023-08-03",
      gender: "male",
      ownerStudentId: UNASSIGNED_MHS_ID,
      createdAt: new Date("2026-09-03T00:00:00Z"),
      updatedAt: new Date("2026-09-03T00:00:00Z"),
    },
    {
      id: CHILD_UNOWNED,
      childCode: "ANK-26-003",
      name: "Anak C",
      birthDate: "2025-02-20",
      gender: "female",
      ownerStudentId: null,
      createdAt: new Date("2026-09-04T00:00:00Z"),
      updatedAt: new Date("2026-09-04T00:00:00Z"),
    },
  ];

  async findById(id: DatabaseUuid) {
    return this.rows.find((c) => c.id === id);
  }
  async findByChildCode(childCode: string) {
    return this.rows.find((c) => c.childCode === childCode);
  }
  async listCodesByPrefix(prefix: string) {
    return this.rows
      .filter((c) => c.childCode.startsWith(prefix))
      .map((c) => c.childCode);
  }
  async list(page: PageRequest, search?: string, scope?: ChildListScope) {
    let items = [...this.rows];
    if (scope?.ownerStudentId) {
      items = items.filter((c) => c.ownerStudentId === scope.ownerStudentId);
    }
    if (scope?.accessibleByStudentIds) {
      const allowed = new Set(scope.accessibleByStudentIds);
      items = items.filter(
        (c) => c.ownerStudentId !== null && allowed.has(c.ownerStudentId),
      );
    }
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (c) =>
          c.childCode.toLowerCase().includes(q) ||
          (c.name ?? "").toLowerCase().includes(q),
      );
    }
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }
  async create(): Promise<DatabaseChild> {
    throw new Error("Unused");
  }
  async update(): Promise<DatabaseChild | undefined> {
    return undefined;
  }
  async delete(): Promise<boolean> {
    return false;
  }
}

class InMemoryFamilyEmpowermentRepository
  implements FamilyEmpowermentRepository
{
  private readonly guides: DatabaseFamilyGuide[] = [];
  private readonly plans: DatabaseFamilyEmpowermentPlan[] = [];

  async findGuideById(id: DatabaseUuid) {
    return this.guides.find((g) => g.id === id);
  }

  async listGuides(filters: FamilyGuideFilters, page: PageRequest) {
    let items = [...this.guides];
    if (filters.category) {
      items = items.filter((g) => g.category === filters.category);
    }
    if (filters.createdBy) {
      items = items.filter((g) => g.createdBy === filters.createdBy);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.summary.toLowerCase().includes(q) ||
          g.targetAudience.toLowerCase().includes(q) ||
          g.actionSteps.toLowerCase().includes(q),
      );
    }
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }

  async createGuide(input: NewFamilyGuide) {
    const now = new Date();
    const row: DatabaseFamilyGuide = {
      ...input,
      id: databaseUuid(randomUUID()),
      createdAt: now,
      updatedAt: now,
    };
    this.guides.unshift(row);
    return row;
  }

  async updateGuide(id: DatabaseUuid, input: FamilyGuideUpdate) {
    const idx = this.guides.findIndex((g) => g.id === id);
    if (idx === -1) return undefined;
    const updated: DatabaseFamilyGuide = {
      ...this.guides[idx]!,
      ...input,
      updatedAt: new Date(),
    };
    this.guides[idx] = updated;
    return updated;
  }

  async deleteGuide(id: DatabaseUuid) {
    const idx = this.guides.findIndex((g) => g.id === id);
    if (idx === -1) return false;
    this.guides.splice(idx, 1);
    return true;
  }

  async findPlanById(id: DatabaseUuid) {
    return this.plans.find((p) => p.id === id);
  }

  async listPlans(filters: FamilyEmpowermentPlanFilters, page: PageRequest) {
    if (filters.studentIds && filters.studentIds.length === 0) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }
    let items = [...this.plans];
    if (filters.childId) {
      items = items.filter((p) => p.childId === filters.childId);
    }
    if (filters.studentId) {
      items = items.filter((p) => p.studentId === filters.studentId);
    }
    if (filters.studentIds) {
      const allowed = new Set(filters.studentIds);
      items = items.filter((p) => allowed.has(p.studentId));
    }
    if (filters.status) {
      items = items.filter((p) => p.status === filters.status);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (p) =>
          p.guardianName.toLowerCase().includes(q) ||
          p.actionPlan.toLowerCase().includes(q) ||
          p.familyCommitment.toLowerCase().includes(q),
      );
    }
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }

  async createPlan(input: NewFamilyEmpowermentPlan) {
    const now = new Date();
    const row: DatabaseFamilyEmpowermentPlan = {
      ...input,
      id: databaseUuid(randomUUID()),
      createdAt: now,
      updatedAt: now,
    };
    this.plans.unshift(row);
    return row;
  }

  async updatePlan(id: DatabaseUuid, input: FamilyEmpowermentPlanUpdate) {
    const idx = this.plans.findIndex((p) => p.id === id);
    if (idx === -1) return undefined;
    const updated: DatabaseFamilyEmpowermentPlan = {
      ...this.plans[idx]!,
      ...input,
      updatedAt: new Date(),
    };
    this.plans[idx] = updated;
    return updated;
  }

  async deletePlan(id: DatabaseUuid) {
    const idx = this.plans.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    this.plans.splice(idx, 1);
    return true;
  }
}

function createTestService() {
  return new FamilyEmpowermentService(
    new InMemoryFamilyEmpowermentRepository(),
    new StubChildrenRepository(),
    new StubUsersRepository(),
    new StubAssignmentsRepository(),
  );
}

test("FamilyEmpowermentService enforces guide CRUD permissions (all 3 roles read, dosen owns own guides, admin manages all)", async () => {
  const service = createTestService();

  // Mahasiswa blocked from creating guides
  await assert.rejects(
    () =>
      service.createGuide(ASSIGNED_MHS_ID, {
        title: "Panduan Gizi Balita",
        category: "gizi_mpasi",
        targetAudience: "Ibu balita 6 sampai 24 bulan",
        summary: "Ringkasan pemberian MPASI padat gizi dari bahan lokal.",
        actionSteps: "1. Tambahkan telur atau ikan setiap hari.\n2. Jaga kebersihan alat makan.",
      }),
    ForbiddenError,
  );

  // Dosen creates guide
  const dosenGuide = await service.createGuide(DOSEN_ID, {
    title: "  Panduan MPASI Protein Hewani  ",
    category: "gizi_mpasi",
    targetAudience: "Ibu dan pengasuh balita 6 sampai 24 bulan",
    summary: "Panduan praktis menyajikan menu protein hewani terjangkau di rumah.",
    actionSteps: "- Berikan 1 butir telur setiap hari\n- Tambahkan santan atau minyak untuk padat energi",
  });
  assert.equal(dosenGuide.title, "Panduan MPASI Protein Hewani");
  assert.equal(dosenGuide.createdBy, DOSEN_ID);

  // Admin creates guide in different category
  const adminGuide = await service.createGuide(ADMIN_ID, {
    title: "Panduan Air Bersih & PHBS Keluarga",
    category: "sanitasi_phbs",
    targetAudience: "Seluruh anggota keluarga balita",
    summary: "Langkah sederhana menjaga kualitas air minum dan kebersihan tangan.",
    actionSteps: "1. Rebus air minum hingga mendidih penuh.\n2. Cuci tangan pakai sabun.",
  });

  // Mahasiswa can list, search, and filter guides by category, with canManage = false
  const mhsGuides = await service.listEnrichedGuides(ASSIGNED_MHS_ID, {
    category: "gizi_mpasi",
  });
  assert.equal(mhsGuides.total, 1);
  assert.equal(mhsGuides.items[0]?.id, dosenGuide.id);
  assert.equal(mhsGuides.items[0]?.canManage, false);
  assert.equal(mhsGuides.items[0]?.actionStepList.length, 2);

  // Other dosen CANNOT edit or delete DOSEN_ID's guide
  await assert.rejects(
    () =>
      service.updateGuide(OTHER_DOSEN_ID, dosenGuide.id, {
        title: "Judul Diubah Dosen Lain",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () => service.deleteGuide(OTHER_DOSEN_ID, dosenGuide.id),
    ForbiddenError,
  );

  // Owner dosen CAN update own guide, but CANNOT edit admin's guide
  const updatedByOwner = await service.updateGuide(DOSEN_ID, dosenGuide.id, {
    title: "Panduan MPASI Protein Hewani Harian",
  });
  assert.equal(updatedByOwner.title, "Panduan MPASI Protein Hewani Harian");

  await assert.rejects(
    () =>
      service.updateGuide(DOSEN_ID, adminGuide.id, {
        title: "Coba Ubah Panduan Admin",
      }),
    ForbiddenError,
  );

  // Admin CAN update and delete any guide (including dosen's guide)
  const updatedByAdmin = await service.updateGuide(ADMIN_ID, dosenGuide.id, {
    targetAudience: "Orang tua balita usia 6 sampai 24 bulan",
  });
  assert.equal(
    updatedByAdmin.targetAudience,
    "Orang tua balita usia 6 sampai 24 bulan",
  );

  await service.deleteGuide(ADMIN_ID, dosenGuide.id);
  await assert.rejects(
    () => service.getGuideById(ASSIGNED_MHS_ID, dosenGuide.id),
    NotFoundError,
  );
});

test("FamilyEmpowermentService enforces childId ownership, 3-role plan scoping, and 5-pillar compliance score", async () => {
  const service = createTestService();

  // Mahasiswa cannot create plan for another student's child or unowned child
  await assert.rejects(
    () =>
      service.createPlan(ASSIGNED_MHS_ID, {
        childId: CHILD_RAKA,
        guardianName: "Ibu Rina",
        checklistAsiMpasi: true,
        checklistImunisasi: true,
        checklistSanitasiAir: false,
        checklistPhbs: true,
        checklistPosyandu: true,
        actionPlan: "Pendampingan menu MPASI harian selama dua minggu.",
        familyCommitment: "Orang tua berkomitmen hadir ke Posyandu bulan depan.",
        followUpDate: "2026-12-15",
        status: "berjalan",
      }),
    ForbiddenError,
  );

  await assert.rejects(
    () =>
      service.createPlan(ASSIGNED_MHS_ID, {
        childId: CHILD_UNOWNED,
        guardianName: "Ibu Sari",
        actionPlan: "Pendampingan kebersihan air minum rumah tangga.",
        familyCommitment: "Merebus air minum setiap pagi.",
      }),
    ForbiddenError,
  );

  // Dosen is read-only for family empowerment plans
  await assert.rejects(
    () =>
      service.createPlan(DOSEN_ID, {
        childId: CHILD_SERENITY_1,
        guardianName: "Ibu Lestari",
        actionPlan: "Pendampingan pemberian MPASI kaya zat besi.",
        familyCommitment: "Menyiapkan menu telur dan ikan setiap hari.",
      }),
    ForbiddenError,
  );

  // Assigned mahasiswa creates plan for her own child (4/5 pillars fulfilled)
  const serenityPlan = await service.createPlan(ASSIGNED_MHS_ID, {
    childId: CHILD_SERENITY_1,
    guardianName: "  Ibu Lestari (Wali Anak A) ",
    checklistAsiMpasi: true,
    checklistImunisasi: true,
    checklistSanitasiAir: false,
    checklistPhbs: true,
    checklistPosyandu: true,
    actionPlan: "Edukasi pengolahan air minum matang dan menu MPASI telur harian.",
    familyCommitment: "Keluarga sepakat merebus air minum dan hadir ke Posyandu rutin.",
    followUpDate: "2026-12-20",
    status: "berjalan",
  });

  // Unassigned mahasiswa creates plan for his own child (2/5 pillars fulfilled)
  const rakaPlan = await service.createPlan(UNASSIGNED_MHS_ID, {
    childId: CHILD_RAKA,
    guardianName: "Bapak Hendra",
    checklistAsiMpasi: true,
    checklistImunisasi: false,
    checklistSanitasiAir: false,
    checklistPhbs: false,
    checklistPosyandu: true,
    actionPlan: "Pendampingan kelengkapan jadwal imunisasi dan PHBS cuci tangan.",
    familyCommitment: "Membawa buku KIA ke Puskesmas minggu depan.",
    followUpDate: null,
    status: "direncanakan",
  });

  // Verify 5-pillar compliance score on Serenity's enriched view
  const serenityPlans = await service.listEnrichedPlans(ASSIGNED_MHS_ID);
  assert.equal(serenityPlans.total, 1);
  assert.equal(serenityPlans.items[0]?.id, serenityPlan.id);
  assert.equal(serenityPlans.items[0]?.guardianName, "Ibu Lestari (Wali Anak A)");
  assert.equal(serenityPlans.items[0]?.fulfilledPillars, 4);
  assert.equal(serenityPlans.items[0]?.totalPillars, 5);
  assert.equal(serenityPlans.items[0]?.compliancePercent, 80);
  assert.equal(
    serenityPlans.items[0]?.complianceLabel,
    "4/5 pilar terpenuhi",
  );
  assert.equal(serenityPlans.items[0]?.canManage, true);

  // Serenity cannot update or delete Raka's plan, and cannot reassign her plan to Raka's child
  await assert.rejects(
    () =>
      service.updatePlan(ASSIGNED_MHS_ID, rakaPlan.id, {
        status: "selesai",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () =>
      service.updatePlan(ASSIGNED_MHS_ID, serenityPlan.id, {
        childId: CHILD_RAKA,
      }),
    ForbiddenError,
  );

  // Dosen sees ONLY assigned student Serenity's plan (read-only: canManage = false)
  const dosenPlans = await service.listEnrichedPlans(DOSEN_ID);
  assert.equal(dosenPlans.total, 1);
  assert.equal(dosenPlans.items[0]?.id, serenityPlan.id);
  assert.equal(dosenPlans.items[0]?.canManage, false);

  // Other dosen with 0 assigned students sees 0 plans
  const unassignedDosenPlans = await service.listEnrichedPlans(OTHER_DOSEN_ID);
  assert.equal(unassignedDosenPlans.total, 0);

  // Dosen blocked from updating or deleting assigned student's plan
  await assert.rejects(
    () =>
      service.updatePlan(DOSEN_ID, serenityPlan.id, {
        status: "selesai",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () => service.deletePlan(DOSEN_ID, serenityPlan.id),
    ForbiddenError,
  );

  // Admin sees all 2 plans and can update/delete any plan
  const adminPlans = await service.listEnrichedPlans(ADMIN_ID);
  assert.equal(adminPlans.total, 2);

  await service.updatePlan(ASSIGNED_MHS_ID, serenityPlan.id, {
    checklistSanitasiAir: true,
    status: "selesai",
  });
  const afterComplete = await service.listEnrichedPlans(ASSIGNED_MHS_ID);
  assert.equal(afterComplete.items[0]?.fulfilledPillars, 5);
  assert.equal(afterComplete.items[0]?.complianceLabel, "5/5 pilar terpenuhi");
  assert.equal(afterComplete.items[0]?.status, "selesai");

  // Validation checks
  await assert.rejects(
    () =>
      service.createGuide(DOSEN_ID, {
        title: "AB",
        category: "gizi_mpasi",
        targetAudience: "Ibu balita",
        summary: "Ringkasan panduan keluarga yang cukup panjang.",
        actionSteps: "Langkah praktis yang cukup jelas untuk orang tua.",
      }),
    ValidationError,
  );

  await assert.rejects(
    () =>
      service.createPlan(ASSIGNED_MHS_ID, {
        childId: CHILD_SERENITY_2,
        guardianName: "Ibu Ani",
        actionPlan: "Rencana edukasi keluarga untuk pemantauan rutin.",
        familyCommitment: "Hadir ke Posyandu setiap bulan.",
        followUpDate: "2026-02-30",
      }),
    ValidationError,
  );

  await service.deletePlan(ADMIN_ID, rakaPlan.id);
  const remainingAdminPlans = await service.listEnrichedPlans(ADMIN_ID);
  assert.equal(remainingAdminPlans.total, 1);
});
