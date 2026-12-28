"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  type CaseStudy,
} from "@/types/case-study";
import { resolveCaseStudySlug } from "@/lib/migrations/identity-mapping";
import { databaseUuid, isDatabaseUuid } from "@/types/identity";
import type { CaseStudySource } from "@/types/case-study";
import type { StudentCaseAnalysis } from "@/types/student-case-analysis";
import type { DemoUser } from "@/types/user";

export type CaseStudyFormValues = Omit<CaseStudy, "id" | "slug">;

function getAnalysisKey(caseStudyLegacyId: string, studentId: string) {
  return JSON.stringify([caseStudyLegacyId, studentId]);
}

type CaseStudiesContextValue = {
  analyses: Record<string, StudentCaseAnalysis>;
  caseStudies: CaseStudy[];
  deletedCaseStudyIds: string[];
  source: CaseStudySource;
  addCaseStudy: (values: CaseStudyFormValues) => CaseStudy;
  updateCaseStudy: (
    id: string,
    values: CaseStudyFormValues,
    existingCaseStudy?: CaseStudy,
  ) => void;
  deleteCaseStudy: (id: string) => void;
  getAnalysis: (
    caseStudyLegacyId: string,
    studentId: string,
  ) => StudentCaseAnalysis | undefined;
  saveAnalysis: (
    study: Pick<CaseStudy, "id" | "slug">,
    student: DemoUser,
    answers: Record<string, string>,
    reflection: string,
  ) => void;
};

const CaseStudiesContext = createContext<CaseStudiesContextValue | null>(null);

export function CaseStudiesProvider({
  children,
  initialCaseStudies: providedCaseStudies,
  source,
}: {
  children: ReactNode;
  initialCaseStudies: CaseStudy[];
  source: CaseStudySource;
}) {
  const [caseStudies, setCaseStudies] = useState(providedCaseStudies);
  const [deletedCaseStudyIds, setDeletedCaseStudyIds] = useState<string[]>([]);
  const [analyses, setAnalyses] = useState<
    Record<string, StudentCaseAnalysis>
  >({});

  const value = useMemo<CaseStudiesContextValue>(
    () => ({
      analyses,
      caseStudies,
      deletedCaseStudyIds,
      source,
      getAnalysis(caseStudyLegacyId, studentId) {
        return analyses[getAnalysisKey(caseStudyLegacyId, studentId)];
      },
      addCaseStudy(values) {
        const id = `kasus-${crypto.randomUUID()}`;
        const newCaseStudy = { ...values, id, slug: id };
        setCaseStudies((current) => [newCaseStudy, ...current]);
        return newCaseStudy;
      },
      updateCaseStudy(id, values, existingCaseStudy) {
        setDeletedCaseStudyIds((deleted) =>
          deleted.filter((deletedId) => deletedId !== id),
        );
        setCaseStudies((current) => {
          const currentStudy = current.find((study) => study.id === id);
          const study = currentStudy ?? existingCaseStudy;
          if (!study) {
            return current;
          }
          const updatedStudy = { ...study, ...values };
          return currentStudy
            ? current.map((item) => (item.id === id ? updatedStudy : item))
            : [...current, updatedStudy];
        });
      },
      deleteCaseStudy(id) {
        if (source === "database" && !id.startsWith("kasus-")) {
          setDeletedCaseStudyIds((deleted) =>
            deleted.includes(id) ? deleted : [...deleted, id],
          );
        }
        setCaseStudies((current) => current.filter((study) => study.id !== id));
        setAnalyses((current) => {
          return Object.fromEntries(
            Object.entries(current).filter(
              ([, analysis]) => analysis.caseStudyLegacyId !== id,
            ),
          );
        });
      },
      saveAnalysis(study, student, answers, reflection) {
        if (student.role !== "mahasiswa") {
          throw new Error("Hanya mahasiswa yang dapat menyimpan analisis kasus.");
        }

        const key = getAnalysisKey(study.id, student.id);
        const caseStudyResolution = resolveCaseStudySlug(study.slug);
        const caseStudyId = isDatabaseUuid(study.id)
          ? databaseUuid(study.id)
          : caseStudyResolution.status === "mapped"
            ? caseStudyResolution.databaseId
            : null;
        const savedAt = new Date().toISOString();
        setAnalyses((current) => {
          const existing = current[key];
          const analysis: StudentCaseAnalysis = {
            id: existing?.id ?? databaseUuid(crypto.randomUUID()),
            caseStudyId,
            caseStudyLegacyId: study.id,
            studentId: student.id,
            studentName: student.name,
            answers,
            reflection,
            status: "saved",
            createdAt: existing?.createdAt ?? savedAt,
            updatedAt: savedAt,
          };

          return { ...current, [key]: analysis };
        });
      },
    }),
    [analyses, caseStudies, deletedCaseStudyIds, source],
  );

  return (
    <CaseStudiesContext.Provider value={value}>
      {children}
    </CaseStudiesContext.Provider>
  );
}

export function useCaseStudies() {
  const context = useContext(CaseStudiesContext);
  if (!context) {
    throw new Error(
      "useCaseStudies harus digunakan di dalam CaseStudiesProvider.",
    );
  }

  return context;
}
