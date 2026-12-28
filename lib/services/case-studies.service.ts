import "server-only";

import { randomBytes } from "node:crypto";
import type {
  CaseStudyFilters,
  CaseStudyRepository,
  CaseStudyUpdate,
  LecturerStudentAssignmentRepository,
  NewCaseStudy,
  PageRequest,
  PageResult,
  UserRepository,
} from "@/lib/repositories/contracts";
import type {
  DatabaseCaseStudy,
  DatabaseStudentCaseAnalysis,
} from "@/types/database";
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
  normalizePage,
  requireAnswers,
  requireDate,
  requirePositiveInteger,
  requireSlug,
  requireStringArray,
  requireText,
  requireUuid,
} from "./validation";

type CaseStatus = DatabaseCaseStudy["status"];
type CaseDifficulty = DatabaseCaseStudy["difficulty"];
type CaseStudyInput = Omit<
  NewCaseStudy,
  "authorId" | "authorName" | "status"
> & { status?: CaseStatus };
type CaseStudyEdit = Partial<Omit<CaseStudyUpdate, "slug">>;

export type CreatePublishedCaseStudyInput = Omit<
  CaseStudyInput,
  "slug" | "status"
>;

export type EnrichedStudentCaseAnalysis = DatabaseStudentCaseAnalysis & {
  studentName: string;
  studentEmail: string;
};

export function slugifyCaseStudyTitle(rawTitle: string): string {
  const normalized = rawTitle
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150)
    .replace(/-+$/g, "");

  return normalized || "studi-kasus";
}

export class CaseStudiesService {
  private readonly access: ActorAccess;

  constructor(
    private readonly cases: CaseStudyRepository,
    private readonly users: UserRepository,
    private readonly assignments: LecturerStudentAssignmentRepository,
  ) {
    this.access = new ActorAccess(this.users);
  }

  private async generateUniqueSlug(title: string): Promise<string> {
    const baseSlug = slugifyCaseStudyTitle(title);
    const existingBase = await this.cases.findBySlug(baseSlug);
    if (!existingBase) {
      return baseSlug;
    }

    for (let suffix = 2; suffix <= 25; suffix += 1) {
      const candidate = `${baseSlug}-${suffix}`;
      const existing = await this.cases.findBySlug(candidate);
      if (!existing) {
        return candidate;
      }
    }

    return `${baseSlug}-${randomBytes(4).toString("hex")}`;
  }

  async list(
    actorId: string,
    filters: CaseStudyFilters = {},
    page?: Partial<PageRequest>,
  ) {
    const actor = await this.access.requireActor(actorId);
    const normalized = normalizeCaseFilters(filters);

    if (actor.role === "mahasiswa") {
      normalized.status = "published";
    } else if (
      actor.role === "dosen" &&
      normalized.status &&
      normalized.status !== "published"
    ) {
      normalized.authorId = actor.id;
    } else if (actor.role === "dosen" && !normalized.status) {
      normalized.status = "published";
    }

    return this.cases.list(normalized, normalizePage(page));
  }

  async listPublishedCatalog(
    filters: CaseStudyFilters = {},
    page?: Partial<PageRequest>,
  ) {
    const normalized = normalizeCaseFilters(filters);
    normalized.status = "published";
    return this.cases.list(normalized, normalizePage(page));
  }

  async listPublishedCategories() {
    return this.cases.listCategories("published");
  }

  async findPublishedBySlug(slug: string) {
    const caseStudy = await this.cases.findBySlug(requireSlug(slug));
    return caseStudy?.status === "published" ? caseStudy : undefined;
  }

  async getById(actorId: string, caseStudyId: string) {
    const actor = await this.access.requireActor(actorId);
    const caseStudy = await this.findCaseStudyById(caseStudyId);
    assertCaseVisibility(actor, caseStudy);
    return caseStudy;
  }

  async getBySlug(actorId: string, slug: string) {
    const actor = await this.access.requireActor(actorId);
    const caseStudy = await this.cases.findBySlug(requireSlug(slug));
    if (!caseStudy) {
      throw new NotFoundError("Studi kasus tidak ditemukan.");
    }
    assertCaseVisibility(actor, caseStudy);
    return caseStudy;
  }

  async create(actorId: string, input: CaseStudyInput) {
    const author = await this.access.requireRole(actorId, "admin", "dosen");
    const normalized = normalizeCaseStudyInput(input);

    try {
      return await this.cases.create({
        ...normalized,
        authorId: author.id,
        authorName: author.name,
        status:
          input.status === undefined ? "draft" : requireCaseStatus(input.status),
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async createPublishedCaseStudy(
    actorId: string,
    input: CreatePublishedCaseStudyInput,
  ): Promise<DatabaseCaseStudy> {
    const author = await this.access.requireRole(actorId, "admin", "dosen");
    const title = requireText(input.title, "Judul studi kasus", 191);
    let slug = await this.generateUniqueSlug(title);

    const normalized = normalizeCaseStudyInput({
      ...input,
      title,
      slug,
    });
    assertRequiredCaseLists(normalized);
    requireText(normalized.description, "Deskripsi singkat", 10000);
    requireText(normalized.background, "Latar belakang", 20000);
    requireText(normalized.caseDescription, "Deskripsi kondisi kasus", 20000);
    requireText(normalized.discussion, "Pembahasan", 20000);

    try {
      try {
        return await this.cases.create({
          ...normalized,
          slug,
          authorId: author.id,
          authorName: author.name,
          status: "published",
        });
      } catch (error) {
        if (error instanceof DatabaseError && error.databaseKind === "unique") {
          slug = `${slugifyCaseStudyTitle(title)}-${randomBytes(4).toString("hex")}`;
          return await this.cases.create({
            ...normalized,
            slug,
            authorId: author.id,
            authorName: author.name,
            status: "published",
          });
        }

        throw error;
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async update(
    actorId: string,
    caseStudyId: string,
    input: CaseStudyEdit,
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(caseStudyId, "caseStudyId");
    const existing = await this.cases.findById(id);
    if (!existing) {
      throw new NotFoundError("Studi kasus tidak ditemukan.");
    }
    if (actor.role === "dosen" && existing.authorId !== actor.id) {
      throw new ForbiddenError(
        "Dosen hanya dapat mengubah studi kasus yang ditulisnya.",
      );
    }

    const normalized = normalizeCaseStudyUpdate(input);
    if (
      (normalized.supportingData && normalized.supportingData.length === 0) ||
      (normalized.riskFactors && normalized.riskFactors.length === 0) ||
      (normalized.analysisQuestions &&
        normalized.analysisQuestions.length === 0) ||
      (normalized.recommendations && normalized.recommendations.length === 0)
    ) {
      throw new ValidationError(
        "Data pendukung, faktor risiko, pertanyaan analisis, dan rekomendasi wajib memiliki minimal satu poin.",
      );
    }

    if (Object.keys(normalized).length === 0) {
      throw new ValidationError(
        "Setidaknya satu properti studi kasus harus diperbarui.",
      );
    }
    try {
      const updated = await this.cases.update(id, normalized);
      if (!updated) {
        throw new NotFoundError("Studi kasus tidak ditemukan.");
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async delete(actorId: string, caseStudyId: string): Promise<DatabaseCaseStudy> {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(caseStudyId, "caseStudyId");
    const existing = await this.cases.findById(id);
    if (!existing) {
      throw new NotFoundError("Studi kasus tidak ditemukan.");
    }
    if (actor.role === "dosen" && existing.authorId !== actor.id) {
      throw new ForbiddenError(
        "Dosen hanya dapat menghapus studi kasus yang ditulisnya.",
      );
    }
    if (await this.cases.hasAnalyses(id)) {
      throw new ConflictError(
        "Studi kasus masih memiliki analisis mahasiswa dan tidak dapat dihapus.",
      );
    }

    try {
      if (!(await this.cases.delete(id))) {
        throw new NotFoundError("Studi kasus tidak ditemukan.");
      }
      return existing;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async saveMyAnalysis(
    actorId: string,
    caseStudyId: string,
    input: { answers: Record<string, string>; reflection: string },
  ) {
    const student = await this.access.requireRole(actorId, "mahasiswa");
    const caseId = requireUuid(caseStudyId, "caseStudyId");
    const caseStudy = await this.cases.findById(caseId);
    if (!caseStudy) {
      throw new NotFoundError("Studi kasus tidak ditemukan.");
    }
    if (caseStudy.status !== "published") {
      throw new ConflictError(
        "Analisis hanya dapat disimpan untuk studi kasus yang dipublikasikan.",
      );
    }

    const answers = requireAnswers(input.answers);
    const allowedQuestions = new Set(caseStudy.analysisQuestions);
    for (const question of Object.keys(answers)) {
      if (!allowedQuestions.has(question)) {
        throw new ValidationError(
          "answers memuat pertanyaan yang tidak terdapat pada studi kasus.",
        );
      }
    }
    const reflection = requireText(input.reflection, "reflection", 20000, {
      allowEmpty: true,
    });

    try {
      return await this.cases.createOrUpdateAnalysis({
        caseStudyId: caseId,
        studentId: student.id,
        answers,
        reflection,
        status: "saved",
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async submitMyAnalysis(
    actorId: string,
    caseStudyId: string,
    input: { answers: Record<string, string>; reflection: string },
  ): Promise<DatabaseStudentCaseAnalysis> {
    const student = await this.access.requireRole(actorId, "mahasiswa");
    const caseId = requireUuid(caseStudyId, "caseStudyId");
    const caseStudy = await this.cases.findById(caseId);
    if (!caseStudy) {
      throw new NotFoundError("Studi kasus tidak ditemukan.");
    }
    if (caseStudy.status !== "published") {
      throw new ConflictError(
        "Analisis hanya dapat disimpan untuk studi kasus yang dipublikasikan.",
      );
    }

    const rawAnswers = requireAnswers(input.answers);
    const reflection = requireText(
      input.reflection,
      "Catatan refleksi pribadi",
      20000,
    );

    const allowedQuestions = new Set(caseStudy.analysisQuestions);
    for (const question of Object.keys(rawAnswers)) {
      if (!allowedQuestions.has(question)) {
        throw new ValidationError(
          "Jawaban memuat pertanyaan yang tidak terdapat pada studi kasus ini.",
        );
      }
    }

    const orderedAnswers: Record<string, string> = {};
    for (const question of caseStudy.analysisQuestions) {
      const answerValue = rawAnswers[question]?.trim() ?? "";
      if (!answerValue) {
        throw new ValidationError(
          "Isi seluruh jawaban pertanyaan analisis dan catatan refleksi sebelum menyimpan.",
        );
      }
      orderedAnswers[question] = answerValue;
    }

    try {
      return await this.cases.createOrUpdateAnalysis({
        caseStudyId: caseId,
        studentId: student.id,
        answers: orderedAnswers,
        reflection,
        status: "saved",
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async getMyAnalysisForCase(
    actorId: string,
    caseStudyId: string,
  ): Promise<DatabaseStudentCaseAnalysis | undefined> {
    const student = await this.access.requireRole(actorId, "mahasiswa");
    const caseStudy = await this.findCaseStudyById(caseStudyId);
    assertCaseVisibility(student, caseStudy);
    return this.cases.findAnalysisByStudentAndCase(student.id, caseStudy.id);
  }

  async listMyAnalyses(actorId: string, page?: Partial<PageRequest>) {
    const student = await this.access.requireRole(actorId, "mahasiswa");
    return this.cases.listAnalysesByStudent(student.id, normalizePage(page));
  }

  async listAnalysesByCase(
    actorId: string,
    caseStudyId: string,
    page?: Partial<PageRequest>,
  ) {
    const actor = await this.access.requireActor(actorId);
    const caseStudy = await this.findCaseStudyById(caseStudyId);
    assertCaseVisibility(actor, caseStudy);

    if (actor.role === "mahasiswa") {
      return this.cases.listAnalysesByCase(
        caseStudy.id,
        { studentId: actor.id },
        normalizePage(page),
      );
    }

    if (actor.role === "dosen") {
      const studentIds =
        await this.assignments.findStudentIdsByLecturer(actor.id);
      return this.cases.listAnalysesByCase(
        caseStudy.id,
        { studentIds },
        normalizePage(page),
      );
    }

    return this.cases.listAnalysesByCase(
      caseStudy.id,
      {},
      normalizePage(page),
    );
  }

  async listEnrichedAnalysesByCase(
    actorId: string,
    caseStudyId: string,
    page?: Partial<PageRequest>,
  ): Promise<PageResult<EnrichedStudentCaseAnalysis>> {
    const pageResult = await this.listAnalysesByCase(
      actorId,
      caseStudyId,
      page,
    );
    if (pageResult.items.length === 0) {
      return {
        ...pageResult,
        items: [],
      };
    }

    const uniqueStudentIds = [
      ...new Set(pageResult.items.map((item) => item.studentId)),
    ];
    const students = await this.users.findByIds(uniqueStudentIds);
    const studentById = new Map(students.map((student) => [student.id, student]));

    return {
      ...pageResult,
      items: pageResult.items.map((analysis) => {
        const student = studentById.get(analysis.studentId);
        return {
          ...analysis,
          studentName: student?.name ?? "Mahasiswa Terdaftar",
          studentEmail: student?.email ?? "",
        };
      }),
    };
  }

  async listAnalysesByStudent(
    actorId: string,
    studentId: string,
    page?: Partial<PageRequest>,
  ) {
    const actor = await this.access.requireActor(actorId);
    const targetId = requireUuid(studentId, "studentId");
    const target = await this.users.findById(targetId);
    if (!target || target.role !== "mahasiswa") {
      throw new NotFoundError("Mahasiswa tidak ditemukan.");
    }

    if (actor.role === "mahasiswa" && target.id !== actor.id) {
      throw new ForbiddenError();
    }
    if (
      actor.role === "dosen" &&
      !(await this.assignments.exists(actor.id, target.id))
    ) {
      throw new ForbiddenError();
    }
    return this.cases.listAnalysesByStudent(target.id, normalizePage(page));
  }

  async getAnalysisById(actorId: string, analysisId: string) {
    const actor = await this.access.requireActor(actorId);
    const analysis = await this.cases.findAnalysisById(
      requireUuid(analysisId, "analysisId"),
    );
    if (!analysis) {
      throw new NotFoundError("Analisis studi kasus tidak ditemukan.");
    }

    await this.assertAnalysisAccess(actor, analysis);
    return analysis;
  }

  private async findCaseStudyById(caseStudyId: string) {
    const id = requireUuid(caseStudyId, "caseStudyId");
    const caseStudy = await this.cases.findById(id);
    if (!caseStudy) {
      throw new NotFoundError("Studi kasus tidak ditemukan.");
    }

    return caseStudy;
  }

  private async assertAnalysisAccess(
    actor: Awaited<ReturnType<ActorAccess["requireActor"]>>,
    analysis: DatabaseStudentCaseAnalysis,
  ) {
    if (actor.role === "admin") {
      return;
    }
    if (actor.role === "mahasiswa" && actor.id === analysis.studentId) {
      return;
    }
    if (
      actor.role === "dosen" &&
      (await this.assignments.exists(actor.id, analysis.studentId))
    ) {
      return;
    }

    throw new ForbiddenError();
  }
}

function assertRequiredCaseLists(
  input: Pick<
    NewCaseStudy,
    "supportingData" | "riskFactors" | "analysisQuestions" | "recommendations"
  >,
) {
  if (
    input.supportingData.length === 0 ||
    input.riskFactors.length === 0 ||
    input.analysisQuestions.length === 0 ||
    input.recommendations.length === 0
  ) {
    throw new ValidationError(
      "Data pendukung, faktor risiko, pertanyaan analisis, dan rekomendasi wajib memiliki minimal satu poin.",
    );
  }
}

function assertCaseVisibility(
  actor: Awaited<ReturnType<ActorAccess["requireActor"]>>,
  caseStudy: DatabaseCaseStudy,
) {
  if (caseStudy.status === "published" || actor.role === "admin") {
    return;
  }
  if (actor.role === "dosen" && caseStudy.authorId === actor.id) {
    return;
  }

  throw new ForbiddenError("Studi kasus ini belum dipublikasikan.");
}

function normalizeCaseFilters(
  filters: CaseStudyFilters,
): CaseStudyFilters & { authorId?: DatabaseUuid } {
  const normalized: CaseStudyFilters & { authorId?: DatabaseUuid } = {};
  if (filters.category !== undefined) {
    normalized.category = requireText(filters.category, "category", 100);
  }
  if (filters.difficulty !== undefined) {
    normalized.difficulty = requireCaseDifficulty(filters.difficulty);
  }
  if (filters.status !== undefined) {
    normalized.status = requireCaseStatus(filters.status);
  }
  if (filters.search !== undefined) {
    normalized.search = requireText(filters.search, "search", 191, {
      allowEmpty: true,
    });
  }

  return normalized;
}

function normalizeCaseStudyInput(input: CaseStudyInput): Omit<
  NewCaseStudy,
  "authorId" | "authorName" | "status"
> {
  return {
    title: requireText(input.title, "title", 191),
    slug: requireSlug(input.slug),
    description: requireText(input.description, "description", 10000, {
      allowEmpty: true,
    }),
    category: requireText(input.category, "category", 100),
    difficulty: requireCaseDifficulty(input.difficulty),
    publishedAt: requireDate(input.publishedAt, "publishedAt"),
    estimatedDuration: requirePositiveInteger(
      input.estimatedDuration,
      "estimatedDuration",
      100000,
    ),
    background: requireText(input.background, "background", 20000, {
      allowEmpty: true,
    }),
    caseDescription: requireText(
      input.caseDescription,
      "caseDescription",
      20000,
      { allowEmpty: true },
    ),
    supportingData: requireStringArray(
      input.supportingData,
      "supportingData",
      100,
      4000,
    ),
    riskFactors: requireStringArray(
      input.riskFactors,
      "riskFactors",
      100,
      4000,
    ),
    analysisQuestions: requireStringArray(
      input.analysisQuestions,
      "analysisQuestions",
      100,
      2000,
    ),
    discussion: requireText(input.discussion, "discussion", 20000, {
      allowEmpty: true,
    }),
    recommendations: requireStringArray(
      input.recommendations,
      "recommendations",
      100,
      4000,
    ),
    references: requireStringArray(input.references, "references", 100, 2000),
  };
}

function normalizeCaseStudyUpdate(input: CaseStudyEdit): CaseStudyUpdate {
  const normalized: CaseStudyUpdate = {};
  if (input.title !== undefined) {
    normalized.title = requireText(input.title, "title", 191);
  }
  if (input.description !== undefined) {
    normalized.description = requireText(
      input.description,
      "description",
      10000,
      {
        allowEmpty: true,
      },
    );
  }
  if (input.category !== undefined) {
    normalized.category = requireText(input.category, "category", 100);
  }
  if (input.difficulty !== undefined) {
    normalized.difficulty = requireCaseDifficulty(input.difficulty);
  }
  if (input.publishedAt !== undefined) {
    normalized.publishedAt = requireDate(input.publishedAt, "publishedAt");
  }
  if (input.estimatedDuration !== undefined) {
    normalized.estimatedDuration = requirePositiveInteger(
      input.estimatedDuration,
      "estimatedDuration",
      100000,
    );
  }
  if (input.background !== undefined) {
    normalized.background = requireText(
      input.background,
      "background",
      20000,
      {
        allowEmpty: true,
      },
    );
  }
  if (input.caseDescription !== undefined) {
    normalized.caseDescription = requireText(
      input.caseDescription,
      "caseDescription",
      20000,
      { allowEmpty: true },
    );
  }
  if (input.supportingData !== undefined) {
    normalized.supportingData = requireStringArray(
      input.supportingData,
      "supportingData",
      100,
      4000,
    );
  }
  if (input.riskFactors !== undefined) {
    normalized.riskFactors = requireStringArray(
      input.riskFactors,
      "riskFactors",
      100,
      4000,
    );
  }
  if (input.analysisQuestions !== undefined) {
    normalized.analysisQuestions = requireStringArray(
      input.analysisQuestions,
      "analysisQuestions",
      100,
      2000,
    );
  }
  if (input.discussion !== undefined) {
    normalized.discussion = requireText(input.discussion, "discussion", 20000, {
      allowEmpty: true,
    });
  }
  if (input.recommendations !== undefined) {
    normalized.recommendations = requireStringArray(
      input.recommendations,
      "recommendations",
      100,
      4000,
    );
  }
  if (input.references !== undefined) {
    normalized.references = requireStringArray(
      input.references,
      "references",
      100,
      2000,
    );
  }
  if (input.status !== undefined) {
    normalized.status = requireCaseStatus(input.status);
  }

  return normalized;
}

function requireCaseDifficulty(value: unknown): CaseDifficulty {
  if (value !== "Pemula" && value !== "Menengah" && value !== "Lanjutan") {
    throw new ValidationError("difficulty studi kasus tidak valid.");
  }
  return value;
}

function requireCaseStatus(value: unknown): CaseStatus {
  if (value !== "draft" && value !== "published" && value !== "archived") {
    throw new ValidationError("status studi kasus tidak valid.");
  }
  return value;
}
