import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  like,
  or,
} from "drizzle-orm";
import {
  assessmentAnswers,
  assessmentAttempts,
  assessmentQuestions,
  assessments,
} from "@/lib/db/schema";
import type { DatabaseAssessmentAnswer } from "@/types/database";
import type { DatabaseUuid } from "@/types/identity";
import type {
  AssessmentAttemptFilters,
  AssessmentFilters,
  AssessmentMetadataSummary,
  AssessmentQuestionUpdate,
  AssessmentRepository,
  AssessmentUpdate,
  NewAssessment,
  NewAssessmentAnswerInput,
  NewAssessmentAttemptInput,
  NewAssessmentQuestion,
  PageRequest,
} from "../contracts";
import {
  executeQuery,
  newDatabaseId,
  pageQuery,
  type MySqlDatabase,
} from "./shared";

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export class MySqlAssessmentRepository implements AssessmentRepository {
  constructor(private readonly database: MySqlDatabase) {}

  async findById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(assessments)
        .where(eq(assessments.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async findByIds(ids: readonly DatabaseUuid[]) {
    if (ids.length === 0) {
      return [];
    }

    return executeQuery(
      this.database
        .select()
        .from(assessments)
        .where(inArray(assessments.id, [...ids])),
    );
  }

  async list(filters: AssessmentFilters, page: PageRequest) {
    const conditions = [
      filters.status ? eq(assessments.status, filters.status) : undefined,
      filters.category ? eq(assessments.category, filters.category) : undefined,
      filters.createdBy
        ? eq(assessments.createdBy, filters.createdBy)
        : undefined,
      filters.requireQuestions
        ? inArray(
            assessments.id,
            this.database
              .select({ assessmentId: assessmentQuestions.assessmentId })
              .from(assessmentQuestions),
          )
        : undefined,
      filters.search
        ? or(
            like(assessments.title, `%${escapeLikePattern(filters.search)}%`),
            like(
              assessments.description,
              `%${escapeLikePattern(filters.search)}%`,
            ),
          )
        : undefined,
    ].filter((condition) => condition !== undefined);

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(assessments)
        .where(where)
        .orderBy(desc(assessments.updatedAt), desc(assessments.createdAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(assessments)
        .where(where),
      page,
    );
  }

  async getMetadataSummaries(
    assessmentIds: readonly DatabaseUuid[],
  ): Promise<Record<string, AssessmentMetadataSummary>> {
    const summaries: Record<string, AssessmentMetadataSummary> = {};
    if (assessmentIds.length === 0) {
      return summaries;
    }

    for (const id of assessmentIds) {
      summaries[id] = { questionCount: 0, attemptCount: 0 };
    }

    const [questionCounts, attemptCounts] = await Promise.all([
      executeQuery(
        this.database
          .select({
            assessmentId: assessmentQuestions.assessmentId,
            total: count(),
          })
          .from(assessmentQuestions)
          .where(inArray(assessmentQuestions.assessmentId, [...assessmentIds]))
          .groupBy(assessmentQuestions.assessmentId),
      ),
      executeQuery(
        this.database
          .select({
            assessmentId: assessmentAttempts.assessmentId,
            total: count(),
          })
          .from(assessmentAttempts)
          .where(inArray(assessmentAttempts.assessmentId, [...assessmentIds]))
          .groupBy(assessmentAttempts.assessmentId),
      ),
    ]);

    for (const row of questionCounts) {
      if (summaries[row.assessmentId]) {
        summaries[row.assessmentId].questionCount = row.total;
      }
    }
    for (const row of attemptCounts) {
      if (summaries[row.assessmentId]) {
        summaries[row.assessmentId].attemptCount = row.total;
      }
    }

    return summaries;
  }

  async create(input: NewAssessment) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(assessments).values({ ...input, id }),
    );
    const created = await this.findById(id);
    if (!created) {
      throw new Error(
        "Assessment insert succeeded but the row could not be read.",
      );
    }

    return created;
  }

  async update(id: DatabaseUuid, input: AssessmentUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(assessments)
          .set(input)
          .where(eq(assessments.id, id)),
      );
    }

    return this.findById(id);
  }

  async delete(id: DatabaseUuid) {
    const existing = await this.findById(id);
    if (!existing) {
      return false;
    }

    await executeQuery(
      this.database.delete(assessments).where(eq(assessments.id, id)),
    );
    return true;
  }

  async findQuestionById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(assessmentQuestions)
        .where(eq(assessmentQuestions.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async listQuestionsByAssessment(assessmentId: DatabaseUuid) {
    return executeQuery(
      this.database
        .select()
        .from(assessmentQuestions)
        .where(eq(assessmentQuestions.assessmentId, assessmentId))
        .orderBy(
          asc(assessmentQuestions.orderIndex),
          asc(assessmentQuestions.createdAt),
        ),
    );
  }

  async countQuestionsByAssessment(assessmentId: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select({ total: count() })
        .from(assessmentQuestions)
        .where(eq(assessmentQuestions.assessmentId, assessmentId)),
    );
    return rows[0]?.total ?? 0;
  }

  async createQuestion(input: NewAssessmentQuestion) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(assessmentQuestions).values({ ...input, id }),
    );
    const created = await this.findQuestionById(id);
    if (!created) {
      throw new Error(
        "Assessment question insert succeeded but the row could not be read.",
      );
    }

    return created;
  }

  async updateQuestion(id: DatabaseUuid, input: AssessmentQuestionUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(assessmentQuestions)
          .set(input)
          .where(eq(assessmentQuestions.id, id)),
      );
    }

    return this.findQuestionById(id);
  }

  async deleteQuestion(id: DatabaseUuid) {
    const existing = await this.findQuestionById(id);
    if (!existing) {
      return false;
    }

    await executeQuery(
      this.database
        .delete(assessmentQuestions)
        .where(eq(assessmentQuestions.id, id)),
    );
    return true;
  }

  async findAttemptById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(assessmentAttempts)
        .where(eq(assessmentAttempts.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async listAttempts(filters: AssessmentAttemptFilters, page: PageRequest) {
    if (filters.studentIds && filters.studentIds.length === 0) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }

    const conditions = [
      filters.assessmentId
        ? eq(assessmentAttempts.assessmentId, filters.assessmentId)
        : undefined,
      filters.studentId
        ? eq(assessmentAttempts.studentId, filters.studentId)
        : undefined,
      filters.studentIds
        ? inArray(assessmentAttempts.studentId, [...filters.studentIds])
        : undefined,
      filters.passed !== undefined
        ? eq(assessmentAttempts.passed, filters.passed)
        : undefined,
    ].filter((condition) => condition !== undefined);

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(assessmentAttempts)
        .where(where)
        .orderBy(
          desc(assessmentAttempts.submittedAt),
          desc(assessmentAttempts.id),
        )
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(assessmentAttempts)
        .where(where),
      page,
    );
  }

  async listAnswersByAttempt(attemptId: DatabaseUuid) {
    return executeQuery(
      this.database
        .select()
        .from(assessmentAnswers)
        .where(eq(assessmentAnswers.attemptId, attemptId)),
    );
  }

  async createAttemptWithAnswers(
    attemptInput: NewAssessmentAttemptInput,
    answerInputs: readonly NewAssessmentAnswerInput[],
  ) {
    const attemptId = newDatabaseId();

    await executeQuery(
      this.database.transaction(async (tx) => {
        await tx.insert(assessmentAttempts).values({
          ...attemptInput,
          id: attemptId,
        });

        if (answerInputs.length > 0) {
          await tx.insert(assessmentAnswers).values(
            answerInputs.map((item) => ({
              id: newDatabaseId(),
              attemptId,
              questionId: item.questionId,
              selectedOption: item.selectedOption,
              isCorrect: item.isCorrect,
            })),
          );
        }
      }),
    );

    const [createdAttempt, createdAnswers] = await Promise.all([
      this.findAttemptById(attemptId),
      this.listAnswersByAttempt(attemptId),
    ]);
    if (!createdAttempt) {
      throw new Error(
        "Assessment attempt insert succeeded but the row could not be read.",
      );
    }

    return {
      attempt: createdAttempt,
      answers: createdAnswers as DatabaseAssessmentAnswer[],
    };
  }
}
