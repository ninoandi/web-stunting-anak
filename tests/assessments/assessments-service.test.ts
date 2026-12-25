import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import type {
  AssessmentAttemptFilters,
  AssessmentFilters,
  AssessmentMetadataSummary,
  AssessmentQuestionUpdate,
  AssessmentRepository,
  AssessmentUpdate,
  LecturerStudentAssignmentRepository,
  ManagedUserRecord,
  NewAssessment,
  NewAssessmentAnswerInput,
  NewAssessmentAttemptInput,
  NewAssessmentQuestion,
  PageRequest,
  PageResult,
  UserAuthRecord,
  UserListFilters,
  UserRecord,
  UserRepository,
  UserRoleSummary,
} from "../../lib/repositories/contracts";
import { AssessmentsService } from "../../lib/services/assessments.service";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../lib/services/errors";
import type {
  DatabaseAssessment,
  DatabaseAssessmentAnswer,
  DatabaseAssessmentAttempt,
  DatabaseAssessmentQuestion,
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

class InMemoryAssessmentRepository implements AssessmentRepository {
  readonly assessments = new Map<DatabaseUuid, DatabaseAssessment>();
  readonly questions = new Map<DatabaseUuid, DatabaseAssessmentQuestion>();
  readonly attempts = new Map<DatabaseUuid, DatabaseAssessmentAttempt>();
  readonly answers = new Map<DatabaseUuid, DatabaseAssessmentAnswer>();
  private tick = 0;

  private nextDate() {
    this.tick += 1;
    return new Date(1798500000000 + this.tick * 1000);
  }

  async findById(id: DatabaseUuid) {
    return this.assessments.get(id);
  }

  async findByIds(ids: readonly DatabaseUuid[]) {
    return [...this.assessments.values()].filter((a) => ids.includes(a.id));
  }

  async list(filters: AssessmentFilters, page: PageRequest) {
    const items = [...this.assessments.values()]
      .filter((item) => {
        if (filters.status && item.status !== filters.status) return false;
        if (filters.category && item.category !== filters.category) return false;
        if (filters.createdBy && item.createdBy !== filters.createdBy) {
          return false;
        }
        if (filters.requireQuestions) {
          const count = [...this.questions.values()].filter(
            (q) => q.assessmentId === item.id,
          ).length;
          if (count < 1) return false;
        }
        if (filters.search) {
          const q = filters.search.toLowerCase();
          if (
            !item.title.toLowerCase().includes(q) &&
            !item.description.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }

  async getMetadataSummaries(
    assessmentIds: readonly DatabaseUuid[],
  ): Promise<Record<string, AssessmentMetadataSummary>> {
    const out: Record<string, AssessmentMetadataSummary> = {};
    for (const id of assessmentIds) {
      out[id] = {
        questionCount: [...this.questions.values()].filter(
          (q) => q.assessmentId === id,
        ).length,
        attemptCount: [...this.attempts.values()].filter(
          (a) => a.assessmentId === id,
        ).length,
      };
    }
    return out;
  }

  async create(input: NewAssessment) {
    const id = databaseUuid(randomUUID());
    const now = this.nextDate();
    const row: DatabaseAssessment = {
      id,
      title: input.title,
      description: input.description,
      category: input.category,
      durationMinutes: input.durationMinutes,
      passingScore: input.passingScore,
      status: input.status,
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now,
    };
    this.assessments.set(id, row);
    return row;
  }

  async update(id: DatabaseUuid, input: AssessmentUpdate) {
    const existing = this.assessments.get(id);
    if (!existing) return undefined;
    const updated: DatabaseAssessment = {
      ...existing,
      ...input,
      updatedAt: this.nextDate(),
    };
    this.assessments.set(id, updated);
    return updated;
  }

  async delete(id: DatabaseUuid) {
    for (const [qId, q] of this.questions.entries()) {
      if (q.assessmentId === id) this.questions.delete(qId);
    }
    for (const [attId, att] of this.attempts.entries()) {
      if (att.assessmentId === id) {
        for (const [ansId, ans] of this.answers.entries()) {
          if (ans.attemptId === attId) this.answers.delete(ansId);
        }
        this.attempts.delete(attId);
      }
    }
    return this.assessments.delete(id);
  }

  async findQuestionById(id: DatabaseUuid) {
    return this.questions.get(id);
  }

  async listQuestionsByAssessment(assessmentId: DatabaseUuid) {
    return [...this.questions.values()]
      .filter((q) => q.assessmentId === assessmentId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }

  async countQuestionsByAssessment(assessmentId: DatabaseUuid) {
    return [...this.questions.values()].filter(
      (q) => q.assessmentId === assessmentId,
    ).length;
  }

  async createQuestion(input: NewAssessmentQuestion) {
    const id = databaseUuid(randomUUID());
    const now = this.nextDate();
    const row: DatabaseAssessmentQuestion = {
      id,
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    this.questions.set(id, row);
    return row;
  }

  async updateQuestion(id: DatabaseUuid, input: AssessmentQuestionUpdate) {
    const existing = this.questions.get(id);
    if (!existing) return undefined;
    const updated: DatabaseAssessmentQuestion = {
      ...existing,
      ...input,
      updatedAt: this.nextDate(),
    };
    this.questions.set(id, updated);
    return updated;
  }

  async deleteQuestion(id: DatabaseUuid) {
    return this.questions.delete(id);
  }

  async findAttemptById(id: DatabaseUuid) {
    return this.attempts.get(id);
  }

  async listAttempts(filters: AssessmentAttemptFilters, page: PageRequest) {
    if (filters.studentIds && filters.studentIds.length === 0) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }
    const items = [...this.attempts.values()]
      .filter((att) => {
        if (filters.assessmentId && att.assessmentId !== filters.assessmentId) {
          return false;
        }
        if (filters.studentId && att.studentId !== filters.studentId) {
          return false;
        }
        if (
          filters.studentIds &&
          !filters.studentIds.includes(att.studentId)
        ) {
          return false;
        }
        if (filters.passed !== undefined && att.passed !== filters.passed) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime());

    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }

  async listAnswersByAttempt(attemptId: DatabaseUuid) {
    return [...this.answers.values()].filter((a) => a.attemptId === attemptId);
  }

  async createAttemptWithAnswers(
    attemptInput: NewAssessmentAttemptInput,
    answerInputs: readonly NewAssessmentAnswerInput[],
  ) {
    const attemptId = databaseUuid(randomUUID());
    const now = this.nextDate();
    const attempt: DatabaseAssessmentAttempt = {
      id: attemptId,
      assessmentId: attemptInput.assessmentId,
      studentId: attemptInput.studentId,
      score: attemptInput.score,
      correctCount: attemptInput.correctCount,
      totalQuestions: attemptInput.totalQuestions,
      passed: attemptInput.passed,
      submittedAt: now,
      createdAt: now,
    };
    this.attempts.set(attemptId, attempt);

    const createdAnswers: DatabaseAssessmentAnswer[] = [];
    for (const ans of answerInputs) {
      const answerId = databaseUuid(randomUUID());
      const answerRow: DatabaseAssessmentAnswer = {
        id: answerId,
        attemptId,
        questionId: ans.questionId,
        selectedOption: ans.selectedOption,
        isCorrect: ans.isCorrect,
      };
      this.answers.set(answerId, answerRow);
      createdAnswers.push(answerRow);
    }

    return { attempt, answers: createdAnswers };
  }
}

function buildService() {
  return new AssessmentsService(
    new InMemoryAssessmentRepository(),
    new StubUsersRepository(),
    new StubAssignmentsRepository(),
  );
}

test("AssessmentsService enforces dosen ownership, admin full access, and minimum 1-question publish rule", async () => {
  const service = buildService();

  // Mahasiswa cannot create assessments
  await assert.rejects(
    () =>
      service.createAssessment(ASSIGNED_MHS_ID, {
        title: "Kuis Mahasiswa",
        description: "Deskripsi kuis evaluasi pembelajaran.",
        category: "konsep_stunting",
      }),
    ForbiddenError,
  );

  // Dosen creates draft assessment
  const quiz = await service.createAssessment(DOSEN_ID, {
    title: "Evaluasi Antropometri Dasar",
    description: "Menguji pemahaman prosedur pengukuran panjang dan tinggi badan anak.",
    category: "antropometri",
    durationMinutes: 15,
    passingScore: 75,
  });
  assert.equal(quiz.status, "draft");
  assert.equal(quiz.createdBy, DOSEN_ID);

  // Cannot publish while 0 questions
  await assert.rejects(
    () => service.setAssessmentStatus(DOSEN_ID, quiz.id, "published"),
    ConflictError,
  );

  // Other dosen cannot edit or add questions to Siti's assessment
  await assert.rejects(
    () =>
      service.updateAssessment(OTHER_DOSEN_ID, quiz.id, {
        title: "Judul Diubah Dosen Lain",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () =>
      service.addQuestion(OTHER_DOSEN_ID, quiz.id, {
        questionText: "Pertanyaan tidak sah?",
        optionA: "Opsi A",
        optionB: "Opsi B",
        optionC: "Opsi C",
        optionD: "Opsi D",
        correctOption: "A",
        explanation: "Pembahasan singkat.",
      }),
    ForbiddenError,
  );

  // Owner dosen adds a question, then publishes
  const q1 = await service.addQuestion(DOSEN_ID, quiz.id, {
    questionText: "Metode pengukuran panjang badan terlentang digunakan untuk anak usia berapa?",
    optionA: "Di bawah 24 bulan",
    optionB: "Di atas 36 bulan",
    optionC: "Usia sekolah dasar",
    optionD: "Seluruh kelompok usia tanpa batas",
    correctOption: "A",
    explanation: "Anak berusia kurang dari 24 bulan diukur panjang badannya dalam posisi terlentang.",
  });
  assert.equal(q1.orderIndex, 1);

  const published = await service.setAssessmentStatus(
    DOSEN_ID,
    quiz.id,
    "published",
  );
  assert.equal(published.status, "published");

  // Admin can update any dosen's assessment
  const adminUpdated = await service.updateAssessment(ADMIN_ID, quiz.id, {
    durationMinutes: 25,
  });
  assert.equal(adminUpdated.durationMinutes, 25);

  // Deleting the last question auto-reverts status back to draft so no empty published quiz exists
  await service.deleteQuestion(DOSEN_ID, q1.id);
  const afterLastQuestionDeleted = await service.getManagedAssessmentById(
    DOSEN_ID,
    quiz.id,
  );
  assert.equal(afterLastQuestionDeleted.assessment.status, "draft");
});

test("AssessmentsService strips answer keys before submission, grades accurately on server, and scopes evaluation recaps", async () => {
  const service = buildService();

  const quiz = await service.createAssessment(DOSEN_ID, {
    title: "Kuis Gizi 1000 HPK",
    description: "Evaluasi pemahaman pemberian ASI eksklusif dan MPASI adekuat.",
    category: "gizi_mpasi",
    durationMinutes: 20,
    passingScore: 70,
  });

  const q1 = await service.addQuestion(DOSEN_ID, quiz.id, {
    questionText: "Berapa durasi rekomendasi pemberian ASI eksklusif?",
    optionA: "3 bulan pertama",
    optionB: "6 bulan pertama",
    optionC: "12 bulan tanpa MPASI",
    optionD: "1 bulan pertama",
    correctOption: "B",
    explanation: "ASI eksklusif diberikan selama 6 bulan pertama kehidupan sebelum pengenalan MPASI.",
  });
  const q2 = await service.addQuestion(DOSEN_ID, quiz.id, {
    questionText: "Kapan MPASI mulai diperkenalkan secara tepat waktu?",
    optionA: "Saat anak berusia 2 bulan",
    optionB: "Saat anak berusia 6 bulan",
    optionC: "Saat anak berusia 12 bulan",
    optionD: "Saat anak berusia 18 bulan",
    correctOption: "B",
    explanation: "Pada usia 6 bulan kebutuhan energi dan zat gizi mikro meningkat sehingga MPASI perlu dimulai.",
  });
  const q3 = await service.addQuestion(DOSEN_ID, quiz.id, {
    questionText: "Sumber pangan mana yang kaya protein hewani untuk MPASI?",
    optionA: "Air teh manis",
    optionB: "Telur, ikan, dan hati ayam",
    optionC: "Kerupuk tepung",
    optionD: "Air tajin saja",
    correctOption: "B",
    explanation: "Telur, ikan, dan hati ayam menyediakan asam amino esensial serta zat besi bioavailabilitas tinggi.",
  });

  // Draft quiz is NOT visible to students
  await assert.rejects(
    () => service.getQuizPaperForStudent(ASSIGNED_MHS_ID, quiz.id),
    NotFoundError,
  );

  await service.setAssessmentStatus(DOSEN_ID, quiz.id, "published");

  // Student fetches quiz paper -> MUST NOT contain correctOption or explanation!
  const paper = await service.getQuizPaperForStudent(ASSIGNED_MHS_ID, quiz.id);
  assert.equal(paper.questions.length, 3);
  for (const question of paper.questions) {
    assert.equal("correctOption" in question, false);
    assert.equal("explanation" in question, false);
  }

  // Reject incomplete submission (missing q3)
  await assert.rejects(
    () =>
      service.submitAttempt(ASSIGNED_MHS_ID, quiz.id, {
        answers: {
          [q1.id]: "B",
          [q2.id]: "B",
        },
      }),
    ValidationError,
  );

  // Assigned student submits 3/3 correct -> score 100, passed = true, explanations revealed
  const assignedResult = await service.submitAttempt(ASSIGNED_MHS_ID, quiz.id, {
    answers: {
      [q1.id]: "B",
      [q2.id]: "B",
      [q3.id]: "B",
    },
  });
  assert.equal(assignedResult.score, 100);
  assert.equal(assignedResult.correctCount, 3);
  assert.equal(assignedResult.totalQuestions, 3);
  assert.equal(assignedResult.passed, true);
  assert.equal(assignedResult.reviews.length, 3);
  assert.equal(assignedResult.reviews[0]?.correctOption, "B");
  assert.ok(assignedResult.reviews[0]?.explanation.includes("6 bulan"));

  // Unassigned student submits 1/3 correct -> score 33, passed = false (< 70)
  const unassignedResult = await service.submitAttempt(
    UNASSIGNED_MHS_ID,
    quiz.id,
    {
      answers: {
        [q1.id]: "B",
        [q2.id]: "A",
        [q3.id]: "C",
      },
    },
  );
  assert.equal(unassignedResult.score, 33);
  assert.equal(unassignedResult.correctCount, 1);
  assert.equal(unassignedResult.passed, false);

  // Student A cannot read Student B's attempt
  await assert.rejects(
    () => service.getAttemptResult(ASSIGNED_MHS_ID, unassignedResult.id),
    ForbiddenError,
  );

  // Assigned Dosen evaluation recap ONLY sees Serenity (assigned), NOT Raka (unassigned)
  const dosenRecap = await service.listEvaluationAttempts(DOSEN_ID);
  assert.equal(dosenRecap.total, 1);
  assert.equal(dosenRecap.items[0]?.studentId, ASSIGNED_MHS_ID);
  assert.equal(dosenRecap.stats.averageScore, 100);
  assert.equal(dosenRecap.stats.passRate, 100);

  // Admin evaluation recap sees BOTH attempts (average (100 + 33) / 2 = 66.5, passRate = 50%)
  const adminRecap = await service.listEvaluationAttempts(ADMIN_ID);
  assert.equal(adminRecap.total, 2);
  assert.equal(adminRecap.stats.uniqueStudents, 2);
  assert.equal(adminRecap.stats.averageScore, 66.5);
  assert.equal(adminRecap.stats.passRate, 50);
});
