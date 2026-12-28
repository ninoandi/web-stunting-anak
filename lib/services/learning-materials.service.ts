import "server-only";

import { randomBytes, randomUUID } from "node:crypto";
import type {
  LearningMaterialFilters,
  LearningMaterialRepository,
  PageRequest,
  UserRepository,
} from "@/lib/repositories/contracts";
import {
  buildMaterialFileUrl,
  deleteStoredMaterialPdfByUrl,
  deleteStoredMaterialPdfKey,
  extractStoredPdfKey,
  saveValidatedMaterialPdf,
  type SavedMaterialPdf,
} from "@/lib/storage/learning-material-files";
import type { DatabaseLearningMaterial } from "@/types/database";
import { databaseUuid } from "@/types/identity";
import { ActorAccess } from "./access-control";
import {
  DatabaseError,
  ForbiddenError,
  mapDatabaseConflict,
  NotFoundError,
  ValidationError,
} from "./errors";
import {
  normalizePage,
  requireDate,
  requirePositiveInteger,
  requireSlug,
  requireStringArray,
  requireText,
  requireUuid,
} from "./validation";

type MaterialDocumentType = DatabaseLearningMaterial["documentType"];
type MaterialInput = Pick<
  DatabaseLearningMaterial,
  | "slug"
  | "title"
  | "description"
  | "fullDescription"
  | "category"
  | "publishedAt"
  | "readingDuration"
  | "summary"
  | "documentType"
  | "fileName"
  | "fileSize"
  | "fileUrl"
>;
type MaterialUpdate = Partial<Omit<MaterialInput, "slug">>;

export type CreateMaterialWithPdfInput = {
  title: string;
  description: string;
  fullDescription: string;
  category: string;
  publishedAt: string;
  readingDuration: number;
  summary: string[];
  file: File | null;
};

export type UpdateMaterialWithPdfInput = {
  title?: string;
  description?: string;
  fullDescription?: string;
  category?: string;
  publishedAt?: string;
  readingDuration?: number;
  summary?: string[];
  file?: File | null;
  removeDocument?: boolean;
};

export function slugifyMaterialTitle(rawTitle: string): string {
  const normalized = rawTitle
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150)
    .replace(/-+$/g, "");

  return normalized || "materi-pembelajaran";
}

export class LearningMaterialsService {
  private readonly access: ActorAccess;

  constructor(
    private readonly materials: LearningMaterialRepository,
    users: UserRepository,
  ) {
    this.access = new ActorAccess(users);
  }

  private async generateUniqueSlug(title: string): Promise<string> {
    const baseSlug = slugifyMaterialTitle(title);
    const existingBase = await this.materials.findBySlug(baseSlug);
    if (!existingBase) {
      return baseSlug;
    }

    for (let suffix = 2; suffix <= 25; suffix += 1) {
      const candidate = `${baseSlug}-${suffix}`;
      const existing = await this.materials.findBySlug(candidate);
      if (!existing) {
        return candidate;
      }
    }

    return `${baseSlug}-${randomBytes(4).toString("hex")}`;
  }

  async list(
    actorId: string,
    filters: LearningMaterialFilters = {},
    page?: Partial<PageRequest>,
  ) {
    await this.access.requireActor(actorId);
    return this.materials.list(
      normalizeFilters(filters),
      normalizePage(page),
    );
  }

  async listCatalog(
    filters: LearningMaterialFilters = {},
    page?: Partial<PageRequest>,
  ) {
    return this.materials.list(
      normalizeFilters(filters),
      normalizePage(page),
    );
  }

  async listCatalogCategories() {
    return this.materials.listCategories();
  }

  async getCatalogSummary() {
    return this.materials.getSummary();
  }

  async findCatalogBySlug(slug: string) {
    return this.materials.findBySlug(requireSlug(slug));
  }

  async getById(actorId: string, materialId: string) {
    await this.access.requireActor(actorId);
    const material = await this.materials.findById(
      requireUuid(materialId, "materialId"),
    );
    if (!material) {
      throw new NotFoundError("Materi tidak ditemukan.");
    }

    return material;
  }

  async getBySlug(actorId: string, slug: string) {
    await this.access.requireActor(actorId);
    const material = await this.materials.findBySlug(requireSlug(slug));
    if (!material) {
      throw new NotFoundError("Materi tidak ditemukan.");
    }

    return material;
  }

  async create(actorId: string, input: MaterialInput) {
    const author = await this.access.requireRole(actorId, "admin", "dosen");
    const normalized = normalizeMaterialInput(input);
    try {
      return await this.materials.create({
        ...normalized,
        authorId: author.id,
        authorName: author.name,
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async createMaterialWithPdf(
    actorId: string,
    input: CreateMaterialWithPdfInput,
    options?: { storageBaseDir?: string },
  ): Promise<DatabaseLearningMaterial> {
    const author = await this.access.requireRole(actorId, "admin", "dosen");

    const title = requireText(input.title, "Judul materi", 191);
    const description = requireText(
      input.description,
      "Deskripsi singkat",
      10000,
    );
    const fullDescription = requireText(
      input.fullDescription,
      "Deskripsi lengkap",
      20000,
    );
    const category = requireText(input.category, "Kategori", 100);
    const publishedAt = requireDate(input.publishedAt, "Tanggal publikasi");
    const readingDuration = requirePositiveInteger(
      input.readingDuration,
      "Durasi baca",
      100000,
    );
    const summary = requireStringArray(
      input.summary,
      "Ringkasan isi",
      100,
      2000,
    );
    if (summary.length === 0) {
      throw new ValidationError("Tambahkan setidaknya satu poin ringkasan.");
    }

    const materialId = databaseUuid(randomUUID());
    let slug = await this.generateUniqueSlug(title);
    let savedPdf: SavedMaterialPdf | null = null;

    if (input.file) {
      savedPdf = await saveValidatedMaterialPdf(input.file, {
        baseDir: options?.storageBaseDir,
      });
    }

    const documentType: MaterialDocumentType = savedPdf ? "PDF" : "Artikel";
    const fileUrl = savedPdf
      ? buildMaterialFileUrl(materialId, savedPdf.storedKey)
      : null;

    try {
      try {
        return await this.materials.create({
          id: materialId,
          slug,
          title,
          description,
          fullDescription,
          category,
          authorId: author.id,
          authorName: author.name,
          publishedAt,
          readingDuration,
          summary,
          documentType,
          fileName: savedPdf?.fileName ?? null,
          fileSize: savedPdf?.fileSize ?? null,
          fileUrl,
        });
      } catch (error) {
        if (error instanceof DatabaseError && error.databaseKind === "unique") {
          slug = `${slugifyMaterialTitle(title)}-${randomBytes(4).toString("hex")}`;
          return await this.materials.create({
            id: materialId,
            slug,
            title,
            description,
            fullDescription,
            category,
            authorId: author.id,
            authorName: author.name,
            publishedAt,
            readingDuration,
            summary,
            documentType,
            fileName: savedPdf?.fileName ?? null,
            fileSize: savedPdf?.fileSize ?? null,
            fileUrl,
          });
        }

        throw error;
      }
    } catch (error) {
      if (savedPdf) {
        await deleteStoredMaterialPdfKey(savedPdf.storedKey, {
          baseDir: options?.storageBaseDir,
        });
      }
      mapDatabaseConflict(error);
    }
  }

  async update(
    actorId: string,
    materialId: string,
    input: MaterialUpdate,
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(materialId, "materialId");
    const existing = await this.materials.findById(id);
    if (!existing) {
      throw new NotFoundError("Materi tidak ditemukan.");
    }
    if (actor.role === "dosen" && existing.authorId !== actor.id) {
      throw new ForbiddenError(
        "Dosen hanya dapat mengubah materi yang ditulisnya.",
      );
    }

    const normalized = normalizeMaterialUpdate(input);
    if (Object.keys(normalized).length === 0) {
      throw new ValidationError("Setidaknya satu properti materi harus diperbarui.");
    }
    try {
      const updated = await this.materials.update(id, normalized);
      if (!updated) {
        throw new NotFoundError("Materi tidak ditemukan.");
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async updateMaterialWithPdf(
    actorId: string,
    materialId: string,
    input: UpdateMaterialWithPdfInput,
    options?: { storageBaseDir?: string },
  ): Promise<DatabaseLearningMaterial> {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(materialId, "materialId");
    const existing = await this.materials.findById(id);
    if (!existing) {
      throw new NotFoundError("Materi tidak ditemukan.");
    }
    if (actor.role === "dosen" && existing.authorId !== actor.id) {
      throw new ForbiddenError(
        "Dosen hanya dapat mengubah materi yang ditulisnya.",
      );
    }

    const updateFields: MaterialUpdate = {};
    if (input.title !== undefined) {
      updateFields.title = requireText(input.title, "Judul materi", 191);
    }
    if (input.description !== undefined) {
      updateFields.description = requireText(
        input.description,
        "Deskripsi singkat",
        10000,
      );
    }
    if (input.fullDescription !== undefined) {
      updateFields.fullDescription = requireText(
        input.fullDescription,
        "Deskripsi lengkap",
        20000,
      );
    }
    if (input.category !== undefined) {
      updateFields.category = requireText(input.category, "Kategori", 100);
    }
    if (input.publishedAt !== undefined) {
      updateFields.publishedAt = requireDate(
        input.publishedAt,
        "Tanggal publikasi",
      );
    }
    if (input.readingDuration !== undefined) {
      updateFields.readingDuration = requirePositiveInteger(
        input.readingDuration,
        "Durasi baca",
        100000,
      );
    }
    if (input.summary !== undefined) {
      const summary = requireStringArray(
        input.summary,
        "Ringkasan isi",
        100,
        2000,
      );
      if (summary.length === 0) {
        throw new ValidationError("Tambahkan setidaknya satu poin ringkasan.");
      }
      updateFields.summary = summary;
    }

    let savedPdf: SavedMaterialPdf | null = null;
    if (input.file) {
      savedPdf = await saveValidatedMaterialPdf(input.file, {
        baseDir: options?.storageBaseDir,
      });
      updateFields.documentType = "PDF";
      updateFields.fileName = savedPdf.fileName;
      updateFields.fileSize = savedPdf.fileSize;
      updateFields.fileUrl = buildMaterialFileUrl(id, savedPdf.storedKey);
    } else if (input.removeDocument) {
      updateFields.documentType = "Artikel";
      updateFields.fileName = null;
      updateFields.fileSize = null;
      updateFields.fileUrl = null;
    }

    if (Object.keys(updateFields).length === 0) {
      throw new ValidationError(
        "Setidaknya satu properti materi harus diperbarui.",
      );
    }

    let updated: DatabaseLearningMaterial | undefined;
    try {
      updated = await this.materials.update(id, updateFields);
    } catch (error) {
      if (savedPdf) {
        await deleteStoredMaterialPdfKey(savedPdf.storedKey, {
          baseDir: options?.storageBaseDir,
        });
      }
      mapDatabaseConflict(error);
    }

    if (!updated) {
      if (savedPdf) {
        await deleteStoredMaterialPdfKey(savedPdf.storedKey, {
          baseDir: options?.storageBaseDir,
        });
      }
      throw new NotFoundError("Materi tidak ditemukan.");
    }

    const previousStoredKey = extractStoredPdfKey(existing.fileUrl);
    if (
      (savedPdf || input.removeDocument) &&
      previousStoredKey &&
      previousStoredKey !== savedPdf?.storedKey
    ) {
      await deleteStoredMaterialPdfKey(previousStoredKey, {
        baseDir: options?.storageBaseDir,
      });
    }

    return updated;
  }

  async delete(actorId: string, materialId: string) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(materialId, "materialId");
    const existing = await this.materials.findById(id);
    if (!existing) {
      throw new NotFoundError("Materi tidak ditemukan.");
    }
    if (actor.role === "dosen" && existing.authorId !== actor.id) {
      throw new ForbiddenError(
        "Dosen hanya dapat menghapus materi yang ditulisnya.",
      );
    }

    try {
      if (!(await this.materials.delete(id))) {
        throw new NotFoundError("Materi tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async deleteMaterialWithPdf(
    actorId: string,
    materialId: string,
    options?: { storageBaseDir?: string },
  ): Promise<DatabaseLearningMaterial> {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(materialId, "materialId");
    const existing = await this.materials.findById(id);
    if (!existing) {
      throw new NotFoundError("Materi tidak ditemukan.");
    }
    if (actor.role === "dosen" && existing.authorId !== actor.id) {
      throw new ForbiddenError(
        "Dosen hanya dapat menghapus materi yang ditulisnya.",
      );
    }

    try {
      const deleted = await this.materials.delete(id);
      if (!deleted) {
        throw new NotFoundError("Materi tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }

    await deleteStoredMaterialPdfByUrl(existing.fileUrl, {
      baseDir: options?.storageBaseDir,
    });

    return existing;
  }
}

function normalizeFilters(
  filters: LearningMaterialFilters,
): LearningMaterialFilters {
  const normalized: LearningMaterialFilters = {};
  if (filters.category !== undefined) {
    normalized.category = requireText(filters.category, "category", 100);
  }
  if (filters.documentType !== undefined) {
    normalized.documentType = requireDocumentType(filters.documentType);
  }
  if (filters.authorId !== undefined) {
    normalized.authorId = requireUuid(filters.authorId, "authorId");
  }
  if (filters.search !== undefined) {
    normalized.search = requireText(filters.search, "search", 191, {
      allowEmpty: true,
    });
  }

  return normalized;
}

function normalizeMaterialInput(input: MaterialInput): MaterialInput {
  return {
    slug: requireSlug(input.slug),
    title: requireText(input.title, "title", 191),
    description: requireText(input.description, "description", 10000, {
      allowEmpty: true,
    }),
    fullDescription: requireText(
      input.fullDescription,
      "fullDescription",
      20000,
      { allowEmpty: true },
    ),
    category: requireText(input.category, "category", 100),
    publishedAt: requireDate(input.publishedAt, "publishedAt"),
    readingDuration: requirePositiveInteger(
      input.readingDuration,
      "readingDuration",
      100000,
    ),
    summary: requireStringArray(input.summary, "summary", 100, 2000),
    documentType: requireDocumentType(input.documentType),
    fileName: normalizeNullableText(input.fileName, "fileName", 255),
    fileSize: normalizeNullableText(input.fileSize, "fileSize", 32),
    fileUrl: normalizeFileUrl(input.fileUrl),
  };
}

function normalizeMaterialUpdate(input: MaterialUpdate): MaterialUpdate {
  const normalized: MaterialUpdate = {};
  for (const field of [
    "title",
    "description",
    "fullDescription",
    "category",
    "publishedAt",
    "readingDuration",
    "summary",
    "documentType",
    "fileName",
    "fileSize",
    "fileUrl",
  ] as const) {
    const value = input[field];
    if (value === undefined) {
      continue;
    }

    switch (field) {
      case "title":
        normalized.title = requireText(value, field, 191);
        break;
      case "description":
        normalized.description = requireText(value, field, 10000, {
          allowEmpty: true,
        });
        break;
      case "fullDescription":
        normalized.fullDescription = requireText(value, field, 20000, {
          allowEmpty: true,
        });
        break;
      case "category":
        normalized.category = requireText(value, field, 100);
        break;
      case "publishedAt":
        normalized.publishedAt = requireDate(value, field);
        break;
      case "readingDuration":
        normalized.readingDuration = requirePositiveInteger(
          value,
          field,
          100000,
        );
        break;
      case "summary":
        normalized.summary = requireStringArray(value, field, 100, 2000);
        break;
      case "documentType":
        normalized.documentType = requireDocumentType(value);
        break;
      case "fileName":
        normalized.fileName = normalizeNullableText(value, field, 255);
        break;
      case "fileSize":
        normalized.fileSize = normalizeNullableText(value, field, 32);
        break;
      case "fileUrl":
        normalized.fileUrl = normalizeFileUrl(value);
        break;
    }
  }

  return normalized;
}

function requireDocumentType(value: unknown): MaterialDocumentType {
  if (value !== "PDF" && value !== "Artikel") {
    throw new ValidationError("documentType harus PDF atau Artikel.");
  }

  return value;
}

function normalizeNullableText(
  value: unknown,
  field: string,
  maxLength: number,
): string | null {
  if (value === null) {
    return null;
  }
  if (typeof value !== "string") {
    throw new ValidationError(`${field} harus berupa teks atau null.`);
  }

  return requireText(value, field, maxLength, { allowEmpty: true }) || null;
}

function normalizeFileUrl(value: unknown): string | null {
  const normalized = normalizeNullableText(
    typeof value === "string" || value === null ? value : undefined,
    "fileUrl",
    2000,
  );
  if (normalized === null) {
    return null;
  }

  if (
    normalized.startsWith("/") &&
    !normalized.startsWith("//") &&
    !normalized.includes("\\") &&
    !/[\u0000-\u001f]/.test(normalized)
  ) {
    return normalized;
  }

  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    throw new ValidationError("fileUrl harus berupa path lokal atau URL HTTPS.");
  }

  if (url.protocol !== "https:") {
    throw new ValidationError("fileUrl harus menggunakan HTTPS.");
  }

  return normalized;
}
