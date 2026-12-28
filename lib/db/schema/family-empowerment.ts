import {
  boolean,
  date,
  index,
  mysqlEnum,
  mysqlTable,
  text,
  varchar,
} from "drizzle-orm/mysql-core";
import {
  empowermentPlanStatuses,
  familyGuideCategories,
} from "@/types/family-empowerment";
import { children } from "./children";
import { idColumn, timestamps, uuidColumn } from "./common";
import { users } from "./users";

export const familyGuides = mysqlTable(
  "family_guides",
  {
    id: idColumn(),
    title: varchar("title", { length: 191 }).notNull(),
    category: mysqlEnum("category", familyGuideCategories).notNull(),
    targetAudience: varchar("target_audience", { length: 120 }).notNull(),
    summary: text("summary").notNull(),
    actionSteps: text("action_steps").notNull(),
    createdBy: uuidColumn("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    ...timestamps(),
  },
  (table) => [
    index("family_guides_category_idx").on(table.category),
    index("family_guides_created_by_idx").on(table.createdBy),
  ],
);

export const familyEmpowermentPlans = mysqlTable(
  "family_empowerment_plans",
  {
    id: idColumn(),
    childId: uuidColumn("child_id")
      .notNull()
      .references(() => children.id, { onDelete: "restrict" }),
    studentId: uuidColumn("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    guardianName: varchar("guardian_name", { length: 191 }).notNull(),
    checklistAsiMpasi: boolean("checklist_asi_mpasi").notNull().default(false),
    checklistImunisasi: boolean("checklist_imunisasi").notNull().default(false),
    checklistSanitasiAir: boolean("checklist_sanitasi_air")
      .notNull()
      .default(false),
    checklistPhbs: boolean("checklist_phbs").notNull().default(false),
    checklistPosyandu: boolean("checklist_posyandu").notNull().default(false),
    actionPlan: text("action_plan").notNull(),
    familyCommitment: text("family_commitment").notNull(),
    followUpDate: date("follow_up_date", { mode: "string" }),
    status: mysqlEnum("status", empowermentPlanStatuses)
      .notNull()
      .default("direncanakan"),
    ...timestamps(),
  },
  (table) => [
    index("family_plans_student_updated_idx").on(
      table.studentId,
      table.updatedAt,
    ),
    index("family_plans_child_idx").on(table.childId),
    index("family_plans_status_idx").on(table.status),
  ],
);
