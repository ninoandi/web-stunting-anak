import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { datetime, varchar } from "drizzle-orm/mysql-core";
import { databaseUuid, type DatabaseUuid } from "@/types/identity";

export function uuidColumn(name: string) {
  return varchar(name, { length: 36 }).$type<DatabaseUuid>();
}

export function idColumn() {
  return uuidColumn("id")
    .primaryKey()
    .$defaultFn(() => databaseUuid(randomUUID()));
}

export function timestamps() {
  return {
    createdAt: datetime("created_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`),
    updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)`),
  };
}
