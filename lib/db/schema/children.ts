import {
  date,
  index,
  mysqlEnum,
  mysqlTable,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import { idColumn, timestamps, uuidColumn } from "./common";
import { users } from "./users";

export const children = mysqlTable(
  "children",
  {
    id: idColumn(),
    childCode: varchar("child_code", { length: 64 }).notNull(),
    name: varchar("name", { length: 191 }),
    birthDate: date("birth_date", { mode: "string" }).notNull(),
    gender: mysqlEnum("gender", ["male", "female"]).notNull(),
    ownerStudentId: uuidColumn("owner_student_id").references(() => users.id, {
      onDelete: "set null",
    }),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("children_child_code_unique").on(table.childCode),
    index("children_birth_date_idx").on(table.birthDate),
    index("children_owner_student_idx").on(table.ownerStudentId),
  ],
);
