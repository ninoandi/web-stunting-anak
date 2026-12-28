export type MaterialCategory =
  | "Dasar Stunting"
  | "Faktor Penyebab"
  | "Antropometri"
  | "Gizi dan Nutrisi"
  | "Pencegahan"
  | "Penanganan";

export type MaterialDocumentType = "PDF" | "Artikel";
export type LearningMaterialSource = "database" | "mock";

export const learningMaterialPageSize = 6;

export interface LearningMaterial {
  /** Display snapshot only; author identity is represented by a database UUID when known. */
  author: string;
  authorId?: string | null;
  category: string;
  description: string;
  documentType: MaterialDocumentType;
  fileName?: string;
  fileSize?: string;
  fileUrl?: string;
  /** Legacy frontend key; database records use a UUID `id` and this `slug`. */
  id: string;
  slug: string;
  publishedAt: string;
  readingDuration: number;
  summary: string[];
  title: string;
  fullDescription: string;
}

export type {
  DatabaseLearningMaterial,
  NewDatabaseLearningMaterial,
} from "@/types/database";
