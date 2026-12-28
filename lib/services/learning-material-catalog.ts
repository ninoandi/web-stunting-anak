import "server-only";

import { connection } from "next/server";
import { learningMaterials as mockMaterials } from "@/lib/mock-data/materials";
import type {
  LearningMaterialFilters,
  LearningMaterialSummary,
} from "@/lib/repositories/contracts";
import {
  learningMaterialPageSize,
  type DatabaseLearningMaterial,
  type LearningMaterial,
  type LearningMaterialSource,
} from "@/types/learning-material";

export type LearningMaterialCatalog = {
  categories: string[];
  page: number;
  pageSize: number;
  pageCount: number;
  search: string;
  category: string;
  documentType: string;
  source: LearningMaterialSource;
  summary: LearningMaterialSummary;
  total: number;
  items: LearningMaterial[];
};

export function getLearningMaterialSource(): LearningMaterialSource {
  const configuredSource = process.env.LEARNING_MATERIALS_SOURCE;
  if (!configuredSource || configuredSource === "database") {
    return "database";
  }
  if (configuredSource === "mock") {
    return "mock";
  }

  throw new Error(
    "LEARNING_MATERIALS_SOURCE harus bernilai 'database' atau 'mock'.",
  );
}

export async function getLearningMaterialCatalog(input: {
  page: number;
  search: string;
  category: string;
  documentType: string;
}): Promise<LearningMaterialCatalog> {
  await connection();
  const source = getLearningMaterialSource();
  const page = normalizePageNumber(input.page);
  const search = input.search.trim();
  const category = input.category.trim() || "Semua kategori";
  const documentType = input.documentType.trim() || "Semua tipe";
  const filters = buildFilters(search, category, documentType);

  if (source === "mock") {
    return getMockCatalog({
      page,
      search,
      category,
      documentType,
    });
  }

  const { createServices } = await import("@/lib/services/create-services");
  const service = createServices().learningMaterials;
  const [categories, summary, firstResult] = await Promise.all([
    service.listCatalogCategories(),
    service.getCatalogSummary(),
    service.listCatalog(filters, {
      limit: learningMaterialPageSize,
      offset: (page - 1) * learningMaterialPageSize,
    }),
  ]);
  const pageCount = Math.max(
    1,
    Math.ceil(firstResult.total / learningMaterialPageSize),
  );
  const normalizedPage = Math.min(page, pageCount);
  const result =
    normalizedPage === page
      ? firstResult
      : await service.listCatalog(filters, {
          limit: learningMaterialPageSize,
          offset: (normalizedPage - 1) * learningMaterialPageSize,
        });

  return {
    categories,
    page: normalizedPage,
    pageSize: learningMaterialPageSize,
    pageCount,
    search,
    category,
    documentType,
    source,
    summary,
    total: result.total,
    items: result.items.map(toLearningMaterial),
  };
}

export async function getLearningMaterialBySlug(
  slug: string,
): Promise<{ material?: LearningMaterial; source: LearningMaterialSource }> {
  await connection();
  const source = getLearningMaterialSource();

  if (source === "mock") {
    return {
      material: mockMaterials.find((material) => material.slug === slug),
      source,
    };
  }

  const { createServices } = await import("@/lib/services/create-services");
  const material = await createServices().learningMaterials.findCatalogBySlug(
    slug,
  );
  return {
    material: material ? toLearningMaterial(material) : undefined,
    source,
  };
}

function buildFilters(
  search: string,
  category: string,
  documentType: string,
): LearningMaterialFilters {
  const filters: LearningMaterialFilters = {};
  if (search) {
    filters.search = search;
  }
  if (category && category !== "Semua kategori") {
    filters.category = category;
  }
  if (documentType && documentType !== "Semua tipe") {
    if (documentType !== "PDF" && documentType !== "Artikel") {
      throw new Error("Tipe dokumen materi tidak valid.");
    }
    filters.documentType = documentType;
  }

  return filters;
}

function getMockCatalog(input: {
  page: number;
  search: string;
  category: string;
  documentType: string;
}): LearningMaterialCatalog {
  const normalizedSearch = input.search.toLocaleLowerCase("id-ID");
  const filtered = mockMaterials
    .filter((material) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          material.title,
          material.description,
          material.author,
          material.category,
        ].some((value) =>
          value.toLocaleLowerCase("id-ID").includes(normalizedSearch),
        );
      const matchesCategory =
        !input.category ||
        input.category === "Semua kategori" ||
        material.category === input.category;
      const matchesType =
        !input.documentType ||
        input.documentType === "Semua tipe" ||
        material.documentType === input.documentType;

      return matchesSearch && matchesCategory && matchesType;
    })
    .sort((left, right) => left.title.localeCompare(right.title, "id-ID"));
  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / learningMaterialPageSize),
  );
  const page = Math.min(input.page, pageCount);
  const offset = (page - 1) * learningMaterialPageSize;

  return {
    categories: [...new Set(mockMaterials.map(({ category }) => category))].sort(
      (left, right) => left.localeCompare(right, "id-ID"),
    ),
    page,
    pageSize: learningMaterialPageSize,
    pageCount,
    search: input.search,
    category: input.category,
    documentType: input.documentType,
    source: "mock",
    summary: summarizeMockMaterials(),
    total: filtered.length,
    items: filtered.slice(offset, offset + learningMaterialPageSize),
  };
}

function summarizeMockMaterials(): LearningMaterialSummary {
  return {
    totalMaterials: mockMaterials.length,
    documents: mockMaterials.filter(({ fileUrl }) => fileUrl).length,
    categories: new Set(mockMaterials.map(({ category }) => category)).size,
  };
}

function normalizePageNumber(page: number): number {
  if (!Number.isSafeInteger(page) || page < 1) {
    return 1;
  }

  return Math.min(page, 10_000);
}

function toServerFileRouteUrl(material: DatabaseLearningMaterial): string | undefined {
  if (!material.fileUrl || material.documentType !== "PDF") {
    return undefined;
  }

  if (material.fileUrl.startsWith(`/api/learning-materials/${material.id}/file`)) {
    return material.fileUrl;
  }

  return `/api/learning-materials/${material.id}/file`;
}

function toLearningMaterial(
  material: DatabaseLearningMaterial,
): LearningMaterial {
  const servedFileUrl = toServerFileRouteUrl(material);

  return {
    id: material.id,
    slug: material.slug,
    title: material.title,
    description: material.description,
    fullDescription: material.fullDescription,
    category: material.category,
    author: material.authorName ?? "",
    authorId: material.authorId,
    publishedAt: material.publishedAt,
    readingDuration: material.readingDuration,
    summary: material.summary,
    documentType: material.documentType,
    ...(material.fileName ? { fileName: material.fileName } : {}),
    ...(material.fileSize ? { fileSize: material.fileSize } : {}),
    ...(servedFileUrl ? { fileUrl: servedFileUrl } : {}),
  };
}
