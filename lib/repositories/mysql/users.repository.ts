import "server-only";

import { and, asc, eq, inArray, like, or, type SQL } from "drizzle-orm";
import { users } from "@/lib/db/schema";
import { isUserRole, type UserRole } from "@/types/user";
import type {
  ManagedUserRecord,
  NewUserRecord,
  PageRequest,
  UserAuthRecord,
  UserListFilters,
  UserRecord,
  UserRecordUpdate,
  UserRepository,
  UserRoleSummary,
} from "../contracts";
import {
  executeQuery,
  newDatabaseId,
  pageQuery,
  rowCount,
  type MySqlDatabase,
} from "./shared";

const userProjection = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
};

const managedUserProjection = {
  ...userProjection,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

const userAuthProjection = {
  ...userProjection,
  passwordHash: users.passwordHash,
};

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, "\\$&");
}

export class MySqlUserRepository implements UserRepository {
  constructor(private readonly database: MySqlDatabase) {}

  async findById(id: UserRecord["id"]): Promise<UserRecord | undefined> {
    const rows = await executeQuery(
      this.database
        .select(userProjection)
        .from(users)
        .where(eq(users.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async findAuthById(
    id: UserRecord["id"],
  ): Promise<UserAuthRecord | undefined> {
    const rows = await executeQuery(
      this.database
        .select(userAuthProjection)
        .from(users)
        .where(eq(users.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async findManagedById(
    id: UserRecord["id"],
  ): Promise<ManagedUserRecord | undefined> {
    const rows = await executeQuery(
      this.database
        .select(managedUserProjection)
        .from(users)
        .where(eq(users.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async findByEmail(email: string): Promise<UserRecord | undefined> {
    const rows = await executeQuery(
      this.database
        .select(userProjection)
        .from(users)
        .where(eq(users.email, email))
        .limit(1),
    );
    return rows[0];
  }

  async findAuthByEmail(email: string): Promise<UserAuthRecord | undefined> {
    const rows = await executeQuery(
      this.database
        .select(userAuthProjection)
        .from(users)
        .where(eq(users.email, email))
        .limit(1),
    );
    return rows[0];
  }

  async findByIds(ids: readonly UserRecord["id"][]): Promise<UserRecord[]> {
    if (ids.length === 0) {
      return [];
    }

    return executeQuery(
      this.database
        .select(userProjection)
        .from(users)
        .where(inArray(users.id, [...ids])),
    );
  }

  async listByRole(role: UserRole, page: PageRequest) {
    return pageQuery(
      this.database
        .select(userProjection)
        .from(users)
        .where(eq(users.role, role))
        .orderBy(asc(users.name))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: rowCount() })
        .from(users)
        .where(eq(users.role, role)),
      page,
    );
  }

  async list(filters: UserListFilters, page: PageRequest) {
    const conditions: SQL[] = [];
    if (filters.role) {
      conditions.push(eq(users.role, filters.role));
    }
    if (filters.search) {
      const pattern = `%${escapeLikePattern(filters.search)}%`;
      conditions.push(
        or(like(users.name, pattern), like(users.email, pattern))!,
      );
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select(managedUserProjection)
        .from(users)
        .where(where)
        .orderBy(asc(users.name), asc(users.email))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: rowCount() })
        .from(users)
        .where(where),
      page,
    );
  }

  async countByRole(): Promise<UserRoleSummary> {
    const rows = await executeQuery(
      this.database
        .select({
          role: users.role,
          total: rowCount(),
        })
        .from(users)
        .groupBy(users.role),
    );

    const summary: UserRoleSummary = {
      total: 0,
      admin: 0,
      dosen: 0,
      mahasiswa: 0,
    };

    for (const row of rows) {
      if (isUserRole(row.role)) {
        const countValue = Number(row.total) || 0;
        summary[row.role] = countValue;
        summary.total += countValue;
      }
    }

    return summary;
  }

  async create(input: NewUserRecord): Promise<ManagedUserRecord> {
    const id = newDatabaseId();
    await executeQuery(this.database.insert(users).values({ ...input, id }));
    const created = await this.findManagedById(id);
    if (!created) {
      throw new Error("Pembuatan akun berhasil tetapi data tidak dapat dibaca.");
    }

    return created;
  }

  async update(
    id: UserRecord["id"],
    input: UserRecordUpdate,
  ): Promise<ManagedUserRecord | undefined> {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database.update(users).set(input).where(eq(users.id, id)),
      );
    }

    return this.findManagedById(id);
  }

  async delete(id: UserRecord["id"]): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing) {
      return false;
    }

    await executeQuery(this.database.delete(users).where(eq(users.id, id)));
    return true;
  }
}
