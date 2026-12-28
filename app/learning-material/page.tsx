import { MaterialLibrary } from "@/components/learning/material-library";
import { requireCurrentUser } from "@/lib/auth/current-user";
import {
  getLearningMaterialCatalog,
  getLearningMaterialSource,
} from "@/lib/services/learning-material-catalog";
import { learningMaterialPageSize } from "@/types/learning-material";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LearningMaterialPage({
  searchParams,
}: PageProps<"/learning-material">) {
  await requireCurrentUser();
  const params: SearchParams = await searchParams;
  const pageValue = Number(firstValue(params.page) ?? "1");
  const page = Number.isSafeInteger(pageValue) && pageValue >= 1 ? pageValue : 1;
  const source = getLearningMaterialSource();
  const search = firstValue(params.q) ?? "";
  const category = firstValue(params.category) ?? "Semua kategori";
  const documentType = firstValue(params.type) ?? "Semua tipe";

  if (source === "mock") {
    return (
      <MaterialLibrary
        categories={[]}
        category={category}
        documentType={documentType}
        page={page}
        pageCount={1}
        pageSize={learningMaterialPageSize}
        search={search}
        serverMaterials={[]}
        source={source}
        summary={{ categories: 0, documents: 0, totalMaterials: 0 }}
        total={0}
        key={source}
      />
    );
  }

  const catalog = await getLearningMaterialCatalog({
    page,
    search,
    category,
    documentType,
  });

  return (
    <MaterialLibrary
      categories={catalog.categories}
      category={catalog.category}
      documentType={catalog.documentType}
      page={catalog.page}
      pageCount={catalog.pageCount}
      pageSize={learningMaterialPageSize}
      search={catalog.search}
      serverMaterials={catalog.items}
      source={catalog.source}
      summary={catalog.summary}
      total={catalog.total}
      key={catalog.source}
    />
  );
}
