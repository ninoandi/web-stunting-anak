import "server-only";

import { and, asc, count, eq, inArray, like, or } from "drizzle-orm";
import { children, screeningRecords } from "@/lib/db/schema";
import type { DatabaseUuid } from "@/types/identity";
import type {
  ChildListScope,
  ChildRecordUpdate,
  ChildRepository,
  NewChildRecord,
  PageRequest,
} from "../contracts";
import { executeQuery, newDatabaseId, pageQuery, type MySqlDatabase } from "./shared";

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export class MySqlChildRepository implements ChildRepository {
  constructor(private readonly database: MySqlDatabase) {}

  async findById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database.select().from(children).where(eq(children.id, id)).limit(1),
    );
    return rows[0];
  }

  async findByChildCode(childCode: string) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(children)
        .where(eq(children.childCode, childCode))
        .limit(1),
    );
    return rows[0];
  }

  async listCodesByPrefix(prefix: string) {
    const rows = await executeQuery(
      this.database
        .select({ childCode: children.childCode })
        .from(children)
        .where(like(children.childCode, `${escapeLikePattern(prefix)}%`)),
    );
    return rows.map((row) => row.childCode);
  }

  async list(page: PageRequest, search?: string, scope?: ChildListScope) {
    if (
      scope?.accessibleByStudentIds &&
      scope.accessibleByStudentIds.length === 0
    ) {
      return { items: [], total: 0, limit: page.limit, offset: page.offset };
    }

    const conditions = [
      scope?.ownerStudentId
        ? eq(children.ownerStudentId, scope.ownerStudentId)
        : undefined,
      scope?.accessibleByStudentIds
        ? or(
            inArray(children.ownerStudentId, [...scope.accessibleByStudentIds]),
            inArray(
              children.id,
              this.database
                .select({ childId: screeningRecords.childId })
                .from(screeningRecords)
                .where(
                  inArray(screeningRecords.studentId, [
                    ...scope.accessibleByStudentIds,
                  ]),
                ),
            ),
          )
        : undefined,
      search
        ? or(
            like(children.childCode, `%${escapeLikePattern(search)}%`),
            like(children.name, `%${escapeLikePattern(search)}%`),
          )
        : undefined,
    ].filter((condition) => condition !== undefined);

    const filter = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(children)
        .where(filter)
        .orderBy(asc(children.childCode))
        .limit(page.limit)
        .offset(page.offset),
      this.database.select({ total: count() }).from(children).where(filter),
      page,
    );
  }

  async create(input: NewChildRecord) {
    const id = newDatabaseId();
    await executeQuery(this.database.insert(children).values({ ...input, id }));
    const created = await this.findById(id);
    if (!created) {
      throw new Error("Child insert succeeded but the row could not be read.");
    }

    return created;
  }

  async update(id: DatabaseUuid, input: ChildRecordUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database.update(children).set(input).where(eq(children.id, id)),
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
      this.database.delete(children).where(eq(children.id, id)),
    );
    return true;
  }
}
