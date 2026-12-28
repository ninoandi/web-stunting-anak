import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { ValidationError } from "@/lib/services/errors";
import {
  databaseUuid,
  isDatabaseUuid,
  type DatabaseUuid,
} from "@/types/identity";

export const MAX_LEARNING_MATERIAL_PDF_BYTES = 10 * 1024 * 1024;

export const DEFAULT_LEARNING_MATERIAL_UPLOAD_DIR = path.join(
  process.cwd(),
  "storage",
  "uploads",
  "learning-materials",
);

const PDF_MAGIC_HEADER = "%PDF-";

export type SavedMaterialPdf = {
  storedKey: DatabaseUuid;
  fileName: string;
  fileSize: string;
};

export function formatMaterialFileSize(bytes: number): string {
  const formatter = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 1,
  });

  if (bytes >= 1024 * 1024) {
    return `${formatter.format(bytes / (1024 * 1024))} MB`;
  }

  return `${formatter.format(Math.max(0.1, bytes / 1024))} KB`;
}

export function sanitizeOriginalPdfName(rawName: string): string {
  const baseName = path.posix
    .basename(rawName.replace(/\\/g, "/"))
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, "")
    .trim();

  if (!baseName) {
    return "dokumen-materi.pdf";
  }

  const normalized = baseName.toLowerCase().endsWith(".pdf")
    ? baseName
    : `${baseName}.pdf`;

  if (normalized.length <= 255) {
    return normalized;
  }

  return `${normalized.slice(0, 251)}.pdf`;
}

export function buildMaterialFileUrl(
  materialId: DatabaseUuid,
  storedKey: DatabaseUuid,
): string {
  return `/api/learning-materials/${materialId}/file?key=${storedKey}`;
}

export function extractStoredPdfKey(
  fileUrl: string | null | undefined,
): DatabaseUuid | null {
  if (!fileUrl || !fileUrl.startsWith("/api/learning-materials/")) {
    return null;
  }

  try {
    const parsed = new URL(fileUrl, "http://localhost");
    if (
      !parsed.pathname.startsWith("/api/learning-materials/") ||
      !parsed.pathname.endsWith("/file")
    ) {
      return null;
    }

    const key = parsed.searchParams.get("key");
    return isDatabaseUuid(key) ? key : null;
  } catch {
    return null;
  }
}

export function resolveStoredMaterialPdfPath(
  storedKey: string,
  baseDir?: string,
): string | null {
  if (!isDatabaseUuid(storedKey)) {
    return null;
  }

  const resolvedBase = baseDir
    ? path.resolve(/* turbopackIgnore: true */ baseDir)
    : path.join(
        /* turbopackIgnore: true */ process.cwd(),
        "storage",
        "uploads",
        "learning-materials",
      );
  const candidate = path.join(resolvedBase, `${storedKey}.pdf`);
  if (!candidate.startsWith(`${resolvedBase}${path.sep}`)) {
    return null;
  }

  return candidate;
}

export async function saveValidatedMaterialPdf(
  file: File,
  options?: { baseDir?: string },
): Promise<SavedMaterialPdf> {
  if (!(file instanceof File) || file.size <= 0) {
    throw new ValidationError("File PDF tidak boleh kosong.");
  }

  if (file.size > MAX_LEARNING_MATERIAL_PDF_BYTES) {
    throw new ValidationError("Ukuran file PDF maksimal 10 MB.");
  }

  if (file.type !== "application/pdf") {
    throw new ValidationError(
      "Format dokumen harus berupa file PDF (application/pdf).",
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.byteLength <= 0) {
    throw new ValidationError("File PDF tidak boleh kosong.");
  }

  if (buffer.byteLength > MAX_LEARNING_MATERIAL_PDF_BYTES) {
    throw new ValidationError("Ukuran file PDF maksimal 10 MB.");
  }

  const magicPrefix = buffer.subarray(0, PDF_MAGIC_HEADER.length).toString("ascii");
  if (buffer.byteLength < PDF_MAGIC_HEADER.length || magicPrefix !== PDF_MAGIC_HEADER) {
    throw new ValidationError(
      "Isi dokumen tidak valid. Pastikan file yang diunggah adalah PDF asli.",
    );
  }

  const targetDir = options?.baseDir ?? DEFAULT_LEARNING_MATERIAL_UPLOAD_DIR;
  await mkdir(targetDir, { recursive: true });

  const storedKey = databaseUuid(randomUUID());
  const targetPath = resolveStoredMaterialPdfPath(storedKey, targetDir);
  if (!targetPath) {
    throw new Error("Gagal menentukan lokasi penyimpanan file PDF.");
  }

  await writeFile(targetPath, buffer);

  return {
    storedKey,
    fileName: sanitizeOriginalPdfName(file.name),
    fileSize: formatMaterialFileSize(buffer.byteLength),
  };
}

export async function deleteStoredMaterialPdfKey(
  storedKey: string,
  options?: { baseDir?: string },
): Promise<void> {
  const targetDir = options?.baseDir ?? DEFAULT_LEARNING_MATERIAL_UPLOAD_DIR;
  const targetPath = resolveStoredMaterialPdfPath(storedKey, targetDir);
  if (!targetPath) {
    return;
  }

  try {
    await unlink(targetPath);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return;
    }

    throw error;
  }
}

export async function deleteStoredMaterialPdfByUrl(
  fileUrl: string | null | undefined,
  options?: { baseDir?: string },
): Promise<void> {
  const storedKey = extractStoredPdfKey(fileUrl);
  if (!storedKey) {
    return;
  }

  await deleteStoredMaterialPdfKey(storedKey, options);
}
