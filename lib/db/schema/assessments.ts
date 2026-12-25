import { sql } from "drizzle-orm";
import {
  boolean,
  datetime,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import {
  assessmentCategories,
  assessmentOptionKeys,
  assessmentStatuses,
} from "@/types/assessment";
import { idColumn, timestamps, uuidColumn } from "./common";
import { users } from "./users";

export const assessments = mysqlTable(
  "assessments",
  {
    id: idColumn(),
    title: varchar("title", { length: 191 }).notNull(),
    description: text("description").notNull(),
    category: mysqlEnum("category", assessmentCategories).notNull(),
    durationMinutes: int("duration_minutes").notNull().default(20),
    passingScore: int("passing_score").notNull().default(70),
    status: mysqlEnum("status", assessmentStatuses).notNull().default("draft"),
    createdBy: uuidColumn("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    ...timestamps(),
  },
  (table) => [
    index("assessments_status_category_idx").on(table.status, table.category),
    index("assessments_created_by_idx").on(table.createdBy),
  ],
);

export const assessmentQuestions = mysqlTable(
  "assessment_questions",
  {
    id: idColumn(),
    assessmentId: uuidColumn("assessment_id")
      .notNull()
      .references(() => assessments.id, { onDelete: "cascade" }),
    orderIndex: int("order_index").notNull(),
    questionText: text("question_text").notNull(),
    optionA: text("option_a").notNull(),
    optionB: text("option_b").notNull(),
    optionC: text("option_c").notNull(),
    optionD: text("option_d").notNull(),
    correctOption: mysqlEnum("correct_option", assessmentOptionKeys).notNull(),
    explanation: text("explanation").notNull(),
    ...timestamps(),
  },
  (table) => [
    index("assessment_questions_assessment_order_idx").on(
      table.assessmentId,
      table.orderIndex,
    ),
  ],
);

export const assessmentAttempts = mysqlTable(
  "assessment_attempts",
  {
    id: idColumn(),
    assessmentId: uuidColumn("assessment_id")
      .notNull()
      .references(() => assessments.id, { onDelete: "cascade" }),
    studentId: uuidColumn("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    score: int("score").notNull(),
    correctCount: int("correct_count").notNull(),
    totalQuestions: int("total_questions").notNull(),
    passed: boolean("passed").notNull(),
    submittedAt: datetime("submitted_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`),
    createdAt: timestamps().createdAt,
  },
  (table) => [
    index("assessment_attempts_assessment_submitted_idx").on(
      table.assessmentId,
      table.submittedAt,
    ),
    index("assessment_attempts_student_submitted_idx").on(
      table.studentId,
      table.submittedAt,
    ),
  ],
);

export const assessmentAnswers = mysqlTable(
  "assessment_answers",
  {
    id: idColumn(),
    attemptId: uuidColumn("attempt_id")
      .notNull()
      .references(() => assessmentAttempts.id, { onDelete: "cascade" }),
    questionId: uuidColumn("question_id")
      .notNull()
      .references(() => assessmentQuestions.id, { onDelete: "cascade" }),
    selectedOption: mysqlEnum(
      "selected_option",
      assessmentOptionKeys,
    ).notNull(),
    isCorrect: boolean("is_correct").notNull(),
  },
  (table) => [
    uniqueIndex("assessment_answers_attempt_question_unique").on(
      table.attemptId,
      table.questionId,
    ),
    index("assessment_answers_question_idx").on(table.questionId),
  ],
);
