import {
  date,
  decimal,
  index,
  mysqlEnum,
  mysqlTable,
  text,
} from "drizzle-orm/mysql-core";
import { idColumn, timestamps, uuidColumn } from "./common";
import { children } from "./children";
import { users } from "./users";

export const screeningRecords = mysqlTable(
  "screening_records",
  {
    id: idColumn(),
    childId: uuidColumn("child_id")
      .notNull()
      .references(() => children.id, { onDelete: "restrict" }),
    studentId: uuidColumn("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    examinationDate: date("examination_date", { mode: "string" }).notNull(),
    weight: decimal("weight", { precision: 5, scale: 2, mode: "number" }).notNull(),
    height: decimal("height", { precision: 5, scale: 2, mode: "number" }).notNull(),
    measurementMethod: mysqlEnum("measurement_method", ["lying", "standing"]).notNull(),
    breastfeedingHistory: text("breastfeeding_history").notNull(),
    dietaryPattern: text("dietary_pattern").notNull(),
    diseaseHistory: text("disease_history").notNull(),
    sanitationCondition: text("sanitation_condition").notNull(),
    socioeconomicCondition: text("socioeconomic_condition").notNull(),
    observationNotes: text("observation_notes").notNull(),
    reviewStatus: mysqlEnum("review_status", [
      "pending",
      "reviewed",
      "revision_requested",
    ])
      .notNull()
      .default("pending"),
    ...timestamps(),
  },
  (table) => [
    index("screening_records_child_date_idx").on(
      table.childId,
      table.examinationDate,
    ),
    index("screening_records_student_date_idx").on(
      table.studentId,
      table.examinationDate,
    ),
    index("screening_records_review_status_idx").on(table.reviewStatus),
  ],
);
