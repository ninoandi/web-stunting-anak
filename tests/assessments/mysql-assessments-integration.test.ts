import assert from "node:assert/strict";
import test from "node:test";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../../lib/db/schema";
import { assessments, users } from "../../lib/db/schema";
import { buildInitialSeedData } from "../../lib/db/seed-data";
import { mockUsersByRole } from "../../lib/mock-data/users";
import { ConflictError, ForbiddenError } from "../../lib/services/errors";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";

dotenv.config({ path: [".env.development.local", ".env"] });

test("buildInitialSeedData includes 2 published assessments with >=5 questions each and 1 seeded student attempt", async () => {
  const seed = await buildInitialSeedData();

  assert.equal(seed.assessments.length, 2);
  for (const quiz of seed.assessments) {
    assert.equal(quiz.status, "published");
    const qCount = seed.assessmentQuestions.filter(
      (q) => q.assessmentId === quiz.id,
    ).length;
    assert.ok(qCount >= 5, `Expected >=5 questions for ${quiz.title}`);
  }

  assert.equal(seed.assessmentAttempts.length, 1);
  const seededAttempt = seed.assessmentAttempts[0]!;
  assert.equal(seededAttempt.studentId, mockUsersByRole.mahasiswa.id);
  assert.equal(seededAttempt.passed, true);

  const answerRows = seed.assessmentAnswers.filter(
    (ans) => ans.attemptId === seededAttempt.id,
  );
  assert.equal(answerRows.length, seededAttempt.totalQuestions);
});

test("MySQL AssessmentsService integration: seeded catalog, anti-leak quiz paper, atomic grading, and 3-role recap", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl, "DATABASE_URL wajib diatur untuk uji integrasi MySQL");

  const { createServices } = await import(
    "../../lib/services/create-services"
  );
  const pool = mysql.createPool(databaseUrl);
  const database = drizzle({ client: pool, mode: "default", schema });
  const services = createServices(database);

  const adminId = mockUsersByRole.admin.id;
  const dosenId = mockUsersByRole.dosen.id;
  const mhsId = mockUsersByRole.mahasiswa.id;
  const tempUnassignedMhsId = databaseUuid(
    "77777777-6666-4555-8444-333333333333",
  );
  let createdAssessmentId: DatabaseUuid | null = null;

  try {
    await database.insert(users).values({
      id: tempUnassignedMhsId,
      name: "Mahasiswa Evaluasi Luar Scope",
      email: `evaluasi-luar-${Date.now()}@example.com`,
      passwordHash: "unused-in-service-test",
      role: "mahasiswa",
    });

    // 1. Seeded catalog for mahasiswa contains at least 2 published assessments
    const studentCatalog =
      await services.assessments.listPublishedCatalogForStudent(mhsId);
    assert.ok(studentCatalog.length >= 2);
    assert.ok(studentCatalog.some((item) => item.myAttemptCount >= 1));

    // 2. Dosen creates draft assessment, blocked from publishing empty, adds 2 questions, publishes
    const created = await services.assessments.createAssessment(dosenId, {
      title: `Kuis Integrasi MySQL ${Date.now()}`,
      description: "Pengujian otomatis siklus penuh pembuatan dan pengerjaan kuis.",
      category: "konsep_stunting",
      durationMinutes: 15,
      passingScore: 50,
    });
    createdAssessmentId = created.id;

    await assert.rejects(
      () =>
        services.assessments.setAssessmentStatus(
          dosenId,
          created.id,
          "published",
        ),
      ConflictError,
    );

    const q1 = await services.assessments.addQuestion(dosenId, created.id, {
      questionText: "Apa fokus utama pencegahan stunting?",
      optionA: "Periode 1000 Hari Pertama Kehidupan",
      optionB: "Hanya saat usia remaja",
      optionC: "Pengobatan antibiotik rutin tanpa indikasi",
      optionD: "Pemberian susu kental manis sebagai pengganti ASI",
      correctOption: "A",
      explanation: "Intervensi gizi spesifik dan sensitif difokuskan pada 1000 HPK.",
    });
    const q2 = await services.assessments.addQuestion(dosenId, created.id, {
      questionText: "Siapa yang berwenang menegakkan diagnosis medis stunting?",
      optionA: "Aplikasi simulasi mandiri",
      optionB: "Tenaga kesehatan kompeten menggunakan standar WHO",
      optionC: "Tetangga sekitar",
      optionD: "Kuesioner daring tanpa pengukuran",
      correctOption: "B",
      explanation: "Diagnosis klinis hanya ditegakkan oleh tenaga kesehatan yang kompeten.",
    });

    await services.assessments.setAssessmentStatus(
      dosenId,
      created.id,
      "published",
    );

    // 3. Student paper MUST NOT leak correctOption or explanation
    const paper = await services.assessments.getQuizPaperForStudent(
      mhsId,
      created.id,
    );
    assert.equal(paper.questions.length, 2);
    for (const q of paper.questions) {
      assert.equal("correctOption" in q, false);
      assert.equal("explanation" in q, false);
    }

    // 4. Assigned student scores 100% (2/2) & unassigned student scores 50% (1/2)
    const mhsAttempt = await services.assessments.submitAttempt(
      mhsId,
      created.id,
      {
        answers: {
          [q1.id]: "A",
          [q2.id]: "B",
        },
      },
    );
    assert.equal(mhsAttempt.score, 100);
    assert.equal(mhsAttempt.passed, true);

    const otherAttempt = await services.assessments.submitAttempt(
      tempUnassignedMhsId,
      created.id,
      {
        answers: {
          [q1.id]: "A",
          [q2.id]: "C",
        },
      },
    );
    assert.equal(otherAttempt.score, 50);
    assert.equal(otherAttempt.passed, true);

    // 5. Dosen evaluation recap for this assessment only shows assigned student (Serenity)
    const dosenRecap = await services.assessments.listEvaluationAttempts(
      dosenId,
      { assessmentId: created.id },
    );
    assert.equal(dosenRecap.total, 1);
    assert.equal(dosenRecap.items[0]?.studentId, mhsId);

    // Dosen blocked from reading unassigned student's attempt detail
    await assert.rejects(
      () => services.assessments.getAttemptResult(dosenId, otherAttempt.id),
      ForbiddenError,
    );

    // Admin sees both attempts on this assessment
    const adminRecap = await services.assessments.listEvaluationAttempts(
      adminId,
      { assessmentId: created.id },
    );
    assert.equal(adminRecap.total, 2);

    // 6. Deleting assessment cascades questions, attempts, and answers cleanly in MySQL
    await services.assessments.deleteAssessment(adminId, created.id);
    createdAssessmentId = null;
  } finally {
    if (createdAssessmentId) {
      await database
        .delete(assessments)
        .where(eq(assessments.id, createdAssessmentId));
    }
    await database.delete(users).where(eq(users.id, tempUnassignedMhsId));
    await pool.end();
  }
});
