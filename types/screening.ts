export type ChildGender = "male" | "female";

export type MeasurementMethod = "lying" | "standing";

export type ScreeningReviewStatus =
  | "pending"
  | "reviewed"
  | "revision_requested";

export interface ChildProfile {
  /** Database child records use a UUID `id`. */
  id: string;
  code: string;
  name: string;
  birthDate: string;
  gender: ChildGender;
  ownerStudentId?: string | null;
}

export type ScreeningStudentOption = {
  id: string;
  name: string;
  email: string;
};

export type NewChildProfile = Omit<ChildProfile, "id">;

export interface ScreeningRecord {
  /** Legacy frontend key; database records use a UUID `id`. */
  id: string;
  /** Legacy child key. Resolve it through the child-code identity mapping. */
  childId: string;
  /** Legacy email/alias in mock data; database records use a UUID. */
  studentId: string;
  /** Display-only value retained by the mock workflow. */
  studentName: string;
  examinationDate: string;
  weight: number; // kg
  height: number; // cm
  measurementMethod: MeasurementMethod;
  breastfeedingHistory: string;
  dietaryPattern: string;
  diseaseHistory: string;
  sanitationCondition: string;
  socioeconomicCondition: string;
  observationNotes: string;
  reviewStatus: ScreeningReviewStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ScreeningReview {
  /** Legacy frontend key; database reviews use a UUID `id`. */
  id: string;
  /** Legacy screening key; database reviews use a UUID. */
  screeningId: string;
  /** Legacy email in mock data; database reviews use a UUID. */
  lecturerId: string;
  /** Display-only value retained by the mock workflow. */
  lecturerName: string;
  feedback: string;
  riskFactorFeedback: string;
  recommendation: string;
  followUpQuestions: string;
  status: ScreeningReviewStatus;
  createdAt: string;
  updatedAt: string;
}

export type NewScreeningReview = Omit<
  ScreeningReview,
  "id" | "lecturerId" | "lecturerName" | "createdAt" | "updatedAt"
>;

export type NewScreeningRecord = Omit<
  ScreeningRecord,
  "id" | "createdAt" | "updatedAt"
>;

export type ScreeningRecordUpdate = Partial<NewScreeningRecord>;

export type {
  DatabaseChild,
  DatabaseScreeningRecord,
  DatabaseScreeningReview,
  NewDatabaseChild,
  NewDatabaseScreeningRecord,
  NewDatabaseScreeningReview,
} from "@/types/database";
