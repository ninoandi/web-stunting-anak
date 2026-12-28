import "server-only";

import {
  and,
  asc,
  count,
  eq,
  inArray,
  like,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  caseStudies,
  studentCaseAnalyses,
} from "@/lib/db/schema";
import type { DatabaseCaseStudy } from "@/types/database";
import type { DatabaseUuid } from "@/types/identity";
import type {
  CaseStudyFilters,
  CaseStudyRepository,
  CaseStudyUpdate,
  NewCaseStudy,
  NewStudentCaseAnalysis,
  PageRequest,
  StudentCaseAnalysisFilters,
} from "../contracts";
import { executeQuery, newDatabaseId, pageQuery, type MySqlDatabase } from "./shared";

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, "\\$&");
}

export class MySqlCaseStudyRepository implements CaseStudyRepository {
  constructor(private readonly database: MySqlDatabase) {}

  async findById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(caseStudies)
        .where(eq(caseStudies.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async findBySlug(slug: string) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(caseStudies)
        .where(eq(caseStudies.slug, slug))
        .limit(1),
    );
    return rows[0];
  }

  async listCategories(status?: DatabaseCaseStudy["status"]) {
    const rows = await executeQuery(
      this.database
        .selectDistinct({ category: caseStudies.category })
        .from(caseStudies)
        .where(status ? eq(caseStudies.status, status) : undefined)
        .orderBy(asc(caseStudies.category)),
    );
    return rows.map(({ category }) => category);
  }

  async list(filters: CaseStudyFilters, page: PageRequest) {
    const conditions: SQL[] = [];
    if (filters.authorId) {
      conditions.push(eq(caseStudies.authorId, filters.authorId));
    }
    if (filters.category) {
      conditions.push(eq(caseStudies.category, filters.category));
    }
    if (filters.difficulty) {
      conditions.push(eq(caseStudies.difficulty, filters.difficulty));
    }
    if (filters.status) {
      conditions.push(eq(caseStudies.status, filters.status));
    }
    if (filters.search) {
      const pattern = `%${escapeLikePattern(filters.search)}%`;
      conditions.push(
        or(
          like(caseStudies.title, pattern),
          like(caseStudies.description, pattern),
          like(caseStudies.category, pattern),
          like(caseStudies.authorName, pattern),
        )!,
      );
    }
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(caseStudies)
        .where(where)
        .orderBy(asc(caseStudies.title))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(caseStudies)
        .where(where),
      page,
    );
  }

  async create(input: NewCaseStudy) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(caseStudies).values({ ...input, id }),
    );
    const created = await this.findById(id);
    if (!created) {
      throw new Error("Case study insert succeeded but the row could not be read.");
    }

    return created;
  }

  async update(id: DatabaseUuid, input: CaseStudyUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(caseStudies)
          .set(input)
          .where(eq(caseStudies.id, id)),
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
      this.database.delete(caseStudies).where(eq(caseStudies.id, id)),
    );
    return true;
  }

  async findAnalysisById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(studentCaseAnalyses)
        .where(eq(studentCaseAnalyses.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async findAnalysisByStudentAndCase(
    studentId: DatabaseUuid,
    caseStudyId: DatabaseUuid,
  ) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(studentCaseAnalyses)
        .where(
          and(
            eq(studentCaseAnalyses.studentId, studentId),
            eq(studentCaseAnalyses.caseStudyId, caseStudyId),
          ),
        )
        .limit(1),
    );
    return rows[0];
  }

  async listAnalysesByCase(
    caseStudyId: DatabaseUuid,
    filters: StudentCaseAnalysisFilters,
    page: PageRequest,
  ) {
    if (filters.studentIds?.length === 0) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }

    const conditions: SQL[] = [
      eq(studentCaseAnalyses.caseStudyId, caseStudyId),
    ];
    if (filters.studentId) {
      conditions.push(eq(studentCaseAnalyses.studentId, filters.studentId));
    }
    if (filters.studentIds) {
      conditions.push(
        inArray(studentCaseAnalyses.studentId, [...filters.studentIds]),
      );
    }
    const where = and(...conditions);

    return pageQuery(
      this.database
        .select()
        .from(studentCaseAnalyses)
        .where(where)
        .orderBy(asc(studentCaseAnalyses.createdAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(studentCaseAnalyses)
        .where(where),
      page,
    );
  }

  async listAnalysesByStudent(studentId: DatabaseUuid, page: PageRequest) {
    const where = eq(studentCaseAnalyses.studentId, studentId);
    return pageQuery(
      this.database
        .select()
        .from(studentCaseAnalyses)
        .where(where)
        .orderBy(asc(studentCaseAnalyses.createdAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(studentCaseAnalyses)
        .where(where),
      page,
    );
  }

  async createOrUpdateAnalysis(input: NewStudentCaseAnalysis) {
    const id = newDatabaseId();
    await executeQuery(
      this.database
        .insert(studentCaseAnalyses)
        .values({ ...input, id })
        .onDuplicateKeyUpdate({
          set: {
            answers: input.answers,
            reflection: input.reflection,
            status: input.status,
            updatedAt: sql`CURRENT_TIMESTAMP(3)`,
          },
        }),
    );

    const saved = await this.findAnalysisByStudentAndCase(
      input.studentId,
      input.caseStudyId,
    );
    if (!saved) {
      throw new Error("Case analysis upsert succeeded but the row could not be read.");
    }

    return saved;
  }

  async hasAnalyses(caseStudyId: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select({ id: studentCaseAnalyses.id })
        .from(studentCaseAnalyses)
        .where(eq(studentCaseAnalyses.caseStudyId, caseStudyId))
        .limit(1),
    );
    return rows.length > 0;
  }
}
