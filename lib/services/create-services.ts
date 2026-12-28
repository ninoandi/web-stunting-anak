import "server-only";

import { db } from "@/lib/db";
import type { MySqlDatabase } from "@/lib/repositories/mysql/shared";
import { createMysqlRepositories } from "@/lib/repositories/mysql";
import { AIService } from "./ai.service";
import { AssessmentsService } from "./assessments.service";
import { AuthService } from "./auth.service";
import { CaseStudiesService } from "./case-studies.service";
import { ChildrenService } from "./children.service";
import { DiscussionsService } from "./discussions.service";
import { FamilyEmpowermentService } from "./family-empowerment.service";
import { LearningMaterialsService } from "./learning-materials.service";
import { ScreeningReviewsService } from "./reviews.service";
import { ScreeningsService } from "./screenings.service";
import { UsersService } from "./users.service";

export function createServices(database: MySqlDatabase = db) {
  const repositories = createMysqlRepositories(database);

  return {
    auth: new AuthService(repositories.users),
    users: new UsersService(repositories.users, repositories.assignments),
    children: new ChildrenService(
      repositories.children,
      repositories.screenings,
      repositories.users,
      repositories.assignments,
    ),
    screenings: new ScreeningsService(
      repositories.screenings,
      repositories.children,
      repositories.users,
      repositories.assignments,
    ),
    ai: new AIService(
      repositories.ai,
      repositories.screenings,
      repositories.children,
      repositories.users,
      repositories.assignments,
    ),
    reviews: new ScreeningReviewsService(
      repositories.reviews,
      repositories.screenings,
      repositories.users,
      repositories.assignments,
    ),
    learningMaterials: new LearningMaterialsService(
      repositories.learningMaterials,
      repositories.users,
    ),
    caseStudies: new CaseStudiesService(
      repositories.caseStudies,
      repositories.users,
      repositories.assignments,
    ),
    discussions: new DiscussionsService(
      repositories.discussions,
      repositories.users,
    ),
    assessments: new AssessmentsService(
      repositories.assessments,
      repositories.users,
      repositories.assignments,
    ),
    familyEmpowerment: new FamilyEmpowermentService(
      repositories.familyEmpowerment,
      repositories.children,
      repositories.users,
      repositories.assignments,
    ),
  };
}
