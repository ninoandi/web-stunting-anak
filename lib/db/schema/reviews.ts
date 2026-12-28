import {
  index,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { idColumn, timestamps, uuidColumn } from "./common";
import { screeningRecords } from "./screenings";
import { users } from "./users";

export const screeningReviews = mysqlTable(
  "screening_reviews",
  {
    id: idColumn(),
    screeningId: uuidColumn("screening_id")
      .notNull()
      .references(() => screeningRecords.id, { onDelete: "cascade" }),
    lecturerId: uuidColumn("lecturer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    feedback: text("feedback").notNull(),
    riskFactorFeedback: text("risk_factor_feedback").notNull(),
    recommendation: text("recommendation").notNull(),
    followUpQuestions: text("follow_up_questions").notNull(),
    status: mysqlEnum("status", [
      "pending",
      "reviewed",
      "revision_requested",
    ])
      .notNull()
      .default("pending"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("screening_review_reviewer_unique").on(
      table.screeningId,
      table.lecturerId,
    ),
    index("screening_reviews_lecturer_idx").on(table.lecturerId),
  ],
);
