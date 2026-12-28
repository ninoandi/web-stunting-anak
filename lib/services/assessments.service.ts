import "server-only";

import type {
  AssessmentAttemptFilters,
  AssessmentFilters,
  AssessmentMetadataSummary,
  AssessmentRepository,
  LecturerStudentAssignmentRepository,
  PageRequest,
  PageResult,
  UserRecord,
  UserRepository,
} from "@/lib/repositories/contracts";
import {
  isAssessmentCategory,
  isAssessmentOptionKey,
  isAssessmentStatus,
  type AssessmentAttemptDetailView,
  type AssessmentAttemptSummaryView,
  type AssessmentCategory,
  type AssessmentOptionKey,
  type AssessmentStatus,
  type AssessmentSummaryView,
  type EvaluationOverviewStats,
  type GradedQuestionReviewView,
  type ManagedQuestionView,
  type StudentCatalogAssessmentView,
  type StudentQuizQuestionView,
} from "@/types/assessment";
import type {
  DatabaseAssessment,
  DatabaseAssessmentAttempt,
  DatabaseAssessmentQuestion,
} from "@/types/database";
import type { DatabaseUuid } from "@/types/identity";
import { getUserInitials } from "@/types/user";
import { ActorAccess } from "./access-control";
import {
  ConflictError,
  ForbiddenError,
  mapDatabaseConflict,
  NotFoundError,
  ValidationError,
} from "./errors";
import { normalizePage, requireUuid } from "./validation";

const MIN_TITLE_LENGTH = 3;
const MAX_TITLE_LENGTH = 191;
const MIN_DESCRIPTION_LENGTH = 10;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_QUESTION_TEXT_LENGTH = 4000;
const MAX_OPTION_TEXT_LENGTH = 1000;
const MAX_EXPLANATION_LENGTH = 4000;
const MAX_DURATION_MINUTES = 240;

export class AssessmentsService {
  private readonly access: ActorAccess;

  constructor(
    private readonly assessments: AssessmentRepository,
    private readonly users: UserRepository,
    private readonly assignments: LecturerStudentAssignmentRepository,
  ) {
    this.access = new ActorAccess(users);
  }

  async listManagedAssessments(
    actorId: string,
    query: {
      category?: string;
      status?: string;
      search?: string;
    } = {},
    page?: Partial<PageRequest>,
  ): Promise<PageResult<AssessmentSummaryView>> {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const filters = normalizeAssessmentFilters(query);
    if (actor.role === "dosen") {
      filters.createdBy = actor.id;
    }

    const result = await this.assessments.list(filters, normalizePage(page));
    const items = await this.enrichAssessmentSummaries(result.items);

    return {
      ...result,
      items,
    };
  }

  async getManagedAssessmentById(
    actorId: string,
    assessmentId: string,
  ): Promise<{
    assessment: AssessmentSummaryView;
    questions: ManagedQuestionView[];
  }> {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const assessment = await this.requireOwnedOrAdminAssessment(
      actor,
      assessmentId,
    );
    const [enrichedList, rawQuestions] = await Promise.all([
      this.enrichAssessmentSummaries([assessment]),
      this.assessments.listQuestionsByAssessment(assessment.id),
    ]);

    return {
      assessment: enrichedList[0]!,
      questions: rawQuestions.map(toManagedQuestionView),
    };
  }

  async createAssessment(
    actorId: string,
    input: {
      title: string;
      description: string;
      category: AssessmentCategory;
      durationMinutes?: number;
      passingScore?: number;
    },
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const title = sanitizeText(input.title, {
      fieldLabel: "Judul evaluasi",
      minLength: MIN_TITLE_LENGTH,
      maxLength: MAX_TITLE_LENGTH,
      multiline: false,
    });
    const description = sanitizeText(input.description, {
      fieldLabel: "Deskripsi evaluasi",
      minLength: MIN_DESCRIPTION_LENGTH,
      maxLength: MAX_DESCRIPTION_LENGTH,
      multiline: true,
    });
    const category = requireCategory(input.category);
    const durationMinutes = normalizeDurationMinutes(
      input.durationMinutes ?? 20,
    );
    const passingScore = normalizePassingScore(input.passingScore ?? 70);

    try {
      return await this.assessments.create({
        title,
        description,
        category,
        durationMinutes,
        passingScore,
        status: "draft",
        createdBy: actor.id,
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async updateAssessment(
    actorId: string,
    assessmentId: string,
    input: {
      title?: string;
      description?: string;
      category?: AssessmentCategory;
      durationMinutes?: number;
      passingScore?: number;
    },
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const existing = await this.requireOwnedOrAdminAssessment(
      actor,
      assessmentId,
    );

    const updates: {
      title?: string;
      description?: string;
      category?: AssessmentCategory;
      durationMinutes?: number;
      passingScore?: number;
    } = {};

    if (input.title !== undefined) {
      updates.title = sanitizeText(input.title, {
        fieldLabel: "Judul evaluasi",
        minLength: MIN_TITLE_LENGTH,
        maxLength: MAX_TITLE_LENGTH,
        multiline: false,
      });
    }
    if (input.description !== undefined) {
      updates.description = sanitizeText(input.description, {
        fieldLabel: "Deskripsi evaluasi",
        minLength: MIN_DESCRIPTION_LENGTH,
        maxLength: MAX_DESCRIPTION_LENGTH,
        multiline: true,
      });
    }
    if (input.category !== undefined) {
      updates.category = requireCategory(input.category);
    }
    if (input.durationMinutes !== undefined) {
      updates.durationMinutes = normalizeDurationMinutes(input.durationMinutes);
    }
    if (input.passingScore !== undefined) {
      updates.passingScore = normalizePassingScore(input.passingScore);
    }
    if (Object.keys(updates).length === 0) {
      throw new ValidationError(
        "Setidaknya satu properti evaluasi harus diperbarui.",
      );
    }

    try {
      const updated = await this.assessments.update(existing.id, updates);
      if (!updated) {
        throw new NotFoundError("Evaluasi tidak ditemukan.");
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async setAssessmentStatus(
    actorId: string,
    assessmentId: string,
    status: AssessmentStatus,
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const existing = await this.requireOwnedOrAdminAssessment(
      actor,
      assessmentId,
    );
    const nextStatus = requireStatus(status);

    if (nextStatus === "published") {
      const questionCount = await this.assessments.countQuestionsByAssessment(
        existing.id,
      );
      if (questionCount < 1) {
        throw new ConflictError(
          "Evaluasi harus memiliki minimal 1 soal pilihan ganda sebelum dipublikasikan.",
        );
      }
    }

    try {
      const updated = await this.assessments.update(existing.id, {
        status: nextStatus,
      });
      if (!updated) {
        throw new NotFoundError("Evaluasi tidak ditemukan.");
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async deleteAssessment(actorId: string, assessmentId: string) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const existing = await this.requireOwnedOrAdminAssessment(
      actor,
      assessmentId,
    );

    try {
      if (!(await this.assessments.delete(existing.id))) {
        throw new NotFoundError("Evaluasi tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async addQuestion(
    actorId: string,
    assessmentId: string,
    input: {
      orderIndex?: number;
      questionText: string;
      optionA: string;
      optionB: string;
      optionC: string;
      optionD: string;
      correctOption: AssessmentOptionKey;
      explanation: string;
    },
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const assessment = await this.requireOwnedOrAdminAssessment(
      actor,
      assessmentId,
    );

    const existingQuestions = await this.assessments.listQuestionsByAssessment(
      assessment.id,
    );
    const maxOrder = existingQuestions.reduce(
      (highest, q) => Math.max(highest, q.orderIndex),
      0,
    );
    const orderIndex =
      input.orderIndex !== undefined
        ? normalizeOrderIndex(input.orderIndex)
        : maxOrder + 1;

    const normalized = normalizeQuestionInput(input);

    try {
      const created = await this.assessments.createQuestion({
        assessmentId: assessment.id,
        orderIndex,
        ...normalized,
      });
      return toManagedQuestionView(created);
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async updateQuestion(
    actorId: string,
    questionId: string,
    input: {
      orderIndex?: number;
      questionText?: string;
      optionA?: string;
      optionB?: string;
      optionC?: string;
      optionD?: string;
      correctOption?: AssessmentOptionKey;
      explanation?: string;
    },
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(questionId, "questionId");
    const existingQuestion = await this.assessments.findQuestionById(id);
    if (!existingQuestion) {
      throw new NotFoundError("Soal evaluasi tidak ditemukan.");
    }

    await this.requireOwnedOrAdminAssessment(
      actor,
      existingQuestion.assessmentId,
    );

    const updates: Partial<{
      orderIndex: number;
      questionText: string;
      optionA: string;
      optionB: string;
      optionC: string;
      optionD: string;
      correctOption: AssessmentOptionKey;
      explanation: string;
    }> = {};

    if (input.orderIndex !== undefined) {
      updates.orderIndex = normalizeOrderIndex(input.orderIndex);
    }
    if (input.questionText !== undefined) {
      updates.questionText = sanitizeText(input.questionText, {
        fieldLabel: "Teks pertanyaan",
        minLength: 3,
        maxLength: MAX_QUESTION_TEXT_LENGTH,
        multiline: true,
      });
    }
    if (input.optionA !== undefined) {
      updates.optionA = sanitizeText(input.optionA, {
        fieldLabel: "Pilihan A",
        minLength: 1,
        maxLength: MAX_OPTION_TEXT_LENGTH,
        multiline: false,
      });
    }
    if (input.optionB !== undefined) {
      updates.optionB = sanitizeText(input.optionB, {
        fieldLabel: "Pilihan B",
        minLength: 1,
        maxLength: MAX_OPTION_TEXT_LENGTH,
        multiline: false,
      });
    }
    if (input.optionC !== undefined) {
      updates.optionC = sanitizeText(input.optionC, {
        fieldLabel: "Pilihan C",
        minLength: 1,
        maxLength: MAX_OPTION_TEXT_LENGTH,
        multiline: false,
      });
    }
    if (input.optionD !== undefined) {
      updates.optionD = sanitizeText(input.optionD, {
        fieldLabel: "Pilihan D",
        minLength: 1,
        maxLength: MAX_OPTION_TEXT_LENGTH,
        multiline: false,
      });
    }
    if (input.correctOption !== undefined) {
      updates.correctOption = requireOptionKey(
        input.correctOption,
        "Kunci jawaban",
      );
    }
    if (input.explanation !== undefined) {
      updates.explanation = sanitizeText(input.explanation, {
        fieldLabel: "Pembahasan soal",
        minLength: 3,
        maxLength: MAX_EXPLANATION_LENGTH,
        multiline: true,
      });
    }
    if (Object.keys(updates).length === 0) {
      throw new ValidationError("Setidaknya satu bagian soal harus diperbarui.");
    }

    try {
      const updated = await this.assessments.updateQuestion(id, updates);
      if (!updated) {
        throw new NotFoundError("Soal evaluasi tidak ditemukan.");
      }
      return toManagedQuestionView(updated);
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async deleteQuestion(actorId: string, questionId: string) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(questionId, "questionId");
    const existingQuestion = await this.assessments.findQuestionById(id);
    if (!existingQuestion) {
      throw new NotFoundError("Soal evaluasi tidak ditemukan.");
    }

    const assessment = await this.requireOwnedOrAdminAssessment(
      actor,
      existingQuestion.assessmentId,
    );

    try {
      if (!(await this.assessments.deleteQuestion(id))) {
        throw new NotFoundError("Soal evaluasi tidak ditemukan.");
      }

      const remaining = await this.assessments.listQuestionsByAssessment(
        assessment.id,
      );
      if (remaining.length === 0 && assessment.status === "published") {
        await this.assessments.update(assessment.id, { status: "draft" });
        return;
      }

      await Promise.all(
        remaining.map((question, idx) =>
          question.orderIndex !== idx + 1
            ? this.assessments.updateQuestion(question.id, {
                orderIndex: idx + 1,
              })
            : Promise.resolve(question),
        ),
      );
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async listPublishedCatalogForStudent(
    actorId: string,
    query: { category?: string; search?: string } = {},
  ): Promise<StudentCatalogAssessmentView[]> {
    const student = await this.access.requireRole(actorId, "mahasiswa");
    const filters = normalizeAssessmentFilters(query);
    filters.status = "published";
    filters.requireQuestions = true;

    const [assessmentsPage, myAttemptsPage] = await Promise.all([
      this.assessments.list(filters, { limit: 100, offset: 0 }),
      this.assessments.listAttempts(
        { studentId: student.id },
        { limit: 100, offset: 0 },
      ),
    ]);

    const enrichedAssessments = await this.enrichAssessmentSummaries(
      assessmentsPage.items,
    );
    const assessmentById = new Map(
      assessmentsPage.items.map((item) => [item.id, item]),
    );
    const attemptsByAssessmentId = new Map<
      string,
      DatabaseAssessmentAttempt[]
    >();
    for (const attempt of myAttemptsPage.items) {
      const list = attemptsByAssessmentId.get(attempt.assessmentId) ?? [];
      list.push(attempt);
      attemptsByAssessmentId.set(attempt.assessmentId, list);
    }

    return enrichedAssessments
      .filter((item) => item.questionCount >= 1)
      .map((summary) => {
        const attempts = attemptsByAssessmentId.get(summary.id) ?? [];
        const latestRaw = attempts[0];
        const rawAssessment = assessmentById.get(summary.id as DatabaseUuid);
        const latestAttempt =
          latestRaw && rawAssessment
            ? toAttemptSummaryView(latestRaw, rawAssessment, student)
            : null;
        const bestScore =
          attempts.length > 0
            ? attempts.reduce(
                (highest, item) => Math.max(highest, item.score),
                0,
              )
            : null;
        const hasPassed = attempts.some((item) => item.passed);

        return {
          ...summary,
          myAttemptCount: attempts.length,
          latestAttempt,
          bestScore,
          hasPassed,
        };
      });
  }

  async getQuizPaperForStudent(
    actorId: string,
    assessmentId: string,
  ): Promise<{
    assessment: AssessmentSummaryView;
    questions: StudentQuizQuestionView[];
    myAttempts: AssessmentAttemptSummaryView[];
  }> {
    const student = await this.access.requireRole(actorId, "mahasiswa");
    const id = requireUuid(assessmentId, "assessmentId");
    const assessment = await this.assessments.findById(id);
    if (!assessment || assessment.status !== "published") {
      throw new NotFoundError(
        "Evaluasi tidak ditemukan atau belum dipublikasikan.",
      );
    }

    const [rawQuestions, enrichedList, attemptsPage] = await Promise.all([
      this.assessments.listQuestionsByAssessment(assessment.id),
      this.enrichAssessmentSummaries([assessment]),
      this.assessments.listAttempts(
        { assessmentId: assessment.id, studentId: student.id },
        { limit: 50, offset: 0 },
      ),
    ]);

    if (rawQuestions.length === 0) {
      throw new NotFoundError(
        "Evaluasi ini belum memiliki soal yang dapat dikerjakan.",
      );
    }

    return {
      assessment: enrichedList[0]!,
      questions: rawQuestions.map(toStudentQuizQuestionView),
      myAttempts: attemptsPage.items.map((attempt) =>
        toAttemptSummaryView(attempt, assessment, student),
      ),
    };
  }

  async submitAttempt(
    actorId: string,
    assessmentId: string,
    input: {
      answers: Record<string, string>;
    },
  ): Promise<AssessmentAttemptDetailView> {
    const student = await this.access.requireRole(actorId, "mahasiswa");
    const id = requireUuid(assessmentId, "assessmentId");
    const assessment = await this.assessments.findById(id);
    if (!assessment || assessment.status !== "published") {
      throw new NotFoundError(
        "Evaluasi tidak ditemukan atau belum dipublikasikan.",
      );
    }

    const questions = await this.assessments.listQuestionsByAssessment(
      assessment.id,
    );
    if (questions.length === 0) {
      throw new ConflictError("Evaluasi belum memiliki soal untuk dinilai.");
    }

    if (
      typeof input.answers !== "object" ||
      input.answers === null ||
      Array.isArray(input.answers)
    ) {
      throw new ValidationError("Format jawaban evaluasi tidak valid.");
    }

    const answerInputs = questions.map((question) => {
      const rawChoice = input.answers[question.id];
      if (!rawChoice) {
        throw new ValidationError(
          "Seluruh soal wajib dijawab sebelum mengumpulkan evaluasi.",
        );
      }
      const selectedOption = requireOptionKey(
        rawChoice,
        `Jawaban soal nomor ${question.orderIndex}`,
      );
      const isCorrect = selectedOption === question.correctOption;

      return {
        questionId: question.id,
        selectedOption,
        isCorrect,
      };
    });

    const totalQuestions = questions.length;
    const correctCount = answerInputs.filter((item) => item.isCorrect).length;
    const score = Math.round((correctCount / totalQuestions) * 100);
    const passed = score >= assessment.passingScore;

    try {
      const { attempt } = await this.assessments.createAttemptWithAnswers(
        {
          assessmentId: assessment.id,
          studentId: student.id,
          score,
          correctCount,
          totalQuestions,
          passed,
        },
        answerInputs,
      );

      const answerByQuestionId = new Map(
        answerInputs.map((item) => [item.questionId, item]),
      );

      return {
        ...toAttemptSummaryView(attempt, assessment, student),
        reviews: questions.map((question) => {
          const graded = answerByQuestionId.get(question.id)!;
          return toGradedQuestionReviewView(
            question,
            graded.selectedOption,
            graded.isCorrect,
          );
        }),
      };
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async getAttemptResult(
    actorId: string,
    attemptId: string,
  ): Promise<AssessmentAttemptDetailView> {
    const actor = await this.access.requireActor(actorId);
    const id = requireUuid(attemptId, "attemptId");
    const attempt = await this.assessments.findAttemptById(id);
    if (!attempt) {
      throw new NotFoundError("Hasil pengerjaan evaluasi tidak ditemukan.");
    }

    if (actor.role === "mahasiswa" && attempt.studentId !== actor.id) {
      throw new ForbiddenError();
    }
    if (actor.role === "dosen") {
      const isAssigned = await this.assignments.exists(
        actor.id,
        attempt.studentId,
      );
      if (!isAssigned) {
        throw new ForbiddenError();
      }
    }

    const [assessment, studentRows, answers, questions] = await Promise.all([
      this.assessments.findById(attempt.assessmentId),
      this.users.findByIds([attempt.studentId]),
      this.assessments.listAnswersByAttempt(attempt.id),
      this.assessments.listQuestionsByAssessment(attempt.assessmentId),
    ]);
    if (!assessment) {
      throw new NotFoundError("Evaluasi tidak ditemukan.");
    }

    const answerByQuestionId = new Map(
      answers.map((answer) => [answer.questionId, answer]),
    );
    const reviews: GradedQuestionReviewView[] = questions.flatMap(
      (question) => {
        const answer = answerByQuestionId.get(question.id);
        if (!answer) return [];
        return [
          toGradedQuestionReviewView(
            question,
            answer.selectedOption,
            answer.isCorrect,
          ),
        ];
      },
    );

    return {
      ...toAttemptSummaryView(attempt, assessment, studentRows[0]),
      reviews,
    };
  }

  async listEvaluationAttempts(
    actorId: string,
    query: {
      assessmentId?: string;
      passed?: boolean;
      search?: string;
    } = {},
  ): Promise<{
    items: AssessmentAttemptSummaryView[];
    total: number;
    stats: EvaluationOverviewStats;
  }> {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const filters: AssessmentAttemptFilters = {};

    if (query.assessmentId && query.assessmentId.trim()) {
      filters.assessmentId = requireUuid(
        query.assessmentId.trim(),
        "assessmentId",
      );
    }
    if (query.passed !== undefined) {
      filters.passed = query.passed;
    }
    if (actor.role === "dosen") {
      const assignedIds = await this.assignments.findStudentIdsByLecturer(
        actor.id,
      );
      filters.studentIds = assignedIds;
    }

    const attemptsPage = await this.assessments.listAttempts(filters, {
      limit: 100,
      offset: 0,
    });
    if (attemptsPage.items.length === 0) {
      return {
        items: [],
        total: 0,
        stats: {
          totalAttempts: 0,
          uniqueStudents: 0,
          averageScore: 0,
          passRate: 0,
          passedCount: 0,
        },
      };
    }

    const uniqueAssessmentIds = [
      ...new Set(attemptsPage.items.map((item) => item.assessmentId)),
    ];
    const uniqueStudentIds = [
      ...new Set(attemptsPage.items.map((item) => item.studentId)),
    ];

    const [assessmentRows, studentRows] = await Promise.all([
      this.assessments.findByIds(uniqueAssessmentIds),
      this.users.findByIds(uniqueStudentIds),
    ]);
    const assessmentById = new Map(
      assessmentRows.map((item) => [item.id, item]),
    );
    const studentById = new Map(studentRows.map((user) => [user.id, user]));

    const normalizedSearch = query.search?.trim().toLowerCase() ?? "";
    const mapped = attemptsPage.items
      .flatMap((attempt) => {
        const assessment = assessmentById.get(attempt.assessmentId);
        if (!assessment) return [];
        return [
          toAttemptSummaryView(
            attempt,
            assessment,
            studentById.get(attempt.studentId),
          ),
        ];
      })
      .filter((item) => {
        if (!normalizedSearch) return true;
        return [item.studentName, item.studentEmail, item.assessmentTitle]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch);
      });

    const totalAttempts = mapped.length;
    const uniqueStudents = new Set(mapped.map((item) => item.studentId)).size;
    const sumScores = mapped.reduce((acc, item) => acc + item.score, 0);
    const passedCount = mapped.filter((item) => item.passed).length;

    return {
      items: mapped,
      total: totalAttempts,
      stats: {
        totalAttempts,
        uniqueStudents,
        averageScore:
          totalAttempts > 0
            ? Math.round((sumScores / totalAttempts) * 10) / 10
            : 0,
        passedCount,
        passRate:
          totalAttempts > 0
            ? Math.round((passedCount / totalAttempts) * 100)
            : 0,
      },
    };
  }

  private async requireOwnedOrAdminAssessment(
    actor: UserRecord,
    assessmentId: string,
  ): Promise<DatabaseAssessment> {
    const id = requireUuid(assessmentId, "assessmentId");
    const assessment = await this.assessments.findById(id);
    if (!assessment) {
      throw new NotFoundError("Evaluasi tidak ditemukan.");
    }
    if (actor.role === "dosen" && assessment.createdBy !== actor.id) {
      throw new ForbiddenError(
        "Anda hanya dapat mengelola evaluasi yang Anda buat sendiri.",
      );
    }

    return assessment;
  }

  private async enrichAssessmentSummaries(
    rows: readonly DatabaseAssessment[],
  ): Promise<AssessmentSummaryView[]> {
    if (rows.length === 0) {
      return [];
    }

    const ids = rows.map((row) => row.id);
    const creatorIds = [...new Set(rows.map((row) => row.createdBy))];
    const [summaries, creators] = await Promise.all([
      this.assessments.getMetadataSummaries(ids),
      this.users.findByIds(creatorIds),
    ]);
    const creatorById = new Map(creators.map((user) => [user.id, user]));

    return rows.map((row) =>
      toAssessmentSummaryView(
        row,
        creatorById.get(row.createdBy),
        summaries[row.id],
      ),
    );
  }
}

function sanitizeText(
  raw: unknown,
  options: {
    fieldLabel: string;
    minLength: number;
    maxLength: number;
    multiline: boolean;
  },
): string {
  if (typeof raw !== "string") {
    throw new ValidationError(`${options.fieldLabel} harus berupa teks.`);
  }

  const withoutControls = raw.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
    "",
  );
  const normalized = options.multiline
    ? withoutControls
        .replace(/\r\n?/g, "\n")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{4,}/g, "\n\n\n")
        .trim()
    : withoutControls.replace(/\s+/g, " ").trim();

  if (normalized.length === 0) {
    throw new ValidationError(`${options.fieldLabel} wajib diisi.`);
  }
  if (normalized.length < options.minLength) {
    throw new ValidationError(
      `${options.fieldLabel} minimal ${options.minLength} karakter.`,
    );
  }
  if (normalized.length > options.maxLength) {
    throw new ValidationError(
      `${options.fieldLabel} maksimal ${options.maxLength} karakter.`,
    );
  }

  return normalized;
}

function requireCategory(value: unknown): AssessmentCategory {
  if (!isAssessmentCategory(value)) {
    throw new ValidationError("Kategori evaluasi tidak valid.");
  }

  return value;
}

function requireStatus(value: unknown): AssessmentStatus {
  if (!isAssessmentStatus(value)) {
    throw new ValidationError("Status evaluasi tidak valid.");
  }

  return value;
}

function requireOptionKey(
  value: unknown,
  fieldLabel: string,
): AssessmentOptionKey {
  if (!isAssessmentOptionKey(value)) {
    throw new ValidationError(`${fieldLabel} harus bernilai A, B, C, atau D.`);
  }

  return value;
}

function normalizeDurationMinutes(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > MAX_DURATION_MINUTES
  ) {
    throw new ValidationError(
      `Durasi pengerjaan harus bilangan bulat antara 1 hingga ${MAX_DURATION_MINUTES} menit.`,
    );
  }

  return value;
}

function normalizePassingScore(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > 100
  ) {
    throw new ValidationError(
      "Batas nilai kelulusan harus bilangan bulat antara 0 hingga 100.",
    );
  }

  return value;
}

function normalizeOrderIndex(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 500
  ) {
    throw new ValidationError("Urutan soal harus bilangan bulat minimal 1.");
  }

  return value;
}

function normalizeQuestionInput(input: {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AssessmentOptionKey;
  explanation: string;
}) {
  return {
    questionText: sanitizeText(input.questionText, {
      fieldLabel: "Teks pertanyaan",
      minLength: 3,
      maxLength: MAX_QUESTION_TEXT_LENGTH,
      multiline: true,
    }),
    optionA: sanitizeText(input.optionA, {
      fieldLabel: "Pilihan A",
      minLength: 1,
      maxLength: MAX_OPTION_TEXT_LENGTH,
      multiline: false,
    }),
    optionB: sanitizeText(input.optionB, {
      fieldLabel: "Pilihan B",
      minLength: 1,
      maxLength: MAX_OPTION_TEXT_LENGTH,
      multiline: false,
    }),
    optionC: sanitizeText(input.optionC, {
      fieldLabel: "Pilihan C",
      minLength: 1,
      maxLength: MAX_OPTION_TEXT_LENGTH,
      multiline: false,
    }),
    optionD: sanitizeText(input.optionD, {
      fieldLabel: "Pilihan D",
      minLength: 1,
      maxLength: MAX_OPTION_TEXT_LENGTH,
      multiline: false,
    }),
    correctOption: requireOptionKey(input.correctOption, "Kunci jawaban"),
    explanation: sanitizeText(input.explanation, {
      fieldLabel: "Pembahasan soal",
      minLength: 3,
      maxLength: MAX_EXPLANATION_LENGTH,
      multiline: true,
    }),
  };
}

function normalizeAssessmentFilters(query: {
  category?: string;
  status?: string;
  search?: string;
}): AssessmentFilters {
  const filters: AssessmentFilters = {};
  if (query.category && query.category.trim()) {
    filters.category = requireCategory(query.category.trim());
  }
  if (query.status && query.status.trim()) {
    filters.status = requireStatus(query.status.trim());
  }
  if (query.search !== undefined) {
    const trimmed = query.search.replace(/\s+/g, " ").trim();
    if (trimmed.length > 120) {
      throw new ValidationError("Kata kunci pencarian maksimal 120 karakter.");
    }
    if (trimmed.length > 0) {
      filters.search = trimmed;
    }
  }

  return filters;
}

export function toAssessmentSummaryView(
  row: DatabaseAssessment,
  creator: UserRecord | undefined,
  summary: AssessmentMetadataSummary | undefined,
): AssessmentSummaryView {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    durationMinutes: row.durationMinutes,
    passingScore: row.passingScore,
    status: row.status,
    createdBy: row.createdBy,
    creatorName: creator?.name ?? "Pengajar StuntEdu",
    creatorRole: creator?.role ?? "dosen",
    questionCount: summary?.questionCount ?? 0,
    attemptCount: summary?.attemptCount ?? 0,
    createdAtIso: row.createdAt.toISOString(),
    updatedAtIso: row.updatedAt.toISOString(),
  };
}

/**
 * Intentionally constructs a fresh object containing ONLY question stem & options,
 * guaranteeing `correctOption` and `explanation` never cross to the student client.
 */
export function toStudentQuizQuestionView(
  row: DatabaseAssessmentQuestion,
): StudentQuizQuestionView {
  return {
    id: row.id,
    assessmentId: row.assessmentId,
    orderIndex: row.orderIndex,
    questionText: row.questionText,
    optionA: row.optionA,
    optionB: row.optionB,
    optionC: row.optionC,
    optionD: row.optionD,
  };
}

export function toManagedQuestionView(
  row: DatabaseAssessmentQuestion,
): ManagedQuestionView {
  return {
    ...toStudentQuizQuestionView(row),
    correctOption: row.correctOption,
    explanation: row.explanation,
    createdAtIso: row.createdAt.toISOString(),
    updatedAtIso: row.updatedAt.toISOString(),
  };
}

function toGradedQuestionReviewView(
  question: DatabaseAssessmentQuestion,
  selectedOption: AssessmentOptionKey,
  isCorrect: boolean,
): GradedQuestionReviewView {
  return {
    questionId: question.id,
    orderIndex: question.orderIndex,
    questionText: question.questionText,
    optionA: question.optionA,
    optionB: question.optionB,
    optionC: question.optionC,
    optionD: question.optionD,
    selectedOption,
    correctOption: question.correctOption,
    isCorrect,
    explanation: question.explanation,
  };
}

function toAttemptSummaryView(
  attempt: DatabaseAssessmentAttempt,
  assessment: DatabaseAssessment,
  student: UserRecord | undefined,
): AssessmentAttemptSummaryView {
  const studentName = student?.name ?? "Mahasiswa";
  return {
    id: attempt.id,
    assessmentId: attempt.assessmentId,
    assessmentTitle: assessment.title,
    assessmentCategory: assessment.category,
    passingScore: assessment.passingScore,
    studentId: attempt.studentId,
    studentName,
    studentEmail: student?.email ?? "",
    studentInitials: getUserInitials(studentName),
    score: attempt.score,
    correctCount: attempt.correctCount,
    totalQuestions: attempt.totalQuestions,
    passed: attempt.passed,
    submittedAtIso: attempt.submittedAt.toISOString(),
  };
}
