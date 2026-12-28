import "server-only";

import {
  and,
  count,
  desc,
  eq,
  gte,
  inArray,
  lte,
} from "drizzle-orm";
import { screeningRecords } from "@/lib/db/schema";
import type { DatabaseUuid } from "@/types/identity";
import type {
  NewScreeningRecord,
  PageRequest,
  ScreeningListFilters,
  ScreeningRecordUpdate,
  ScreeningRepository,
} from "../contracts";
import { executeQuery, newDatabaseId, pageQuery, type MySqlDatabase } from "./shared";

export class MySqlScreeningRepository implements ScreeningRepository {
  constructor(private readonly database: MySqlDatabase) {}

  async findById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(screeningRecords)
        .where(eq(screeningRecords.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async list(filters: ScreeningListFilters, page: PageRequest) {
    if (filters.studentIds?.length === 0) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }

    const conditions = [
      filters.childId
        ? eq(screeningRecords.childId, filters.childId)
        : undefined,
      filters.studentId
        ? eq(screeningRecords.studentId, filters.studentId)
        : undefined,
      filters.studentIds
        ? inArray(screeningRecords.studentId, [...filters.studentIds])
        : undefined,
      filters.reviewStatus
        ? eq(screeningRecords.reviewStatus, filters.reviewStatus)
        : undefined,
      filters.fromDate
        ? gte(screeningRecords.examinationDate, filters.fromDate)
        : undefined,
      filters.toDate
        ? lte(screeningRecords.examinationDate, filters.toDate)
        : undefined,
    ].filter((condition) => condition !== undefined);
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(screeningRecords)
        .where(where)
        .orderBy(desc(screeningRecords.examinationDate), desc(screeningRecords.createdAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(screeningRecords)
        .where(where),
      page,
    );
  }

  async existsByChildId(childId: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select({ id: screeningRecords.id })
        .from(screeningRecords)
        .where(eq(screeningRecords.childId, childId))
        .limit(1),
    );
    return rows.length > 0;
  }

  async create(input: NewScreeningRecord) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(screeningRecords).values({ ...input, id }),
    );
    const created = await this.findById(id);
    if (!created) {
      throw new Error("Screening insert succeeded but the row could not be read.");
    }

    return created;
  }

  async update(id: DatabaseUuid, input: ScreeningRecordUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(screeningRecords)
          .set(input)
          .where(eq(screeningRecords.id, id)),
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
      this.database.delete(screeningRecords).where(eq(screeningRecords.id, id)),
    );
    return true;
  }
}
