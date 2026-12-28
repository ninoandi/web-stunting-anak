import { createHash } from "node:crypto";
import { hashPassword } from "@/lib/auth/password";
import {
  getLecturerStudentAssignmentMappings,
  resolveCaseStudySlug,
  resolveChildCode,
  resolveLegacyChildId,
  resolveLegacyReviewId,
  resolveLegacyScreeningId,
  resolveMaterialSlug,
  resolveUserReference,
} from "@/lib/migrations/identity-mapping";
import {
  initialAssessmentAttempts,
  initialAssessments,
} from "@/lib/mock-data/assessments";
import { caseStudies as mockCaseStudies } from "@/lib/mock-data/case-studies";
import { childProfiles as mockChildProfiles } from "@/lib/mock-data/children";
import {
  initialDiscussionMessages,
  initialDiscussionRooms,
} from "@/lib/mock-data/discussions";
import {
  initialFamilyEmpowermentPlans,
  initialFamilyGuides,
} from "@/lib/mock-data/family-empowerment";
import { learningMaterials as mockLearningMaterials } from "@/lib/mock-data/materials";
import { screeningReviews as mockScreeningReviews } from "@/lib/mock-data/screening-reviews";
import { screeningRecords as mockScreeningRecords } from "@/lib/mock-data/screenings";
import { mockUsersByRole } from "@/lib/mock-data/users";
import type {
  NewDatabaseAssessment,
  NewDatabaseAssessmentAnswer,
  NewDatabaseAssessmentAttempt,
  NewDatabaseAssessmentQuestion,
  NewDatabaseCaseStudy,
  NewDatabaseChild,
  NewDatabaseDiscussionMessage,
  NewDatabaseDiscussionRoom,
  NewDatabaseFamilyEmpowermentPlan,
  NewDatabaseFamilyGuide,
  NewDatabaseLearningMaterial,
  NewDatabaseLecturerStudentAssignment,
  NewDatabaseScreeningRecord,
  NewDatabaseScreeningReview,
  NewDatabaseUser,
} from "@/types/database";
import { databaseUuid, type DatabaseUuid } from "@/types/identity";
import { userRoles } from "@/types/user";

export const DEFAULT_SEED_PASSWORD = "StuntEdu2026!";

function deterministicUuid(seedKey: string): DatabaseUuid {
  const bytes = Buffer.from(
    createHash("sha1").update(seedKey).digest().subarray(0, 16),
  );
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = bytes.toString("hex");
  return databaseUuid(
    `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`,
  );
}

export async function buildInitialSeedData(
  plainPassword: string = DEFAULT_SEED_PASSWORD,
): Promise<{
  users: Array<
    Pick<NewDatabaseUser, "id" | "name" | "email" | "passwordHash" | "role"> & {
      id: DatabaseUuid;
    }
  >;
  assignments: Array<
    Pick<
      NewDatabaseLecturerStudentAssignment,
      "id" | "lecturerId" | "studentId"
    > & {
      id: DatabaseUuid;
    }
  >;
  children: Array<
    Omit<NewDatabaseChild, "createdAt" | "updatedAt"> & {
      id: DatabaseUuid;
      ownerStudentId: DatabaseUuid | null;
    }
  >;
  screeningRecords: Array<
    Omit<NewDatabaseScreeningRecord, "createdAt" | "updatedAt"> & {
      id: DatabaseUuid;
    }
  >;
  screeningReviews: Array<
    Omit<NewDatabaseScreeningReview, "createdAt" | "updatedAt"> & {
      id: DatabaseUuid;
    }
  >;
  learningMaterials: Array<
    Omit<NewDatabaseLearningMaterial, "createdAt" | "updatedAt"> & {
      id: DatabaseUuid;
    }
  >;
  caseStudies: Array<
    Omit<NewDatabaseCaseStudy, "createdAt" | "updatedAt"> & {
      id: DatabaseUuid;
    }
  >;
  discussionRooms: Array<
    NewDatabaseDiscussionRoom & {
      id: DatabaseUuid;
      createdAt: Date;
      updatedAt: Date;
    }
  >;
  discussionMessages: Array<
    NewDatabaseDiscussionMessage & {
      id: DatabaseUuid;
      createdAt: Date;
      updatedAt: Date;
    }
  >;
  assessments: Array<
    NewDatabaseAssessment & {
      id: DatabaseUuid;
      createdAt: Date;
      updatedAt: Date;
    }
  >;
  assessmentQuestions: Array<
    NewDatabaseAssessmentQuestion & {
      id: DatabaseUuid;
      createdAt: Date;
      updatedAt: Date;
    }
  >;
  assessmentAttempts: Array<
    NewDatabaseAssessmentAttempt & {
      id: DatabaseUuid;
      submittedAt: Date;
      createdAt: Date;
    }
  >;
  assessmentAnswers: Array<
    NewDatabaseAssessmentAnswer & {
      id: DatabaseUuid;
    }
  >;
  familyGuides: Array<
    NewDatabaseFamilyGuide & {
      id: DatabaseUuid;
      createdAt: Date;
      updatedAt: Date;
    }
  >;
  familyEmpowermentPlans: Array<
    NewDatabaseFamilyEmpowermentPlan & {
      id: DatabaseUuid;
      createdAt: Date;
      updatedAt: Date;
    }
  >;
}> {
  const passwordHash = await hashPassword(plainPassword);

  const users = userRoles.map((role) => {
    const account = mockUsersByRole[role];
    return {
      id: account.id,
      name: account.name,
      email: account.email.trim().toLowerCase(),
      passwordHash,
      role: account.role,
    };
  });

  const assignments = getLecturerStudentAssignmentMappings()
    .filter((item) => item.status === "mapped")
    .map((item) => ({
      id: deterministicUuid(
        `stuntedu:lecturer-student:${item.lecturerId}:${item.studentId}`,
      ),
      lecturerId: item.lecturerId,
      studentId: item.studentId,
    }));

  // Map screenings whose studentId resolves to a real seeded account (never inventing unmapped mock users)
  const ownerStudentByChildUuid = new Map<DatabaseUuid, DatabaseUuid>();
  const screeningRecords: Array<
    Omit<NewDatabaseScreeningRecord, "createdAt" | "updatedAt"> & {
      id: DatabaseUuid;
    }
  > = [];

  for (const item of mockScreeningRecords) {
    const studentRes = resolveUserReference(item.studentId);
    const childRes = resolveLegacyChildId(item.childId);
    const screeningRes = resolveLegacyScreeningId(item.id);

    if (
      studentRes.status !== "mapped" ||
      childRes.status !== "mapped" ||
      screeningRes.status !== "mapped"
    ) {
      continue;
    }

    if (!ownerStudentByChildUuid.has(childRes.databaseId)) {
      ownerStudentByChildUuid.set(childRes.databaseId, studentRes.databaseId);
    }

    screeningRecords.push({
      id: screeningRes.databaseId,
      childId: childRes.databaseId,
      studentId: studentRes.databaseId,
      examinationDate: item.examinationDate,
      weight: item.weight,
      height: item.height,
      measurementMethod: item.measurementMethod,
      breastfeedingHistory: item.breastfeedingHistory,
      dietaryPattern: item.dietaryPattern,
      diseaseHistory: item.diseaseHistory,
      sanitationCondition: item.sanitationCondition,
      socioeconomicCondition: item.socioeconomicCondition,
      observationNotes: item.observationNotes,
      reviewStatus: item.reviewStatus,
    });
  }

  const children = mockChildProfiles.map((child) => {
    const codeResolution = resolveChildCode(child.code);
    const id =
      codeResolution.status === "mapped"
        ? codeResolution.databaseId
        : deterministicUuid(`stuntedu:child:${child.code}`);

    return {
      id,
      childCode: child.code,
      name: child.name,
      birthDate: child.birthDate,
      gender: child.gender,
      ownerStudentId: ownerStudentByChildUuid.get(id) ?? null,
    };
  });

  const seededScreeningIds = new Set(screeningRecords.map((item) => item.id));
  const screeningReviews: Array<
    Omit<NewDatabaseScreeningReview, "createdAt" | "updatedAt"> & {
      id: DatabaseUuid;
    }
  > = [];

  for (const review of mockScreeningReviews) {
    const reviewRes = resolveLegacyReviewId(review.id);
    const screeningRes = resolveLegacyScreeningId(review.screeningId);
    const lecturerRes = resolveUserReference(review.lecturerId);

    if (
      reviewRes.status !== "mapped" ||
      screeningRes.status !== "mapped" ||
      lecturerRes.status !== "mapped" ||
      !seededScreeningIds.has(screeningRes.databaseId)
    ) {
      continue;
    }

    screeningReviews.push({
      id: reviewRes.databaseId,
      screeningId: screeningRes.databaseId,
      lecturerId: lecturerRes.databaseId,
      feedback: review.feedback,
      riskFactorFeedback: review.riskFactorFeedback,
      recommendation: review.recommendation,
      followUpQuestions: review.followUpQuestions,
      status: review.status,
    });
  }

  const seededDosen = mockUsersByRole.dosen;
  const learningMaterials = mockLearningMaterials.map((item) => {
    const slugResolution = resolveMaterialSlug(item.slug);
    const id =
      slugResolution.status === "mapped"
        ? slugResolution.databaseId
        : deterministicUuid(`stuntedu:learning-material:${item.slug}`);
    const isSeededDosenAuthor = item.author.trim() === seededDosen.name;

    return {
      id,
      slug: item.slug,
      title: item.title,
      description: item.description,
      fullDescription: item.fullDescription,
      category: item.category,
      authorId: isSeededDosenAuthor ? seededDosen.id : null,
      authorName: item.author,
      publishedAt: item.publishedAt,
      readingDuration: item.readingDuration,
      summary: item.summary,
      documentType: item.documentType,
      fileName: item.fileName ?? null,
      fileSize: item.fileSize ?? null,
      fileUrl: item.fileUrl ?? null,
    };
  });

  const caseStudies = mockCaseStudies.map((item) => {
    const slugResolution = resolveCaseStudySlug(item.slug);
    const id =
      slugResolution.status === "mapped"
        ? slugResolution.databaseId
        : deterministicUuid(`stuntedu:case-study:${item.slug}`);
    const isSeededDosenAuthor = item.author.trim() === seededDosen.name;

    return {
      id,
      slug: item.slug,
      title: item.title,
      description: item.description,
      category: item.category,
      difficulty: item.difficulty,
      authorId: isSeededDosenAuthor ? seededDosen.id : null,
      authorName: item.author,
      publishedAt: item.publishedAt,
      estimatedDuration: item.estimatedDuration,
      background: item.background,
      caseDescription: item.caseDescription,
      supportingData: item.supportingData,
      riskFactors: item.riskFactors,
      analysisQuestions: item.analysisQuestions,
      discussion: item.discussion,
      recommendations: item.recommendations,
      references: item.references,
      status: "published" as const,
    };
  });

  const roomIdBySeedKey = new Map<string, DatabaseUuid>();
  const discussionRooms = initialDiscussionRooms.map((item) => {
    const id = deterministicUuid(`stuntedu:discussion-room:${item.seedKey}`);
    roomIdBySeedKey.set(item.seedKey, id);

    return {
      id,
      title: item.title,
      description: item.description,
      topic: item.topic,
      createdBy: mockUsersByRole[item.creatorRole].id,
      isLocked: item.isLocked,
      createdAt: new Date(item.createdAtIso),
      updatedAt: new Date(item.updatedAtIso),
    };
  });

  const discussionMessages = initialDiscussionMessages.map((item) => {
    const roomId = roomIdBySeedKey.get(item.roomSeedKey);
    if (!roomId) {
      throw new Error(`Missing room seed key ${item.roomSeedKey}`);
    }
    const createdAt = new Date(item.createdAtIso);

    return {
      id: deterministicUuid(`stuntedu:discussion-message:${item.seedKey}`),
      roomId,
      senderId: mockUsersByRole[item.senderRole].id,
      messageType: item.messageType,
      content: item.content,
      createdAt,
      updatedAt: createdAt,
    };
  });

  const assessmentBySeedKey = new Map<
    string,
    {
      id: DatabaseUuid;
      passingScore: number;
      questions: Array<{
        seedKey: string;
        id: DatabaseUuid;
        correctOption: "A" | "B" | "C" | "D";
      }>;
    }
  >();

  const assessments: Array<
    NewDatabaseAssessment & {
      id: DatabaseUuid;
      createdAt: Date;
      updatedAt: Date;
    }
  > = [];
  const assessmentQuestions: Array<
    NewDatabaseAssessmentQuestion & {
      id: DatabaseUuid;
      createdAt: Date;
      updatedAt: Date;
    }
  > = [];

  for (const quiz of initialAssessments) {
    const assessmentId = deterministicUuid(
      `stuntedu:assessment:${quiz.seedKey}`,
    );
    const createdAt = new Date(quiz.createdAtIso);
    const updatedAt = new Date(quiz.updatedAtIso);

    assessments.push({
      id: assessmentId,
      title: quiz.title,
      description: quiz.description,
      category: quiz.category,
      durationMinutes: quiz.durationMinutes,
      passingScore: quiz.passingScore,
      status: quiz.status,
      createdBy: mockUsersByRole[quiz.creatorRole].id,
      createdAt,
      updatedAt,
    });

    const mappedQuestions: Array<{
      seedKey: string;
      id: DatabaseUuid;
      correctOption: "A" | "B" | "C" | "D";
    }> = [];

    for (const q of quiz.questions) {
      const questionId = deterministicUuid(
        `stuntedu:assessment-question:${quiz.seedKey}:${q.seedKey}`,
      );
      assessmentQuestions.push({
        id: questionId,
        assessmentId,
        orderIndex: q.orderIndex,
        questionText: q.questionText,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctOption: q.correctOption,
        explanation: q.explanation,
        createdAt,
        updatedAt,
      });
      mappedQuestions.push({
        seedKey: q.seedKey,
        id: questionId,
        correctOption: q.correctOption,
      });
    }

    assessmentBySeedKey.set(quiz.seedKey, {
      id: assessmentId,
      passingScore: quiz.passingScore,
      questions: mappedQuestions,
    });
  }

  const assessmentAttempts: Array<
    NewDatabaseAssessmentAttempt & {
      id: DatabaseUuid;
      submittedAt: Date;
      createdAt: Date;
    }
  > = [];
  const assessmentAnswers: Array<
    NewDatabaseAssessmentAnswer & {
      id: DatabaseUuid;
    }
  > = [];

  for (const att of initialAssessmentAttempts) {
    const targetQuiz = assessmentBySeedKey.get(att.assessmentSeedKey);
    if (!targetQuiz) {
      throw new Error(`Missing assessment seed key ${att.assessmentSeedKey}`);
    }

    const attemptId = deterministicUuid(
      `stuntedu:assessment-attempt:${att.seedKey}`,
    );
    const submittedAt = new Date(att.submittedAtIso);
    let correctCount = 0;

    for (const q of targetQuiz.questions) {
      const selectedOption = att.selectedByQuestionSeedKey[q.seedKey] ?? "A";
      const isCorrect = selectedOption === q.correctOption;
      if (isCorrect) {
        correctCount += 1;
      }
      assessmentAnswers.push({
        id: deterministicUuid(
          `stuntedu:assessment-answer:${att.seedKey}:${q.seedKey}`,
        ),
        attemptId,
        questionId: q.id,
        selectedOption,
        isCorrect,
      });
    }

    const totalQuestions = targetQuiz.questions.length;
    const score = Math.round((correctCount / totalQuestions) * 100);
    const passed = score >= targetQuiz.passingScore;

    assessmentAttempts.push({
      id: attemptId,
      assessmentId: targetQuiz.id,
      studentId: mockUsersByRole[att.studentRole].id,
      score,
      correctCount,
      totalQuestions,
      passed,
      submittedAt,
      createdAt: submittedAt,
    });
  }

  const familyGuides = initialFamilyGuides.map((guide) => ({
    id: deterministicUuid(`stuntedu:family-guide:${guide.seedKey}`),
    title: guide.title,
    category: guide.category,
    targetAudience: guide.targetAudience,
    summary: guide.summary,
    actionSteps: guide.actionSteps,
    createdBy: mockUsersByRole[guide.creatorRole].id,
    createdAt: new Date(guide.createdAtIso),
    updatedAt: new Date(guide.updatedAtIso),
  }));

  const familyEmpowermentPlans = initialFamilyEmpowermentPlans.map((plan) => {
    const childRes = resolveChildCode(plan.childCode);
    if (childRes.status !== "mapped") {
      throw new Error(
        `Missing child code mapping ${plan.childCode} for family empowerment seed`,
      );
    }

    return {
      id: deterministicUuid(`stuntedu:family-plan:${plan.seedKey}`),
      childId: childRes.databaseId,
      studentId: mockUsersByRole[plan.studentRole].id,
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
      createdAt: new Date(plan.createdAtIso),
      updatedAt: new Date(plan.updatedAtIso),
    };
  });

  return {
    users,
    assignments,
    children,
    screeningRecords,
    screeningReviews,
    learningMaterials,
    caseStudies,
    discussionRooms,
    discussionMessages,
    assessments,
    assessmentQuestions,
    assessmentAttempts,
    assessmentAnswers,
    familyGuides,
    familyEmpowermentPlans,
  };
}
