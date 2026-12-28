import "server-only";

import {
  and,
  asc,
  count,
  eq,
  like,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { learningMaterials } from "@/lib/db/schema";
import type { DatabaseUuid } from "@/types/identity";
import type {
  LearningMaterialFilters,
  LearningMaterialRepository,
  LearningMaterialUpdate,
  NewLearningMaterial,
  PageRequest,
} from "../contracts";
import { executeQuery, newDatabaseId, pageQuery, type MySqlDatabase } from "./shared";

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, "\\$&");
}

export class MySqlLearningMaterialRepository
  implements LearningMaterialRepository
{
  constructor(private readonly database: MySqlDatabase) {}

  async findById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(learningMaterials)
        .where(eq(learningMaterials.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async findBySlug(slug: string) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(learningMaterials)
        .where(eq(learningMaterials.slug, slug))
        .limit(1),
    );
    return rows[0];
  }

  async list(filters: LearningMaterialFilters, page: PageRequest) {
    const conditions: SQL[] = [];
    if (filters.category) {
      conditions.push(eq(learningMaterials.category, filters.category));
    }
    if (filters.documentType) {
      conditions.push(
        eq(learningMaterials.documentType, filters.documentType),
      );
    }
    if (filters.authorId) {
      conditions.push(eq(learningMaterials.authorId, filters.authorId));
    }
    if (filters.search) {
      const pattern = `%${escapeLikePattern(filters.search)}%`;
      conditions.push(
        or(
          like(learningMaterials.title, pattern),
          like(learningMaterials.description, pattern),
          like(learningMaterials.category, pattern),
          like(learningMaterials.authorName, pattern),
        )!,
      );
    }
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(learningMaterials)
        .where(where)
        .orderBy(asc(learningMaterials.title))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(learningMaterials)
        .where(where),
      page,
    );
  }

  async listCategories() {
    const rows = await executeQuery(
      this.database
        .selectDistinct({ category: learningMaterials.category })
        .from(learningMaterials)
        .orderBy(asc(learningMaterials.category))
        .limit(100),
    );
    return rows.map(({ category }) => category);
  }

  async getSummary() {
    const rows = await executeQuery(
      this.database
        .select({
          totalMaterials: count(),
          documents: count(learningMaterials.fileUrl),
          categories: sql<number>`count(distinct ${learningMaterials.category})`.mapWith(
            Number,
          ),
        })
        .from(learningMaterials),
    );
    return (
      rows[0] ?? { totalMaterials: 0, documents: 0, categories: 0 }
    );
  }

  async create(input: NewLearningMaterial & { id?: DatabaseUuid }) {
    const id = input.id ?? newDatabaseId();
    await executeQuery(
      this.database.insert(learningMaterials).values({ ...input, id }),
    );
    const created = await this.findById(id);
    if (!created) {
      throw new Error("Learning material insert succeeded but the row could not be read.");
    }

    return created;
  }

  async update(id: DatabaseUuid, input: LearningMaterialUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(learningMaterials)
          .set(input)
          .where(eq(learningMaterials.id, id)),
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
      this.database.delete(learningMaterials).where(eq(learningMaterials.id, id)),
    );
    return true;
  }
}
