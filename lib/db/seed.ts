import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "@/lib/db/schema";
import {
  assessmentAnswers,
  assessmentAttempts,
  assessmentQuestions,
  assessments,
  caseStudies,
  children,
  discussionMessages,
  discussionRooms,
  familyEmpowermentPlans,
  familyGuides,
  learningMaterials,
  lecturerStudentAssignments,
  screeningRecords,
  screeningReviews,
  users,
} from "@/lib/db/schema";
import {
  buildInitialSeedData,
  DEFAULT_SEED_PASSWORD,
} from "@/lib/db/seed-data";

dotenv.config({ path: [".env.development.local", ".env"] });

async function runSeed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL belum diatur. Pastikan file .env sudah dikonfigurasi.",
    );
  }

  const seedPassword =
    process.env.SEED_DEFAULT_PASSWORD?.trim() || DEFAULT_SEED_PASSWORD;
  const seedData = await buildInitialSeedData(seedPassword);

  const pool = mysql.createPool(databaseUrl);
  const database = drizzle({ client: pool, mode: "default", schema });

  try {
    for (const account of seedData.users) {
      await database
        .insert(users)
        .values(account)
        .onDuplicateKeyUpdate({
          set: {
            name: account.name,
            email: account.email,
            passwordHash: account.passwordHash,
            role: account.role,
          },
        });
    }

    for (const assignment of seedData.assignments) {
      await database
        .insert(lecturerStudentAssignments)
        .values(assignment)
        .onDuplicateKeyUpdate({
          set: {
            lecturerId: assignment.lecturerId,
            studentId: assignment.studentId,
          },
        });
    }

    for (const child of seedData.children) {
      await database
        .insert(children)
        .values(child)
        .onDuplicateKeyUpdate({
          set: {
            childCode: child.childCode,
            name: child.name,
            birthDate: child.birthDate,
            gender: child.gender,
            ownerStudentId: child.ownerStudentId,
          },
        });
    }

    for (const record of seedData.screeningRecords) {
      await database
        .insert(screeningRecords)
        .values(record)
        .onDuplicateKeyUpdate({
          set: {
            childId: record.childId,
            studentId: record.studentId,
            examinationDate: record.examinationDate,
            weight: record.weight,
            height: record.height,
            measurementMethod: record.measurementMethod,
            breastfeedingHistory: record.breastfeedingHistory,
            dietaryPattern: record.dietaryPattern,
            diseaseHistory: record.diseaseHistory,
            sanitationCondition: record.sanitationCondition,
            socioeconomicCondition: record.socioeconomicCondition,
            observationNotes: record.observationNotes,
            reviewStatus: record.reviewStatus,
          },
        });
    }

    for (const review of seedData.screeningReviews) {
      await database
        .insert(screeningReviews)
        .values(review)
        .onDuplicateKeyUpdate({
          set: {
            screeningId: review.screeningId,
            lecturerId: review.lecturerId,
            feedback: review.feedback,
            riskFactorFeedback: review.riskFactorFeedback,
            recommendation: review.recommendation,
            followUpQuestions: review.followUpQuestions,
            status: review.status,
          },
        });
    }

    for (const material of seedData.learningMaterials) {
      const existingRows = await database
        .select({
          id: learningMaterials.id,
          fileUrl: learningMaterials.fileUrl,
        })
        .from(learningMaterials)
        .where(eq(learningMaterials.id, material.id))
        .limit(1);
      const existing = existingRows[0];
      const hasCustomUploadedPdf = Boolean(
        existing?.fileUrl?.includes("?key="),
      );

      await database
        .insert(learningMaterials)
        .values(material)
        .onDuplicateKeyUpdate({
          set: {
            slug: material.slug,
            title: material.title,
            description: material.description,
            fullDescription: material.fullDescription,
            category: material.category,
            authorId: material.authorId,
            authorName: material.authorName,
            publishedAt: material.publishedAt,
            readingDuration: material.readingDuration,
            summary: material.summary,
            ...(hasCustomUploadedPdf
              ? {}
              : {
                  documentType: material.documentType,
                  fileName: material.fileName,
                  fileSize: material.fileSize,
                  fileUrl: material.fileUrl,
                }),
          },
        });
    }

    for (const study of seedData.caseStudies) {
      await database
        .insert(caseStudies)
        .values(study)
        .onDuplicateKeyUpdate({
          set: {
            slug: study.slug,
            title: study.title,
            description: study.description,
            category: study.category,
            difficulty: study.difficulty,
            authorId: study.authorId,
            authorName: study.authorName,
            publishedAt: study.publishedAt,
            estimatedDuration: study.estimatedDuration,
            background: study.background,
            caseDescription: study.caseDescription,
            supportingData: study.supportingData,
            riskFactors: study.riskFactors,
            analysisQuestions: study.analysisQuestions,
            discussion: study.discussion,
            recommendations: study.recommendations,
            references: study.references,
            status: study.status,
          },
        });
    }

    for (const room of seedData.discussionRooms) {
      await database
        .insert(discussionRooms)
        .values(room)
        .onDuplicateKeyUpdate({
          set: {
            title: room.title,
            description: room.description,
            topic: room.topic,
            createdBy: room.createdBy,
          },
        });
    }

    for (const message of seedData.discussionMessages) {
      await database
        .insert(discussionMessages)
        .values(message)
        .onDuplicateKeyUpdate({
          set: {
            roomId: message.roomId,
            senderId: message.senderId,
            messageType: message.messageType,
            content: message.content,
          },
        });
    }

    for (const quiz of seedData.assessments) {
      await database
        .insert(assessments)
        .values(quiz)
        .onDuplicateKeyUpdate({
          set: {
            title: quiz.title,
            description: quiz.description,
            category: quiz.category,
            durationMinutes: quiz.durationMinutes,
            passingScore: quiz.passingScore,
            status: quiz.status,
            createdBy: quiz.createdBy,
          },
        });
    }

    for (const question of seedData.assessmentQuestions) {
      await database
        .insert(assessmentQuestions)
        .values(question)
        .onDuplicateKeyUpdate({
          set: {
            assessmentId: question.assessmentId,
            orderIndex: question.orderIndex,
            questionText: question.questionText,
            optionA: question.optionA,
            optionB: question.optionB,
            optionC: question.optionC,
            optionD: question.optionD,
            correctOption: question.correctOption,
            explanation: question.explanation,
          },
        });
    }

    for (const attempt of seedData.assessmentAttempts) {
      await database
        .insert(assessmentAttempts)
        .values(attempt)
        .onDuplicateKeyUpdate({
          set: {
            assessmentId: attempt.assessmentId,
            studentId: attempt.studentId,
            score: attempt.score,
            correctCount: attempt.correctCount,
            totalQuestions: attempt.totalQuestions,
            passed: attempt.passed,
            submittedAt: attempt.submittedAt,
          },
        });
    }

    for (const answer of seedData.assessmentAnswers) {
      await database
        .insert(assessmentAnswers)
        .values(answer)
        .onDuplicateKeyUpdate({
          set: {
            attemptId: answer.attemptId,
            questionId: answer.questionId,
            selectedOption: answer.selectedOption,
            isCorrect: answer.isCorrect,
          },
        });
    }

    for (const guide of seedData.familyGuides) {
      await database
        .insert(familyGuides)
        .values(guide)
        .onDuplicateKeyUpdate({
          set: {
            title: guide.title,
            category: guide.category,
            targetAudience: guide.targetAudience,
            summary: guide.summary,
            actionSteps: guide.actionSteps,
            createdBy: guide.createdBy,
          },
        });
    }

    for (const plan of seedData.familyEmpowermentPlans) {
      await database
        .insert(familyEmpowermentPlans)
        .values(plan)
        .onDuplicateKeyUpdate({
          set: {
            childId: plan.childId,
            studentId: plan.studentId,
            guardianName: plan.guardianName,
            checklistAsiMpasi: plan.checklistAsiMpasi,
            checklistImunisasi: plan.checklistImunisasi,
            checklistSanitasiAir: plan.checklistSanitasiAir,
            checklistPhbs: plan.checklistPhbs,
            checklistPosyandu: plan.checklistPosyandu,
            actionPlan: plan.actionPlan,
            familyCommitment: plan.familyCommitment,
            followUpDate: plan.followUpDate,
            status: plan.status,
          },
        });
    }

    console.log("Database seed StuntEdu berhasil dijalankan:");
    for (const account of seedData.users) {
      console.log(`- [${account.role}] ${account.email} (id: ${account.id})`);
    }
    console.log(
      `- Relasi dosen-mahasiswa tersinkronisasi: ${seedData.assignments.length} data`,
    );
    console.log(
      `- Profil anak awal tersinkronisasi: ${seedData.children.length} profil`,
    );
    console.log(
      `- Catatan skrining awal tersinkronisasi: ${seedData.screeningRecords.length} pemeriksaan`,
    );
    console.log(
      `- Review akademik awal tersinkronisasi: ${seedData.screeningReviews.length} review`,
    );
    console.log(
      `- Materi pembelajaran awal tersinkronisasi: ${seedData.learningMaterials.length} materi`,
    );
    console.log(
      `- Studi kasus awal tersinkronisasi: ${seedData.caseStudies.length} studi kasus`,
    );
    console.log(
      `- Ruang diskusi awal tersinkronisasi: ${seedData.discussionRooms.length} ruang (${seedData.discussionMessages.length} pesan)`,
    );
    console.log(
      `- Evaluasi pembelajaran awal tersinkronisasi: ${seedData.assessments.length} kuis (${seedData.assessmentQuestions.length} soal, ${seedData.assessmentAttempts.length} riwayat pengerjaan)`,
    );
    console.log(
      `- Family Empowerment awal tersinkronisasi: ${seedData.familyGuides.length} panduan keluarga, ${seedData.familyEmpowermentPlans.length} rencana pendampingan`,
    );
  } finally {
    await pool.end();
  }
}

runSeed().catch((error: unknown) => {
  console.error("Gagal menjalankan database seeder:", error);
  process.exitCode = 1;
});
