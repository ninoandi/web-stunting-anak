import "server-only";

import { and, asc, count, eq, inArray } from "drizzle-orm";
import { screeningRecords, screeningReviews } from "@/lib/db/schema";
import type { DatabaseUuid } from "@/types/identity";
import type {
  NewScreeningReview,
  PageRequest,
  ScreeningReviewRepository,
  ScreeningReviewUpdate,
} from "../contracts";
import { executeQuery, newDatabaseId, pageQuery, type MySqlDatabase } from "./shared";

export class MySqlScreeningReviewRepository
  implements ScreeningReviewRepository
{
  constructor(private readonly database: MySqlDatabase) {}

  async findById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(screeningReviews)
        .where(eq(screeningReviews.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async findByScreeningAndLecturer(
    screeningId: DatabaseUuid,
    lecturerId: DatabaseUuid,
  ) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(screeningReviews)
        .where(
          and(
            eq(screeningReviews.screeningId, screeningId),
            eq(screeningReviews.lecturerId, lecturerId),
          ),
        )
        .limit(1),
    );
    return rows[0];
  }

  async listByScreening(screeningId: DatabaseUuid, page: PageRequest) {
    const where = eq(screeningReviews.screeningId, screeningId);
    return pageQuery(
      this.database
        .select()
        .from(screeningReviews)
        .where(where)
        .orderBy(asc(screeningReviews.createdAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(screeningReviews)
        .where(where),
      page,
    );
  }

  async listByLecturer(
    lecturerId: DatabaseUuid,
    page: PageRequest,
    studentIds?: readonly DatabaseUuid[],
  ) {
    if (studentIds?.length === 0) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }

    const where = and(
      eq(screeningReviews.lecturerId, lecturerId),
      studentIds
        ? inArray(screeningRecords.studentId, [...studentIds])
        : undefined,
    );
    const result = await pageQuery(
      this.database
        .select({ review: screeningReviews })
        .from(screeningReviews)
        .innerJoin(
          screeningRecords,
          eq(screeningRecords.id, screeningReviews.screeningId),
        )
        .where(where)
        .orderBy(asc(screeningReviews.createdAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(screeningReviews)
        .innerJoin(
          screeningRecords,
          eq(screeningRecords.id, screeningReviews.screeningId),
        )
        .where(where),
      page,
    );

    return { ...result, items: result.items.map(({ review }) => review) };
  }

  async create(input: NewScreeningReview) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(screeningReviews).values({ ...input, id }),
    );
    const created = await this.findById(id);
    if (!created) {
      throw new Error("Review insert succeeded but the row could not be read.");
    }

    return created;
  }

  async update(id: DatabaseUuid, input: ScreeningReviewUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(screeningReviews)
          .set(input)
          .where(eq(screeningReviews.id, id)),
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
      this.database.delete(screeningReviews).where(eq(screeningReviews.id, id)),
    );
    return true;
  }
}
