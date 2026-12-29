import type {
  DatabaseAIConversation,
  DatabaseAIMessage,
  DatabaseAssessment,
  DatabaseAssessmentAnswer,
  DatabaseAssessmentAttempt,
  DatabaseAssessmentQuestion,
  DatabaseCaseStudy,
  DatabaseChild,
  DatabaseDiscussionMessage,
  DatabaseDiscussionRoom,
  DatabaseFamilyEmpowermentPlan,
  DatabaseFamilyGuide,
  DatabaseLearningMaterial,
  DatabaseScreeningRecord,
  DatabaseScreeningReview,
  DatabaseStudentCaseAnalysis,
  DatabaseUser,
} from "@/types/database";
import type { DatabaseUuid } from "@/types/identity";
import type { UserRole } from "@/types/user";

export type PageRequest = {
  limit: number;
  offset: number;
};

export type PageResult<T> = {
  items: T[];
  total: number;
  limit: number;
  offset: number;
};

export type UserRecord = Pick<DatabaseUser, "id" | "name" | "email" | "role">;
export type UserAuthRecord = UserRecord & Pick<DatabaseUser, "passwordHash">;
export type ManagedUserRecord = Pick<
  DatabaseUser,
  "id" | "name" | "email" | "role" | "createdAt" | "updatedAt"
>;
export type NewUserRecord = Pick<
  DatabaseUser,
  "name" | "email" | "passwordHash" | "role"
>;
export type UserRecordUpdate = Partial<
  Pick<DatabaseUser, "name" | "email" | "passwordHash" | "role">
>;
export type UserListFilters = {
  role?: UserRole;
  search?: string;
};
export type UserRoleSummary = {
  total: number;
  admin: number;
  dosen: number;
  mahasiswa: number;
};

export type DashboardAssessmentOutcomeCounts = {
  passed: number;
  notPassed: number;
};

export type DashboardDailyActivityCount = {
  date: string;
  count: number;
};

export interface DashboardRepository {
  listRecentMaterials(limit: number): Promise<DatabaseLearningMaterial[]>;
  listRecentPublishedCases(limit: number): Promise<DatabaseCaseStudy[]>;
  countAssessmentOutcomes(
    studentIds: readonly DatabaseUuid[],
  ): Promise<DashboardAssessmentOutcomeCounts>;
  listDailyActivityCounts(
    since: Date,
  ): Promise<DashboardDailyActivityCount[]>;
}

export type NewChildRecord = Omit<
  DatabaseChild,
  "id" | "createdAt" | "updatedAt"
>;
export type ChildRecordUpdate = Partial<Omit<NewChildRecord, "childCode">>;

export type NewScreeningRecord = Omit<
  DatabaseScreeningRecord,
  "id" | "createdAt" | "updatedAt"
>;
export type ScreeningRecordUpdate = Partial<
  Omit<NewScreeningRecord, "childId" | "studentId">
>;
export type ScreeningListFilters = {
  childId?: DatabaseUuid;
  studentId?: DatabaseUuid;
  studentIds?: readonly DatabaseUuid[];
  reviewStatus?: DatabaseScreeningRecord["reviewStatus"];
  fromDate?: string;
  toDate?: string;
};

export type NewAIConversation = Omit<
  DatabaseAIConversation,
  "id" | "createdAt" | "updatedAt"
>;
export type AIConversationUpdate = Partial<
  Pick<DatabaseAIConversation, "title" | "contextSummary">
>;
export type NewAIMessage = Omit<DatabaseAIMessage, "id" | "createdAt">;

export type NewScreeningReview = Omit<
  DatabaseScreeningReview,
  "id" | "createdAt" | "updatedAt"
>;
export type ScreeningReviewUpdate = Partial<
  Omit<NewScreeningReview, "screeningId" | "lecturerId">
>;

export type NewLearningMaterial = Omit<
  DatabaseLearningMaterial,
  "id" | "createdAt" | "updatedAt"
>;
export type LearningMaterialUpdate = Partial<
  Omit<NewLearningMaterial, "slug" | "authorId" | "authorName">
>;
export type LearningMaterialFilters = {
  category?: string;
  documentType?: DatabaseLearningMaterial["documentType"];
  authorId?: DatabaseUuid;
  search?: string;
};
export type LearningMaterialSummary = {
  totalMaterials: number;
  documents: number;
  categories: number;
};

export type NewCaseStudy = Omit<
  DatabaseCaseStudy,
  "id" | "createdAt" | "updatedAt"
>;
export type CaseStudyUpdate = Partial<
  Omit<NewCaseStudy, "slug" | "authorId" | "authorName">
>;
export type CaseStudyFilters = {
  authorId?: DatabaseUuid;
  category?: string;
  difficulty?: DatabaseCaseStudy["difficulty"];
  status?: DatabaseCaseStudy["status"];
  search?: string;
};

export type NewStudentCaseAnalysis = Omit<
  DatabaseStudentCaseAnalysis,
  "id" | "createdAt" | "updatedAt"
>;
export type StudentCaseAnalysisUpdate = Pick<
  NewStudentCaseAnalysis,
  "answers" | "reflection" | "status"
>;
export type StudentCaseAnalysisFilters = {
  studentId?: DatabaseUuid;
  studentIds?: readonly DatabaseUuid[];
};

export type NewDiscussionRoom = Omit<
  DatabaseDiscussionRoom,
  "id" | "createdAt" | "updatedAt" | "isLocked"
> & {
  isLocked?: boolean;
};
export type DiscussionRoomUpdate = Partial<
  Pick<DatabaseDiscussionRoom, "title" | "description" | "topic" | "isLocked">
>;
export type DiscussionRoomFilters = {
  topic?: DatabaseDiscussionRoom["topic"];
  search?: string;
};
export type DiscussionRoomMessageSummary = {
  messageCount: number;
  lastMessageAt: Date | null;
  lastMessageContent: string | null;
};
export type NewDiscussionMessage = Omit<
  DatabaseDiscussionMessage,
  "id" | "createdAt" | "updatedAt"
>;

export type NewAssessment = Omit<
  DatabaseAssessment,
  "id" | "createdAt" | "updatedAt"
>;
export type AssessmentUpdate = Partial<
  Omit<NewAssessment, "createdBy">
>;
export type AssessmentFilters = {
  category?: DatabaseAssessment["category"];
  status?: DatabaseAssessment["status"];
  createdBy?: DatabaseUuid;
  search?: string;
  requireQuestions?: boolean;
};
export type AssessmentMetadataSummary = {
  questionCount: number;
  attemptCount: number;
};

export type NewAssessmentQuestion = Omit<
  DatabaseAssessmentQuestion,
  "id" | "createdAt" | "updatedAt"
>;
export type AssessmentQuestionUpdate = Partial<
  Omit<NewAssessmentQuestion, "assessmentId">
>;

export type AssessmentAttemptFilters = {
  assessmentId?: DatabaseUuid;
  studentId?: DatabaseUuid;
  studentIds?: readonly DatabaseUuid[];
  passed?: boolean;
};
export type NewAssessmentAttemptInput = Omit<
  DatabaseAssessmentAttempt,
  "id" | "submittedAt" | "createdAt"
>;
export type NewAssessmentAnswerInput = Omit<
  DatabaseAssessmentAnswer,
  "id" | "attemptId"
>;

export type NewFamilyGuide = Omit<
  DatabaseFamilyGuide,
  "id" | "createdAt" | "updatedAt"
>;
export type FamilyGuideUpdate = Partial<Omit<NewFamilyGuide, "createdBy">>;
export type FamilyGuideFilters = {
  category?: DatabaseFamilyGuide["category"];
  createdBy?: DatabaseUuid;
  search?: string;
};

export type NewFamilyEmpowermentPlan = Omit<
  DatabaseFamilyEmpowermentPlan,
  "id" | "createdAt" | "updatedAt"
>;
export type FamilyEmpowermentPlanUpdate = Partial<
  Omit<NewFamilyEmpowermentPlan, "studentId">
>;
export type FamilyEmpowermentPlanFilters = {
  childId?: DatabaseUuid;
  studentId?: DatabaseUuid;
  studentIds?: readonly DatabaseUuid[];
  status?: DatabaseFamilyEmpowermentPlan["status"];
  search?: string;
};

export interface UserRepository {
  findById(id: DatabaseUuid): Promise<UserRecord | undefined>;
  findAuthById?(id: DatabaseUuid): Promise<UserAuthRecord | undefined>;
  findManagedById(id: DatabaseUuid): Promise<ManagedUserRecord | undefined>;
  findByEmail(email: string): Promise<UserRecord | undefined>;
  findAuthByEmail(email: string): Promise<UserAuthRecord | undefined>;
  findByIds(ids: readonly DatabaseUuid[]): Promise<UserRecord[]>;
  listByRole(
    role: UserRole,
    page: PageRequest,
  ): Promise<PageResult<UserRecord>>;
  list(
    filters: UserListFilters,
    page: PageRequest,
  ): Promise<PageResult<ManagedUserRecord>>;
  countByRole(): Promise<UserRoleSummary>;
  create(input: NewUserRecord): Promise<ManagedUserRecord>;
  update(
    id: DatabaseUuid,
    input: UserRecordUpdate,
  ): Promise<ManagedUserRecord | undefined>;
  delete(id: DatabaseUuid): Promise<boolean>;
}

export interface LecturerStudentAssignmentRepository {
  findStudentIdsByLecturer(
    lecturerId: DatabaseUuid,
  ): Promise<DatabaseUuid[]>;
  findLecturerIdsByStudent(
    studentId: DatabaseUuid,
  ): Promise<DatabaseUuid[]>;
  exists(
    lecturerId: DatabaseUuid,
    studentId: DatabaseUuid,
  ): Promise<boolean>;
  listAssignmentsForStudents(
    studentIds: readonly DatabaseUuid[],
  ): Promise<Array<{ studentId: DatabaseUuid; lecturer: UserRecord }>>;
  countStudentsByLecturerIds(
    lecturerIds: readonly DatabaseUuid[],
  ): Promise<Record<string, number>>;
  setLecturersForStudent(
    studentId: DatabaseUuid,
    lecturerIds: readonly DatabaseUuid[],
  ): Promise<void>;
  deleteByUserId(userId: DatabaseUuid): Promise<void>;
}

export type ChildListScope = {
  ownerStudentId?: DatabaseUuid;
  accessibleByStudentIds?: readonly DatabaseUuid[];
};

export interface ChildRepository {
  findById(id: DatabaseUuid): Promise<DatabaseChild | undefined>;
  findByChildCode(childCode: string): Promise<DatabaseChild | undefined>;
  listCodesByPrefix(prefix: string): Promise<string[]>;
  list(
    page: PageRequest,
    search?: string,
    scope?: ChildListScope,
  ): Promise<PageResult<DatabaseChild>>;
  create(input: NewChildRecord): Promise<DatabaseChild>;
  update(
    id: DatabaseUuid,
    input: ChildRecordUpdate,
  ): Promise<DatabaseChild | undefined>;
  delete(id: DatabaseUuid): Promise<boolean>;
}

export interface ScreeningRepository {
  findById(id: DatabaseUuid): Promise<DatabaseScreeningRecord | undefined>;
  list(
    filters: ScreeningListFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseScreeningRecord>>;
  existsByChildId(childId: DatabaseUuid): Promise<boolean>;
  create(input: NewScreeningRecord): Promise<DatabaseScreeningRecord>;
  update(
    id: DatabaseUuid,
    input: ScreeningRecordUpdate,
  ): Promise<DatabaseScreeningRecord | undefined>;
  delete(id: DatabaseUuid): Promise<boolean>;
}

export interface AIRepository {
  findConversationById(
    id: DatabaseUuid,
  ): Promise<DatabaseAIConversation | undefined>;
  listConversationsByOwner(
    ownerId: DatabaseUuid,
    page: PageRequest,
  ): Promise<PageResult<DatabaseAIConversation>>;
  listConversationsByScreening(
    screeningId: DatabaseUuid,
    page: PageRequest,
  ): Promise<PageResult<DatabaseAIConversation>>;
  createConversation(
    input: NewAIConversation,
  ): Promise<DatabaseAIConversation>;
  updateConversation(
    id: DatabaseUuid,
    input: AIConversationUpdate,
  ): Promise<DatabaseAIConversation | undefined>;
  deleteConversation(id: DatabaseUuid): Promise<boolean>;
  listMessages(
    conversationId: DatabaseUuid,
    page: PageRequest,
  ): Promise<PageResult<DatabaseAIMessage>>;
  createMessage(input: NewAIMessage): Promise<DatabaseAIMessage>;
}

export interface ScreeningReviewRepository {
  findById(id: DatabaseUuid): Promise<DatabaseScreeningReview | undefined>;
  findByScreeningAndLecturer(
    screeningId: DatabaseUuid,
    lecturerId: DatabaseUuid,
  ): Promise<DatabaseScreeningReview | undefined>;
  listByScreening(
    screeningId: DatabaseUuid,
    page: PageRequest,
  ): Promise<PageResult<DatabaseScreeningReview>>;
  listByLecturer(
    lecturerId: DatabaseUuid,
    page: PageRequest,
    studentIds?: readonly DatabaseUuid[],
  ): Promise<PageResult<DatabaseScreeningReview>>;
  create(input: NewScreeningReview): Promise<DatabaseScreeningReview>;
  update(
    id: DatabaseUuid,
    input: ScreeningReviewUpdate,
  ): Promise<DatabaseScreeningReview | undefined>;
  delete(id: DatabaseUuid): Promise<boolean>;
}

export interface LearningMaterialRepository {
  findById(id: DatabaseUuid): Promise<DatabaseLearningMaterial | undefined>;
  findBySlug(slug: string): Promise<DatabaseLearningMaterial | undefined>;
  list(
    filters: LearningMaterialFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseLearningMaterial>>;
  listCategories(): Promise<string[]>;
  getSummary(): Promise<LearningMaterialSummary>;
  create(
    input: NewLearningMaterial & { id?: DatabaseUuid },
  ): Promise<DatabaseLearningMaterial>;
  update(
    id: DatabaseUuid,
    input: LearningMaterialUpdate,
  ): Promise<DatabaseLearningMaterial | undefined>;
  delete(id: DatabaseUuid): Promise<boolean>;
}

export interface CaseStudyRepository {
  findById(id: DatabaseUuid): Promise<DatabaseCaseStudy | undefined>;
  findBySlug(slug: string): Promise<DatabaseCaseStudy | undefined>;
  listCategories(
    status?: DatabaseCaseStudy["status"],
  ): Promise<string[]>;
  list(
    filters: CaseStudyFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseCaseStudy>>;
  create(input: NewCaseStudy): Promise<DatabaseCaseStudy>;
  update(
    id: DatabaseUuid,
    input: CaseStudyUpdate,
  ): Promise<DatabaseCaseStudy | undefined>;
  delete(id: DatabaseUuid): Promise<boolean>;
  findAnalysisById(
    id: DatabaseUuid,
  ): Promise<DatabaseStudentCaseAnalysis | undefined>;
  findAnalysisByStudentAndCase(
    studentId: DatabaseUuid,
    caseStudyId: DatabaseUuid,
  ): Promise<DatabaseStudentCaseAnalysis | undefined>;
  listAnalysesByCase(
    caseStudyId: DatabaseUuid,
    filters: StudentCaseAnalysisFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseStudentCaseAnalysis>>;
  listAnalysesByStudent(
    studentId: DatabaseUuid,
    page: PageRequest,
  ): Promise<PageResult<DatabaseStudentCaseAnalysis>>;
  createOrUpdateAnalysis(
    input: NewStudentCaseAnalysis,
  ): Promise<DatabaseStudentCaseAnalysis>;
  hasAnalyses(caseStudyId: DatabaseUuid): Promise<boolean>;
}

export interface DiscussionRepository {
  findRoomById(id: DatabaseUuid): Promise<DatabaseDiscussionRoom | undefined>;
  listRooms(
    filters: DiscussionRoomFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseDiscussionRoom>>;
  createRoom(input: NewDiscussionRoom): Promise<DatabaseDiscussionRoom>;
  updateRoom(
    id: DatabaseUuid,
    input: DiscussionRoomUpdate,
  ): Promise<DatabaseDiscussionRoom | undefined>;
  touchRoom(id: DatabaseUuid): Promise<void>;
  deleteRoom(id: DatabaseUuid): Promise<boolean>;
  findMessageById(
    id: DatabaseUuid,
  ): Promise<DatabaseDiscussionMessage | undefined>;
  listMessagesByRoom(
    roomId: DatabaseUuid,
    page: PageRequest,
  ): Promise<PageResult<DatabaseDiscussionMessage>>;
  getRoomMessageSummaries(
    roomIds: readonly DatabaseUuid[],
  ): Promise<Record<string, DiscussionRoomMessageSummary>>;
  createMessage(
    input: NewDiscussionMessage,
  ): Promise<DatabaseDiscussionMessage>;
  deleteMessage(id: DatabaseUuid): Promise<boolean>;
}

export interface AssessmentRepository {
  findById(id: DatabaseUuid): Promise<DatabaseAssessment | undefined>;
  findByIds(ids: readonly DatabaseUuid[]): Promise<DatabaseAssessment[]>;
  list(
    filters: AssessmentFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseAssessment>>;
  getMetadataSummaries(
    assessmentIds: readonly DatabaseUuid[],
  ): Promise<Record<string, AssessmentMetadataSummary>>;
  create(input: NewAssessment): Promise<DatabaseAssessment>;
  update(
    id: DatabaseUuid,
    input: AssessmentUpdate,
  ): Promise<DatabaseAssessment | undefined>;
  delete(id: DatabaseUuid): Promise<boolean>;

  findQuestionById(
    id: DatabaseUuid,
  ): Promise<DatabaseAssessmentQuestion | undefined>;
  listQuestionsByAssessment(
    assessmentId: DatabaseUuid,
  ): Promise<DatabaseAssessmentQuestion[]>;
  countQuestionsByAssessment(assessmentId: DatabaseUuid): Promise<number>;
  createQuestion(
    input: NewAssessmentQuestion,
  ): Promise<DatabaseAssessmentQuestion>;
  updateQuestion(
    id: DatabaseUuid,
    input: AssessmentQuestionUpdate,
  ): Promise<DatabaseAssessmentQuestion | undefined>;
  deleteQuestion(id: DatabaseUuid): Promise<boolean>;

  findAttemptById(
    id: DatabaseUuid,
  ): Promise<DatabaseAssessmentAttempt | undefined>;
  listAttempts(
    filters: AssessmentAttemptFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseAssessmentAttempt>>;
  listAnswersByAttempt(
    attemptId: DatabaseUuid,
  ): Promise<DatabaseAssessmentAnswer[]>;
  createAttemptWithAnswers(
    attempt: NewAssessmentAttemptInput,
    answers: readonly NewAssessmentAnswerInput[],
  ): Promise<{
    attempt: DatabaseAssessmentAttempt;
    answers: DatabaseAssessmentAnswer[];
  }>;
}

export interface FamilyEmpowermentRepository {
  findGuideById(id: DatabaseUuid): Promise<DatabaseFamilyGuide | undefined>;
  listGuides(
    filters: FamilyGuideFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseFamilyGuide>>;
  createGuide(input: NewFamilyGuide): Promise<DatabaseFamilyGuide>;
  updateGuide(
    id: DatabaseUuid,
    input: FamilyGuideUpdate,
  ): Promise<DatabaseFamilyGuide | undefined>;
  deleteGuide(id: DatabaseUuid): Promise<boolean>;

  findPlanById(
    id: DatabaseUuid,
  ): Promise<DatabaseFamilyEmpowermentPlan | undefined>;
  listPlans(
    filters: FamilyEmpowermentPlanFilters,
    page: PageRequest,
  ): Promise<PageResult<DatabaseFamilyEmpowermentPlan>>;
  createPlan(
    input: NewFamilyEmpowermentPlan,
  ): Promise<DatabaseFamilyEmpowermentPlan>;
  updatePlan(
    id: DatabaseUuid,
    input: FamilyEmpowermentPlanUpdate,
  ): Promise<DatabaseFamilyEmpowermentPlan | undefined>;
  deletePlan(id: DatabaseUuid): Promise<boolean>;
}
