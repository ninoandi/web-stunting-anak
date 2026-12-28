import "server-only";

import {
  and,
  count,
  desc,
  eq,
  inArray,
  like,
  or,
} from "drizzle-orm";
import {
  children,
  familyEmpowermentPlans,
  familyGuides,
} from "@/lib/db/schema";
import type { DatabaseUuid } from "@/types/identity";
import type {
  FamilyEmpowermentPlanFilters,
  FamilyEmpowermentPlanUpdate,
  FamilyEmpowermentRepository,
  FamilyGuideFilters,
  FamilyGuideUpdate,
  NewFamilyEmpowermentPlan,
  NewFamilyGuide,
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

export class MySqlFamilyEmpowermentRepository
  implements FamilyEmpowermentRepository
{
  constructor(private readonly database: MySqlDatabase) {}

  async findGuideById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(familyGuides)
        .where(eq(familyGuides.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async listGuides(filters: FamilyGuideFilters, page: PageRequest) {
    const pattern = filters.search
      ? `%${escapeLikePattern(filters.search)}%`
      : undefined;

    const conditions = [
      filters.category
        ? eq(familyGuides.category, filters.category)
        : undefined,
      filters.createdBy
        ? eq(familyGuides.createdBy, filters.createdBy)
        : undefined,
      pattern
        ? or(
            like(familyGuides.title, pattern),
            like(familyGuides.targetAudience, pattern),
            like(familyGuides.summary, pattern),
            like(familyGuides.actionSteps, pattern),
          )
        : undefined,
    ].filter((condition) => condition !== undefined);

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(familyGuides)
        .where(where)
        .orderBy(desc(familyGuides.updatedAt), desc(familyGuides.createdAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database.select({ total: count() }).from(familyGuides).where(where),
      page,
    );
  }

  async createGuide(input: NewFamilyGuide) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(familyGuides).values({
        id,
        title: input.title,
        category: input.category,
        targetAudience: input.targetAudience,
        summary: input.summary,
        actionSteps: input.actionSteps,
        createdBy: input.createdBy,
      }),
    );

    const created = await this.findGuideById(id);
    if (!created) {
      throw new Error(
        "Family guide insert succeeded but the row could not be read.",
      );
    }

    return created;
  }

  async updateGuide(id: DatabaseUuid, input: FamilyGuideUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(familyGuides)
          .set(input)
          .where(eq(familyGuides.id, id)),
      );
    }

    return this.findGuideById(id);
  }

  async deleteGuide(id: DatabaseUuid) {
    const existing = await this.findGuideById(id);
    if (!existing) {
      return false;
    }

    await executeQuery(
      this.database.delete(familyGuides).where(eq(familyGuides.id, id)),
    );
    return true;
  }

  async findPlanById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(familyEmpowermentPlans)
        .where(eq(familyEmpowermentPlans.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async listPlans(filters: FamilyEmpowermentPlanFilters, page: PageRequest) {
    if (filters.studentIds && filters.studentIds.length === 0) {
      return {
        items: [],
        total: 0,
        limit: page.limit,
        offset: page.offset,
      };
    }

    const pattern = filters.search
      ? `%${escapeLikePattern(filters.search)}%`
      : undefined;

    const conditions = [
      filters.childId
        ? eq(familyEmpowermentPlans.childId, filters.childId)
        : undefined,
      filters.studentId
        ? eq(familyEmpowermentPlans.studentId, filters.studentId)
        : undefined,
      filters.studentIds
        ? inArray(familyEmpowermentPlans.studentId, [...filters.studentIds])
        : undefined,
      filters.status
        ? eq(familyEmpowermentPlans.status, filters.status)
        : undefined,
      pattern
        ? or(
            like(familyEmpowermentPlans.guardianName, pattern),
            like(familyEmpowermentPlans.actionPlan, pattern),
            like(familyEmpowermentPlans.familyCommitment, pattern),
            inArray(
              familyEmpowermentPlans.childId,
              this.database
                .select({ id: children.id })
                .from(children)
                .where(
                  or(
                    like(children.childCode, pattern),
                    like(children.name, pattern),
                  ),
                ),
            ),
          )
        : undefined,
    ].filter((condition) => condition !== undefined);

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(familyEmpowermentPlans)
        .where(where)
        .orderBy(
          desc(familyEmpowermentPlans.updatedAt),
          desc(familyEmpowermentPlans.createdAt),
        )
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(familyEmpowermentPlans)
        .where(where),
      page,
    );
  }

  async createPlan(input: NewFamilyEmpowermentPlan) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(familyEmpowermentPlans).values({
        ...input,
        id,
      }),
    );

    const created = await this.findPlanById(id);
    if (!created) {
      throw new Error(
        "Family empowerment plan insert succeeded but the row could not be read.",
      );
    }

    return created;
  }

  async updatePlan(id: DatabaseUuid, input: FamilyEmpowermentPlanUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(familyEmpowermentPlans)
          .set(input)
          .where(eq(familyEmpowermentPlans.id, id)),
      );
    }

    return this.findPlanById(id);
  }

  async deletePlan(id: DatabaseUuid) {
    const existing = await this.findPlanById(id);
    if (!existing) {
      return false;
    }

    await executeQuery(
      this.database
        .delete(familyEmpowermentPlans)
        .where(eq(familyEmpowermentPlans.id, id)),
    );
    return true;
  }
}
