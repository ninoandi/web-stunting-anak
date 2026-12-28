import {
  date,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import { idColumn, timestamps, uuidColumn } from "./common";
import { users } from "./users";

export const learningMaterials = mysqlTable(
  "learning_materials",
  {
    id: idColumn(),
    slug: varchar("slug", { length: 191 }).notNull(),
    title: varchar("title", { length: 191 }).notNull(),
    description: text("description").notNull(),
    fullDescription: text("full_description").notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    authorId: uuidColumn("author_id")
      .references(() => users.id, { onDelete: "restrict" }),
    authorName: varchar("author_name", { length: 191 }),
    publishedAt: date("published_at", { mode: "string" }).notNull(),
    readingDuration: int("reading_duration").notNull(),
    summary: json("summary").$type<string[]>().notNull(),
    documentType: mysqlEnum("document_type", ["PDF", "Artikel"]).notNull(),
    fileName: varchar("file_name", { length: 255 }),
    fileSize: varchar("file_size", { length: 32 }),
    fileUrl: text("file_url"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("learning_materials_slug_unique").on(table.slug),
    index("learning_materials_category_idx").on(table.category),
    index("learning_materials_author_idx").on(table.authorId),
  ],
);

export const caseStudies = mysqlTable(
  "case_studies",
  {
    id: idColumn(),
    title: varchar("title", { length: 191 }).notNull(),
    slug: varchar("slug", { length: 191 }).notNull(),
    description: text("description").notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    difficulty: mysqlEnum("difficulty", ["Pemula", "Menengah", "Lanjutan"]).notNull(),
    authorId: uuidColumn("author_id").references(() => users.id, {
      onDelete: "restrict",
    }),
    authorName: varchar("author_name", { length: 191 }),
    publishedAt: date("published_at", { mode: "string" }).notNull(),
    estimatedDuration: int("estimated_duration").notNull(),
    background: text("background").notNull(),
    caseDescription: text("case_description").notNull(),
    supportingData: json("supporting_data").$type<string[]>().notNull(),
    riskFactors: json("risk_factors").$type<string[]>().notNull(),
    analysisQuestions: json("analysis_questions").$type<string[]>().notNull(),
    discussion: text("discussion").notNull(),
    recommendations: json("recommendations").$type<string[]>().notNull(),
    references: json("reference_list").$type<string[]>().notNull(),
    status: mysqlEnum("status", ["draft", "published", "archived"])
      .notNull()
      .default("published"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("case_studies_slug_unique").on(table.slug),
    index("case_studies_category_idx").on(table.category),
    index("case_studies_author_idx").on(table.authorId),
    index("case_studies_status_idx").on(table.status),
  ],
);

export const studentCaseAnalyses = mysqlTable(
  "student_case_analyses",
  {
    id: idColumn(),
    caseStudyId: uuidColumn("case_study_id")
      .notNull()
      .references(() => caseStudies.id, { onDelete: "restrict" }),
    studentId: uuidColumn("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    answers: json("answers").$type<Record<string, string>>().notNull(),
    reflection: text("reflection").notNull(),
    status: mysqlEnum("status", ["saved"]).notNull().default("saved"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("student_case_analysis_student_unique").on(
      table.caseStudyId,
      table.studentId,
    ),
    index("student_case_analysis_student_idx").on(table.studentId),
  ],
);
