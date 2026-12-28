import type { DatabaseUuid } from "@/types/identity";

export interface StudentCaseAnalysis {
  id: DatabaseUuid;
  /** Null only for local mock cases without a known database mapping. */
  caseStudyId: DatabaseUuid | null;
  caseStudyLegacyId: string;
  studentId: DatabaseUuid;
  /** Display-only snapshot; studentId is the identity key. */
  studentName: string;
  answers: Record<string, string>;
  reflection: string;
  status: "saved";
  createdAt: string;
  updatedAt: string;
}

export interface SubmittedCaseAnalysisView {
  id: DatabaseUuid;
  caseStudyId: DatabaseUuid;
  studentId: DatabaseUuid;
  studentName: string;
  studentEmail: string;
  studentInitials: string;
  answers: Record<string, string>;
  reflection: string;
  status: "saved";
  createdAtIso: string;
  updatedAtIso: string;
}

export type {
  DatabaseStudentCaseAnalysis,
  NewDatabaseStudentCaseAnalysis,
} from "@/types/database";
