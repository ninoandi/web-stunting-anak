import "server-only";

import { randomUUID } from "node:crypto";
import { count } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import type * as schema from "@/lib/db/schema";
import type { PageRequest, PageResult } from "../contracts";
import { DatabaseError, type DatabaseErrorKind } from "@/lib/services/errors";
import { databaseUuid, type DatabaseUuid } from "@/types/identity";

export type MySqlDatabase = MySql2Database<typeof schema>;

function getDriverCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return undefined;
}

function classifyDatabaseError(error: unknown): DatabaseErrorKind {
  switch (getDriverCode(error)) {
    case "ER_DUP_ENTRY":
      return "unique";
    case "ER_NO_REFERENCED_ROW_2":
    case "ER_ROW_IS_REFERENCED_2":
      return "foreign-key";
    case "ER_DATA_TOO_LONG":
    case "ER_TRUNCATED_WRONG_VALUE":
    case "ER_BAD_NULL_ERROR":
      return "invalid-data";
    case "ECONNREFUSED":
    case "PROTOCOL_CONNECTION_LOST":
    case "ETIMEDOUT":
      return "unavailable";
    default:
      return "unknown";
  }
}

export async function executeQuery<T>(
  query: PromiseLike<T>,
): Promise<T> {
  try {
    return await query;
  } catch (error) {
    if (error instanceof DatabaseError) {
      throw error;
    }

    throw new DatabaseError(classifyDatabaseError(error), error);
  }
}

export async function pageQuery<T>(
  rowsQuery: PromiseLike<T[]>,
  totalQuery: PromiseLike<Array<{ total: number }>>,
  page: PageRequest,
): Promise<PageResult<T>> {
  const [items, totals] = await Promise.all([
    executeQuery(rowsQuery),
    executeQuery(totalQuery),
  ]);

  return {
    items,
    total: totals[0]?.total ?? 0,
    limit: page.limit,
    offset: page.offset,
  };
}

export function newDatabaseId(): DatabaseUuid {
  return databaseUuid(randomUUID());
}

export const rowCount = count;
