import { notFound } from "next/navigation";
import { CaseStudyDetail } from "@/components/case-studies/case-study-detail";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { caseStudies } from "@/lib/mock-data/case-studies";
import {
  getCaseStudyDetailForActor,
  getCaseStudySource,
} from "@/lib/services/case-study-catalog";

export function generateStaticParams() {
  return caseStudies.map(({ slug: id }) => ({ id }));
}

export default async function CaseStudyDetailPage({
  params,
}: PageProps<"/case-studies/[id]">) {
  const actor = await requireCurrentUser();
  const { id } = await params;
  const source = getCaseStudySource();
  if (source === "mock") {
    return (
      <CaseStudyDetail
        slug={id}
        source={source}
        submittedAnalyses={[]}
        submittedAnalysesTotal={0}
      />
    );
  }

  const detail = await getCaseStudyDetailForActor(actor, id);
  if (!detail.study) {
    notFound();
  }

  return (
    <CaseStudyDetail
      initialStudentAnalysis={detail.myAnalysis}
      serverStudy={detail.study}
      slug={id}
      source={source}
      submittedAnalyses={detail.submittedAnalyses}
      submittedAnalysesTotal={detail.submittedAnalysesTotal}
    />
  );
}
