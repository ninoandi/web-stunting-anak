import { CaseStudyLibrary } from "@/components/case-studies/case-study-library";
import { requireCurrentUser } from "@/lib/auth/current-user";
import {
  getCaseStudySource,
  getPublishedCaseStudyCatalog,
} from "@/lib/services/case-study-catalog";
import { caseStudyPageSize } from "@/types/case-study";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function CaseStudiesPage({
  searchParams,
}: PageProps<"/case-studies">) {
  await requireCurrentUser();
  const params: SearchParams = await searchParams;
  const pageValue = Number(firstValue(params.page) ?? "1");
  const page = Number.isSafeInteger(pageValue) && pageValue >= 1 ? pageValue : 1;
  const source = getCaseStudySource();
  const search = firstValue(params.q) ?? "";
  const category = firstValue(params.category) ?? "";
  const difficulty = firstValue(params.difficulty) ?? "";

  if (source === "mock") {
    return (
      <CaseStudyLibrary
        categories={[]}
        category={category}
        difficulty={difficulty}
        page={page}
        pageCount={1}
        pageSize={caseStudyPageSize}
        search={search}
        serverItems={[]}
        source={source}
        summary={{ categories: 0, totalCases: 0 }}
        total={0}
        key={source}
      />
    );
  }

  const catalog = await getPublishedCaseStudyCatalog({
    page,
    search,
    category,
    difficulty,
  });

  return (
    <CaseStudyLibrary
      categories={catalog.categories}
      category={category}
      difficulty={catalog.difficulty}
      page={catalog.page}
      pageCount={catalog.pageCount}
      pageSize={catalog.pageSize}
      search={catalog.search}
      serverItems={catalog.items}
      source={catalog.source}
      summary={catalog.summary}
      total={catalog.total}
      key={catalog.source}
    />
  );
}
