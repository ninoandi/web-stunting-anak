import "server-only";

import { connection } from "next/server";
import type { CaseStudyFilters } from "@/lib/repositories/contracts";
import type { EnrichedStudentCaseAnalysis } from "@/lib/services/case-studies.service";
import type {
  CaseDifficulty,
  CaseStudy,
  CaseStudySource,
} from "@/types/case-study";
import { caseStudyPageSize } from "@/types/case-study";
import type {
  DatabaseCaseStudy,
  DatabaseStudentCaseAnalysis,
} from "@/types/database";
import type { SubmittedCaseAnalysisView } from "@/types/student-case-analysis";
import { getUserInitials, type SessionUser } from "@/types/user";

export type CaseStudyCatalog = {
  categories: string[];
  difficulty: string;
  page: number;
  pageCount: number;
  pageSize: number;
  search: string;
  source: CaseStudySource;
  summary: {
    categories: number;
    totalCases: number;
  };
  total: number;
  items: CaseStudy[];
};

export type CaseStudyDetailData = {
  study?: CaseStudy;
  myAnalysis?: SubmittedCaseAnalysisView;
  submittedAnalyses: SubmittedCaseAnalysisView[];
  submittedAnalysesTotal: number;
};

export function getCaseStudySource(): CaseStudySource {
  const configuredSource = process.env.CASE_STUDIES_SOURCE;
  if (!configuredSource || configuredSource === "database") {
    return "database";
  }
  if (configuredSource === "mock") {
    return "mock";
  }

  throw new Error("CASE_STUDIES_SOURCE harus bernilai 'database' atau 'mock'.");
}

export async function getPublishedCaseStudyCatalog(input: {
  page: number;
  search: string;
  category: string;
  difficulty: string;
}): Promise<CaseStudyCatalog> {
  await connection();
  const { createServices } = await import("@/lib/services/create-services");
  const service = createServices().caseStudies;
  const requestedPage = normalizePage(input.page);
  const search = input.search.trim().slice(0, 200);
  const category = input.category.trim().slice(0, 120);
  const difficulty = input.difficulty.trim();
  const filters: CaseStudyFilters = {};

  if (search) {
    filters.search = search;
  }
  if (category) {
    filters.category = category;
  }
  if (difficulty) {
    if (!isCaseDifficulty(difficulty)) {
      throw new Error("Tingkat kesulitan studi kasus tidak valid.");
    }
    filters.difficulty = difficulty;
  }

  const [categories, summaryResult, firstResult] = await Promise.all([
    service.listPublishedCategories(),
    service.listPublishedCatalog({}, { limit: 1, offset: 0 }),
    service.listPublishedCatalog(filters, {
      limit: caseStudyPageSize,
      offset: (requestedPage - 1) * caseStudyPageSize,
    }),
  ]);
  const pageCount = Math.max(
    1,
    Math.ceil(firstResult.total / caseStudyPageSize),
  );
  const page = Math.min(requestedPage, pageCount);
  const result =
    page === requestedPage
      ? firstResult
      : await service.listPublishedCatalog(filters, {
          limit: caseStudyPageSize,
          offset: (page - 1) * caseStudyPageSize,
        });

  return {
    categories,
    difficulty,
    page,
    pageCount,
    pageSize: caseStudyPageSize,
    search,
    source: "database",
    summary: {
      categories: categories.length,
      totalCases: summaryResult.total,
    },
    total: result.total,
    items: result.items.map(toCaseStudy),
  };
}

export async function getPublishedCaseStudyBySlug(
  slug: string,
): Promise<CaseStudy | undefined> {
  await connection();
  const { createServices } = await import("@/lib/services/create-services");
  const caseStudy = await createServices().caseStudies.findPublishedBySlug(slug);
  return caseStudy ? toCaseStudy(caseStudy) : undefined;
}

export async function getCaseStudyDetailForActor(
  actor: SessionUser,
  slug: string,
): Promise<CaseStudyDetailData> {
  await connection();
  const { createServices } = await import("@/lib/services/create-services");
  const service = createServices().caseStudies;
  const dbCase = await service.findPublishedBySlug(slug);
  if (!dbCase) {
    return {
      study: undefined,
      myAnalysis: undefined,
      submittedAnalyses: [],
      submittedAnalysesTotal: 0,
    };
  }

  const study = toCaseStudy(dbCase);

  if (actor.role === "mahasiswa") {
    const myAnalysis = await service.getMyAnalysisForCase(actor.id, dbCase.id);
    return {
      study,
      myAnalysis: myAnalysis
        ? toOwnSubmittedAnalysisView(myAnalysis, actor)
        : undefined,
      submittedAnalyses: [],
      submittedAnalysesTotal: 0,
    };
  }

  const pageResult = await service.listEnrichedAnalysesByCase(
    actor.id,
    dbCase.id,
    { limit: 50, offset: 0 },
  );

  return {
    study,
    myAnalysis: undefined,
    submittedAnalyses: pageResult.items.map(toEnrichedSubmittedAnalysisView),
    submittedAnalysesTotal: pageResult.total,
  };
}

function normalizePage(page: number) {
  if (!Number.isSafeInteger(page) || page < 1) {
    return 1;
  }

  return Math.min(page, 10_000);
}

function isCaseDifficulty(value: string): value is CaseDifficulty {
  return value === "Pemula" || value === "Menengah" || value === "Lanjutan";
}

function toCaseStudy(caseStudy: DatabaseCaseStudy): CaseStudy {
  return {
    id: caseStudy.id,
    title: caseStudy.title,
    slug: caseStudy.slug,
    description: caseStudy.description,
    category: caseStudy.category,
    difficulty: caseStudy.difficulty,
    author: caseStudy.authorName ?? "",
    authorId: caseStudy.authorId,
    publishedAt: caseStudy.publishedAt,
    estimatedDuration: caseStudy.estimatedDuration,
    background: caseStudy.background,
    caseDescription: caseStudy.caseDescription,
    supportingData: caseStudy.supportingData,
    riskFactors: caseStudy.riskFactors,
    analysisQuestions: caseStudy.analysisQuestions,
    discussion: caseStudy.discussion,
    recommendations: caseStudy.recommendations,
    references: caseStudy.references,
  };
}

function toOwnSubmittedAnalysisView(
  analysis: DatabaseStudentCaseAnalysis,
  student: SessionUser,
): SubmittedCaseAnalysisView {
  return {
    id: analysis.id,
    caseStudyId: analysis.caseStudyId,
    studentId: analysis.studentId,
    studentName: student.name,
    studentEmail: student.email,
    studentInitials: student.initials,
    answers: analysis.answers,
    reflection: analysis.reflection,
    status: analysis.status,
    createdAtIso: analysis.createdAt.toISOString(),
    updatedAtIso: analysis.updatedAt.toISOString(),
  };
}

function toEnrichedSubmittedAnalysisView(
  analysis: EnrichedStudentCaseAnalysis,
): SubmittedCaseAnalysisView {
  return {
    id: analysis.id,
    caseStudyId: analysis.caseStudyId,
    studentId: analysis.studentId,
    studentName: analysis.studentName,
    studentEmail: analysis.studentEmail,
    studentInitials: getUserInitials(analysis.studentName),
    answers: analysis.answers,
    reflection: analysis.reflection,
    status: analysis.status,
    createdAtIso: analysis.createdAt.toISOString(),
    updatedAtIso: analysis.updatedAt.toISOString(),
  };
}
