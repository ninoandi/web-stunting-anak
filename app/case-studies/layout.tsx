import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { CaseStudiesProvider } from "@/components/case-studies/case-studies-provider";
import { caseStudies as mockCaseStudies } from "@/lib/mock-data/case-studies";
import type { CaseStudySource } from "@/types/case-study";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function CaseStudiesLayout({
  children,
}: {
  children: ReactNode;
}) {
  const source: CaseStudySource =
    process.env.CASE_STUDIES_SOURCE === "mock" ? "mock" : "database";

  return (
    <CaseStudiesProvider
      initialCaseStudies={source === "mock" ? mockCaseStudies : []}
      source={source}
    >
      <div
        className={`${inter.variable} min-h-full`}
        style={{ fontFamily: "var(--font-inter), sans-serif" }}
      >
        {children}
      </div>
    </CaseStudiesProvider>
  );
}
