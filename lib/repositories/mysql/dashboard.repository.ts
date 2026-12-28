import "server-only";

import { and, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import {
  assessmentAttempts,
  caseStudies,
  discussionMessages,
  learningMaterials,
  screeningRecords,
  users,
} from "@/lib/db/schema";
import type {
  DashboardRepository,
  DashboardAssessmentOutcomeCounts,
  DashboardDailyActivityCount,
} from "@/lib/repositories/contracts";
import type { DatabaseUuid } from "@/types/identity";
import { executeQuery, type MySqlDatabase } from "./shared";

export class MySqlDashboardRepository implements DashboardRepository {
  constructor(private readonly database: MySqlDatabase) {}

  async listRecentMaterials(limit: number) {
    return executeQuery(
      this.database
        .select()
        .from(learningMaterials)
        .orderBy(
          desc(learningMaterials.publishedAt),
          desc(learningMaterials.updatedAt),
        )
        .limit(limit),
    );
  }

  async listRecentPublishedCases(limit: number) {
    return executeQuery(
      this.database
        .select()
        .from(caseStudies)
        .where(eq(caseStudies.status, "published"))
        .orderBy(
          desc(caseStudies.publishedAt),
          desc(caseStudies.updatedAt),
        )
        .limit(limit),
    );
  }

  async countAssessmentOutcomes(
    studentIds: readonly DatabaseUuid[],
  ): Promise<DashboardAssessmentOutcomeCounts> {
    if (studentIds.length === 0) {
      return { passed: 0, notPassed: 0 };
    }

    const rows = await executeQuery(
      this.database
        .select({
          passed: assessmentAttempts.passed,
          total: count(),
        })
        .from(assessmentAttempts)
        .where(inArray(assessmentAttempts.studentId, [...studentIds]))
        .groupBy(assessmentAttempts.passed),
    );
    const counts: DashboardAssessmentOutcomeCounts = {
      passed: 0,
      notPassed: 0,
    };

    for (const row of rows) {
      if (row.passed) {
        counts.passed = row.total;
      } else {
        counts.notPassed = row.total;
      }
    }

    return counts;
  }

  async listDailyActivityCounts(
    since: Date,
  ): Promise<DashboardDailyActivityCount[]> {
    const screeningDate = sql<string>`DATE_FORMAT(${screeningRecords.createdAt}, '%Y-%m-%d')`;
    const assessmentDate = sql<string>`DATE_FORMAT(${assessmentAttempts.submittedAt}, '%Y-%m-%d')`;
    const discussionDate = sql<string>`DATE_FORMAT(${discussionMessages.createdAt}, '%Y-%m-%d')`;
    const materialDate = sql<string>`DATE_FORMAT(${learningMaterials.updatedAt}, '%Y-%m-%d')`;
    const caseDate = sql<string>`DATE_FORMAT(${caseStudies.updatedAt}, '%Y-%m-%d')`;
    const userDate = sql<string>`DATE_FORMAT(${users.createdAt}, '%Y-%m-%d')`;
    const [screeningDays, assessmentDays, discussionDays, materialDays, caseDays, userDays] =
      await Promise.all([
        executeQuery(
          this.database
            .select({
              date: screeningDate,
              total: count(),
            })
            .from(screeningRecords)
            .where(gte(screeningRecords.createdAt, since))
            .groupBy(screeningDate),
        ),
        executeQuery(
          this.database
            .select({
              date: assessmentDate,
              total: count(),
            })
            .from(assessmentAttempts)
            .where(gte(assessmentAttempts.submittedAt, since))
            .groupBy(assessmentDate),
        ),
        executeQuery(
          this.database
            .select({
              date: discussionDate,
              total: count(),
            })
            .from(discussionMessages)
            .where(gte(discussionMessages.createdAt, since))
            .groupBy(discussionDate),
        ),
        executeQuery(
          this.database
            .select({
              date: materialDate,
              total: count(),
            })
            .from(learningMaterials)
            .where(gte(learningMaterials.updatedAt, since))
            .groupBy(materialDate),
        ),
        executeQuery(
          this.database
            .select({
              date: caseDate,
              total: count(),
            })
            .from(caseStudies)
            .where(
              and(
                eq(caseStudies.status, "published"),
                gte(caseStudies.updatedAt, since),
              ),
            )
            .groupBy(caseDate),
        ),
        executeQuery(
          this.database
            .select({
              date: userDate,
              total: count(),
            })
            .from(users)
            .where(gte(users.createdAt, since))
            .groupBy(userDate),
        ),
      ]);

    const activityByDate = new Map<string, number>();
    for (const day of [
      ...screeningDays,
      ...assessmentDays,
      ...discussionDays,
      ...materialDays,
      ...caseDays,
      ...userDays,
    ]) {
      activityByDate.set(
        day.date,
        (activityByDate.get(day.date) ?? 0) + day.total,
      );
    }

    return [...activityByDate].map(([date, total]) => ({
      date,
      count: total,
    }));
  }
}
