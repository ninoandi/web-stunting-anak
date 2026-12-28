import {
  index,
  mysqlEnum,
  mysqlTable,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import { userRoles } from "@/types/user";
import { idColumn, timestamps, uuidColumn } from "./common";

export const users = mysqlTable(
  "users",
  {
    id: idColumn(),
    name: varchar("name", { length: 191 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: mysqlEnum("role", userRoles).notNull(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
    index("users_role_idx").on(table.role),
  ],
);

export const lecturerStudentAssignments = mysqlTable(
  "lecturer_student_assignments",
  {
    id: idColumn(),
    lecturerId: uuidColumn("lecturer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentId: uuidColumn("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamps().createdAt,
  },
  (table) => [
    uniqueIndex("lecturer_student_assignment_unique").on(
      table.lecturerId,
      table.studentId,
    ),
    index("lecturer_student_assignment_student_idx").on(table.studentId),
  ],
);
