import "server-only";

import type { MySqlDatabase } from "./shared";
import { MySqlAIRepository } from "./ai.repository";
import { MySqlAssessmentRepository } from "./assessments.repository";
import { MySqlLecturerStudentAssignmentRepository } from "./assignments.repository";
import { MySqlCaseStudyRepository } from "./case-studies.repository";
import { MySqlChildRepository } from "./children.repository";
import { MySqlDashboardRepository } from "./dashboard.repository";
import { MySqlDiscussionRepository } from "./discussions.repository";
import { MySqlFamilyEmpowermentRepository } from "./family-empowerment.repository";
import { MySqlLearningMaterialRepository } from "./learning-materials.repository";
import { MySqlScreeningReviewRepository } from "./reviews.repository";
import { MySqlScreeningRepository } from "./screenings.repository";
import { MySqlUserRepository } from "./users.repository";

export function createMysqlRepositories(database: MySqlDatabase) {
  return {
    users: new MySqlUserRepository(database),
    assignments: new MySqlLecturerStudentAssignmentRepository(database),
    children: new MySqlChildRepository(database),
    dashboard: new MySqlDashboardRepository(database),
    screenings: new MySqlScreeningRepository(database),
    ai: new MySqlAIRepository(database),
    reviews: new MySqlScreeningReviewRepository(database),
    learningMaterials: new MySqlLearningMaterialRepository(database),
    caseStudies: new MySqlCaseStudyRepository(database),
    discussions: new MySqlDiscussionRepository(database),
    assessments: new MySqlAssessmentRepository(database),
    familyEmpowerment: new MySqlFamilyEmpowermentRepository(database),
  };
}

export type MysqlRepositories = ReturnType<typeof createMysqlRepositories>;
