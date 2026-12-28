"use server";

import { revalidatePath } from "next/cache";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { ServiceError } from "@/lib/services/errors";

export type LearningMaterialMutationResult =
  | {
      ok: true;
      message: string;
      slug?: string;
    }
  | {
      ok: false;
      message: string;
    };

function parseSummaryLines(raw: FormDataEntryValue | null): string[] {
  return String(raw ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseReadingDuration(raw: FormDataEntryValue | null): number {
  const text = String(raw ?? "").trim();
  if (!text) {
    return 10;
  }

  const parsed = Number(text);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : Number.NaN;
}

function extractUploadedFile(entry: FormDataEntryValue | null): File | null {
  if (entry instanceof File && entry.size > 0) {
    return entry;
  }

  return null;
}

function formatActionError(
  error: unknown,
  fallbackMessage: string,
): LearningMaterialMutationResult {
  if (error instanceof ServiceError) {
    return {
      ok: false,
      message: error.message,
    };
  }

  console.error(fallbackMessage, error);
  return {
    ok: false,
    message: fallbackMessage,
  };
}

export async function createLearningMaterialAction(
  input: FormData,
): Promise<LearningMaterialMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);

  try {
    const created =
      await createServices().learningMaterials.createMaterialWithPdf(actor.id, {
        title: String(input.get("title") ?? ""),
        description: String(input.get("description") ?? ""),
        fullDescription: String(input.get("fullDescription") ?? ""),
        category: String(input.get("category") ?? ""),
        publishedAt: String(input.get("publishedAt") ?? ""),
        readingDuration: parseReadingDuration(input.get("readingDuration")),
        summary: parseSummaryLines(input.get("summary")),
        file: extractUploadedFile(input.get("document")),
      });

    revalidatePath("/learning-material");
    revalidatePath(`/learning-material/${created.slug}`);

    return {
      ok: true,
      slug: created.slug,
      message: `Materi "${created.title}" berhasil disimpan.`,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menyimpan materi pembelajaran.",
    );
  }
}

export async function updateLearningMaterialAction(
  input: FormData,
): Promise<LearningMaterialMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const materialId = String(input.get("materialId") ?? "").trim();

  try {
    const updated =
      await createServices().learningMaterials.updateMaterialWithPdf(
        actor.id,
        materialId,
        {
          title: String(input.get("title") ?? ""),
          description: String(input.get("description") ?? ""),
          fullDescription: String(input.get("fullDescription") ?? ""),
          category: String(input.get("category") ?? ""),
          publishedAt: String(input.get("publishedAt") ?? ""),
          readingDuration: parseReadingDuration(input.get("readingDuration")),
          summary: parseSummaryLines(input.get("summary")),
          file: extractUploadedFile(input.get("document")),
          removeDocument: input.get("removeDocument") === "true",
        },
      );

    revalidatePath("/learning-material");
    revalidatePath(`/learning-material/${updated.slug}`);

    return {
      ok: true,
      slug: updated.slug,
      message: `Materi "${updated.title}" berhasil diperbarui.`,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui materi pembelajaran.",
    );
  }
}

export async function deleteLearningMaterialAction(
  input: FormData,
): Promise<LearningMaterialMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const materialId = String(input.get("materialId") ?? "").trim();

  try {
    const deleted =
      await createServices().learningMaterials.deleteMaterialWithPdf(
        actor.id,
        materialId,
      );

    revalidatePath("/learning-material");
    revalidatePath(`/learning-material/${deleted.slug}`);

    return {
      ok: true,
      slug: deleted.slug,
      message: `Materi "${deleted.title}" berhasil dihapus.`,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus materi pembelajaran.",
    );
  }
}
