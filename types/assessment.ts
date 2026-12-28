import type { UserRole } from "./user";

export const assessmentCategories = [
  "konsep_stunting",
  "antropometri",
  "gizi_mpasi",
  "edukasi_keluarga",
] as const;

export type AssessmentCategory = (typeof assessmentCategories)[number];

export const assessmentStatuses = ["draft", "published"] as const;

export type AssessmentStatus = (typeof assessmentStatuses)[number];

export const assessmentOptionKeys = ["A", "B", "C", "D"] as const;

export type AssessmentOptionKey = (typeof assessmentOptionKeys)[number];

export const assessmentCategoryLabels: Record<AssessmentCategory, string> = {
  konsep_stunting: "Konsep Stunting",
  antropometri: "Antropometri",
  gizi_mpasi: "Gizi & MPASI",
  edukasi_keluarga: "Edukasi Keluarga",
};

export const assessmentStatusLabels: Record<AssessmentStatus, string> = {
  draft: "Draf",
  published: "Terbit",
};

export function isAssessmentCategory(
  value: unknown,
): value is AssessmentCategory {
  return assessmentCategories.some((item) => item === value);
}

export function isAssessmentStatus(value: unknown): value is AssessmentStatus {
  return assessmentStatuses.some((item) => item === value);
}

export function isAssessmentOptionKey(
  value: unknown,
): value is AssessmentOptionKey {
  return assessmentOptionKeys.some((item) => item === value);
}

export type AssessmentSummaryView = {
  id: string;
  title: string;
  description: string;
  category: AssessmentCategory;
  durationMinutes: number;
  passingScore: number;
  status: AssessmentStatus;
  createdBy: string;
  creatorName: string;
  creatorRole: UserRole;
  questionCount: number;
  attemptCount: number;
  createdAtIso: string;
  updatedAtIso: string;
};

/**
 * Student-safe question payload: NEVER contains `correctOption` or `explanation`
 * prior to attempt submission.
 */
export type StudentQuizQuestionView = {
  id: string;
  assessmentId: string;
  orderIndex: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
};

export type ManagedQuestionView = StudentQuizQuestionView & {
  correctOption: AssessmentOptionKey;
  explanation: string;
  createdAtIso: string;
  updatedAtIso: string;
};

export type GradedQuestionReviewView = {
  questionId: string;
  orderIndex: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  selectedOption: AssessmentOptionKey;
  correctOption: AssessmentOptionKey;
  isCorrect: boolean;
  explanation: string;
};

export type AssessmentAttemptSummaryView = {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  assessmentCategory: AssessmentCategory;
  passingScore: number;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentInitials: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  submittedAtIso: string;
};

export type AssessmentAttemptDetailView = AssessmentAttemptSummaryView & {
  reviews: GradedQuestionReviewView[];
};

export type EvaluationOverviewStats = {
  totalAttempts: number;
  uniqueStudents: number;
  averageScore: number;
  passRate: number;
  passedCount: number;
};

export type StudentCatalogAssessmentView = AssessmentSummaryView & {
  myAttemptCount: number;
  latestAttempt: AssessmentAttemptSummaryView | null;
  bestScore: number | null;
  hasPassed: boolean;
};
