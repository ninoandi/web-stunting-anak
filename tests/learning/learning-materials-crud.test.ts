import assert from "node:assert/strict";
import { access, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { buildInitialSeedData } from "../../lib/db/seed-data";
import { resolveMaterialSlug } from "../../lib/migrations/identity-mapping";
import { learningMaterials as mockMaterials } from "../../lib/mock-data/materials";
import type {
  LearningMaterialFilters,
  LearningMaterialRepository,
  LearningMaterialSummary,
  LearningMaterialUpdate,
  ManagedUserRecord,
  NewLearningMaterial,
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
import { ForbiddenError } from "../../lib/services/errors";
import { LearningMaterialsService } from "../../lib/services/learning-materials.service";
import {
  extractStoredPdfKey,
  resolveStoredMaterialPdfPath,
} from "../../lib/storage/learning-material-files";
import type { DatabaseLearningMaterial } from "../../types/database";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";
import type { UserRole } from "../../types/user";

const ADMIN_ID = databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b");
const DOSEN_ID = databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48");
const OTHER_DOSEN_ID = databaseUuid("11111111-2222-4333-8444-555555555555");
const MAHASISWA_ID = databaseUuid("f81b1d13-ccbe-5d15-ad5c-9ae3be311ff6");

class StubUsersRepo implements UserRepository {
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
      id: MAHASISWA_ID,
      name: "Serenity",
      email: "mahasiswa@example.com",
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
    return { total: 4, admin: 1, dosen: 2, mahasiswa: 1 };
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

class InMemoryLearningMaterialRepository implements LearningMaterialRepository {
  readonly rows = new Map<DatabaseUuid, DatabaseLearningMaterial>();

  async findById(id: DatabaseUuid) {
    return this.rows.get(id);
  }

  async findBySlug(slug: string) {
    return [...this.rows.values()].find((item) => item.slug === slug);
  }

  async list(filters: LearningMaterialFilters, page: PageRequest) {
    const items = [...this.rows.values()].filter((item) => {
      if (filters.category && item.category !== filters.category) return false;
      if (filters.documentType && item.documentType !== filters.documentType)
        return false;
      if (filters.authorId && item.authorId !== filters.authorId) return false;
      if (
        filters.search &&
        !item.title.toLowerCase().includes(filters.search.toLowerCase())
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

  async listCategories() {
    return [...new Set([...this.rows.values()].map((r) => r.category))].sort();
  }

  async getSummary(): Promise<LearningMaterialSummary> {
    const all = [...this.rows.values()];
    return {
      totalMaterials: all.length,
      documents: all.filter((r) => Boolean(r.fileUrl)).length,
      categories: new Set(all.map((r) => r.category)).size,
    };
  }

  async create(input: NewLearningMaterial & { id?: DatabaseUuid }) {
    const id = input.id ?? databaseUuid(randomUUID());
    const now = new Date("2026-12-25T00:00:00.000Z");
    const row: DatabaseLearningMaterial = {
      id,
      slug: input.slug,
      title: input.title,
      description: input.description,
      fullDescription: input.fullDescription,
      category: input.category,
      authorId: input.authorId ?? null,
      authorName: input.authorName ?? null,
      publishedAt: input.publishedAt,
      readingDuration: input.readingDuration,
      summary: input.summary,
      documentType: input.documentType,
      fileName: input.fileName ?? null,
      fileSize: input.fileSize ?? null,
      fileUrl: input.fileUrl ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.rows.set(id, row);
    return row;
  }

  async update(id: DatabaseUuid, input: LearningMaterialUpdate) {
    const existing = this.rows.get(id);
    if (!existing) return undefined;
    const updated: DatabaseLearningMaterial = {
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

function makePdf(name: string): File {
  return new File(
    [Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n", "ascii")],
    name,
    { type: "application/pdf" },
  );
}

test("LearningMaterialsService auto-generates unique slugs, sets authorId from actor, and cleans up PDF files on replace/remove/delete", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "stuntedu-mat-crud-"));
  const materialsRepo = new InMemoryLearningMaterialRepository();
  const usersRepo = new StubUsersRepo();
  const service = new LearningMaterialsService(materialsRepo, usersRepo);

  try {
    // Mahasiswa cannot create
    await assert.rejects(
      () =>
        service.createMaterialWithPdf(
          MAHASISWA_ID,
          {
            title: "Materi Terlarang",
            description: "Deskripsi singkat",
            fullDescription: "Deskripsi lengkap",
            category: "Dasar Stunting",
            publishedAt: "2026-12-25",
            readingDuration: 10,
            summary: ["Poin satu"],
            file: null,
          },
          { storageBaseDir: tempDir },
        ),
      ForbiddenError,
    );

    // Dosen creates material with PDF -> slug "panduan-gizi-anak", PDF stored on disk
    const first = await service.createMaterialWithPdf(
      DOSEN_ID,
      {
        title: "Panduan Gizi & Anak!",
        description: "Ringkasan singkat",
        fullDescription: "Penjelasan lengkap mengenai gizi anak.",
        category: "Gizi dan Nutrisi",
        publishedAt: "2026-12-25",
        readingDuration: 12,
        summary: ["Poin gizi 1", "Poin gizi 2"],
        file: makePdf("gizi-v1.pdf"),
      },
      { storageBaseDir: tempDir },
    );

    assert.equal(first.slug, "panduan-gizi-anak");
    assert.equal(first.authorId, DOSEN_ID);
    assert.equal(first.authorName, "Siti Rahmawati, M.Kes.");
    assert.equal(first.documentType, "PDF");
    assert.equal(first.fileName, "gizi-v1.pdf");
    assert.ok(first.fileUrl?.startsWith(`/api/learning-materials/${first.id}/file?key=`));

    const firstKey = extractStoredPdfKey(first.fileUrl);
    assert.ok(firstKey);
    const firstDiskPath = resolveStoredMaterialPdfPath(firstKey, tempDir)!;
    await access(firstDiskPath);

    // Creating a second material with the exact same title gets unique slug "panduan-gizi-anak-2"
    const second = await service.createMaterialWithPdf(
      ADMIN_ID,
      {
        title: "Panduan Gizi & Anak!",
        description: "Edisi lanjutan",
        fullDescription: "Penjelasan lanjutan.",
        category: "Gizi dan Nutrisi",
        publishedAt: "2026-12-25",
        readingDuration: 15,
        summary: ["Poin lanjutan"],
        file: null,
      },
      { storageBaseDir: tempDir },
    );
    assert.equal(second.slug, "panduan-gizi-anak-2");
    assert.equal(second.authorId, ADMIN_ID);
    assert.equal(second.documentType, "Artikel");
    assert.equal(second.fileUrl, null);

    // Another dosen cannot update Siti's material
    await assert.rejects(
      () =>
        service.updateMaterialWithPdf(
          OTHER_DOSEN_ID,
          first.id,
          { title: "Bajak Judul" },
          { storageBaseDir: tempDir },
        ),
      ForbiddenError,
    );

    // Siti replaces PDF with gizi-v2.pdf -> old file on disk is deleted, new file exists
    const replaced = await service.updateMaterialWithPdf(
      DOSEN_ID,
      first.id,
      {
        title: "Panduan Gizi Anak Revisi",
        file: makePdf("gizi-v2.pdf"),
      },
      { storageBaseDir: tempDir },
    );
    assert.equal(replaced.fileName, "gizi-v2.pdf");
    const secondKey = extractStoredPdfKey(replaced.fileUrl);
    assert.ok(secondKey);
    assert.notEqual(secondKey, firstKey);
    const secondDiskPath = resolveStoredMaterialPdfPath(secondKey, tempDir)!;
    await access(secondDiskPath);
    await assert.rejects(() => access(firstDiskPath));

    // Admin deletes the material -> new PDF file on disk is also deleted
    await service.deleteMaterialWithPdf(ADMIN_ID, first.id, {
      storageBaseDir: tempDir,
    });
    assert.equal(await materialsRepo.findById(first.id), undefined);
    await assert.rejects(() => access(secondDiskPath));
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});

test("buildInitialSeedData includes all 12 initial learning materials with stable identity-mapping UUIDs", async () => {
  const seed = await buildInitialSeedData();
  assert.equal(seed.learningMaterials.length, mockMaterials.length);

  for (const mockItem of mockMaterials) {
    const resolution = resolveMaterialSlug(mockItem.slug);
    assert.equal(resolution.status, "mapped");
    if (resolution.status === "mapped") {
      const seeded = seed.learningMaterials.find(
        (row) => row.slug === mockItem.slug,
      );
      assert.ok(seeded, `Expected seeded material for slug ${mockItem.slug}`);
      assert.equal(seeded.id, resolution.databaseId);
    }
  }
});
