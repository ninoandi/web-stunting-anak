import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type {
  aiConversations,
  aiMessages,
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
  studentCaseAnalyses,
  users,
} from "@/lib/db/schema";

export type DatabaseUser = InferSelectModel<typeof users>;
export type NewDatabaseUser = InferInsertModel<typeof users>;

export type DatabaseLecturerStudentAssignment = InferSelectModel<
  typeof lecturerStudentAssignments
>;
export type NewDatabaseLecturerStudentAssignment = InferInsertModel<
  typeof lecturerStudentAssignments
>;

export type DatabaseChild = InferSelectModel<typeof children>;
export type NewDatabaseChild = InferInsertModel<typeof children>;

export type DatabaseScreeningRecord = InferSelectModel<
  typeof screeningRecords
>;
export type NewDatabaseScreeningRecord = InferInsertModel<
  typeof screeningRecords
>;

export type DatabaseAIConversation = InferSelectModel<typeof aiConversations>;
export type NewDatabaseAIConversation = InferInsertModel<
  typeof aiConversations
>;

export type DatabaseAIMessage = InferSelectModel<typeof aiMessages>;
export type NewDatabaseAIMessage = InferInsertModel<typeof aiMessages>;

export type DatabaseScreeningReview = InferSelectModel<typeof screeningReviews>;
export type NewDatabaseScreeningReview = InferInsertModel<
  typeof screeningReviews
>;

export type DatabaseLearningMaterial = InferSelectModel<
  typeof learningMaterials
>;
export type NewDatabaseLearningMaterial = InferInsertModel<
  typeof learningMaterials
>;

export type DatabaseCaseStudy = InferSelectModel<typeof caseStudies>;
export type NewDatabaseCaseStudy = InferInsertModel<typeof caseStudies>;

export type DatabaseStudentCaseAnalysis = InferSelectModel<
  typeof studentCaseAnalyses
>;
export type NewDatabaseStudentCaseAnalysis = InferInsertModel<
  typeof studentCaseAnalyses
>;

export type DatabaseDiscussionRoom = InferSelectModel<typeof discussionRooms>;
export type NewDatabaseDiscussionRoom = InferInsertModel<
  typeof discussionRooms
>;

export type DatabaseDiscussionMessage = InferSelectModel<
  typeof discussionMessages
>;
export type NewDatabaseDiscussionMessage = InferInsertModel<
  typeof discussionMessages
>;

export type DatabaseAssessment = InferSelectModel<typeof assessments>;
export type NewDatabaseAssessment = InferInsertModel<typeof assessments>;

export type DatabaseAssessmentQuestion = InferSelectModel<
  typeof assessmentQuestions
>;
export type NewDatabaseAssessmentQuestion = InferInsertModel<
  typeof assessmentQuestions
>;

export type DatabaseAssessmentAttempt = InferSelectModel<
  typeof assessmentAttempts
>;
export type NewDatabaseAssessmentAttempt = InferInsertModel<
  typeof assessmentAttempts
>;

export type DatabaseAssessmentAnswer = InferSelectModel<
  typeof assessmentAnswers
>;
export type NewDatabaseAssessmentAnswer = InferInsertModel<
  typeof assessmentAnswers
>;

export type DatabaseFamilyGuide = InferSelectModel<typeof familyGuides>;
export type NewDatabaseFamilyGuide = InferInsertModel<typeof familyGuides>;

export type DatabaseFamilyEmpowermentPlan = InferSelectModel<
  typeof familyEmpowermentPlans
>;
export type NewDatabaseFamilyEmpowermentPlan = InferInsertModel<
  typeof familyEmpowermentPlans
>;
