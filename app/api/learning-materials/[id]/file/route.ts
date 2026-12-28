import { readFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { NotFoundError, ValidationError } from "@/lib/services/errors";
import {
  extractStoredPdfKey,
  resolveStoredMaterialPdfPath,
  sanitizeOriginalPdfName,
} from "@/lib/storage/learning-material-files";

function buildContentDisposition(
  fileName: string,
  mode: "inline" | "attachment",
): string {
  const safeName = sanitizeOriginalPdfName(fileName);
  const asciiFallback = safeName.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  return `${mode}; filename="${asciiFallback || "dokumen-materi.pdf"}"; filename*=UTF-8''${encodeURIComponent(safeName)}`;
}

function resolveBundledPublicPdfPath(fileUrl: string): string | null {
  if (!fileUrl.startsWith("/documents/") || !fileUrl.toLowerCase().endsWith(".pdf")) {
    return null;
  }

  const baseName = path.posix.basename(fileUrl);
  if (!baseName || baseName.includes("..")) {
    return null;
  }

  const publicDocsDir = path.resolve(process.cwd(), "public", "documents");
  const candidate = path.resolve(publicDocsDir, baseName);
  if (!candidate.startsWith(`${publicDocsDir}${path.sep}`)) {
    return null;
  }

  return candidate;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json(
      { message: "Autentikasi diperlukan untuk mengakses dokumen materi." },
      { status: 401 },
    );
  }

  const { id } = await context.params;

  let material;
  try {
    material = await createServices().learningMaterials.getById(user.id, id);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Response.json(
        { message: "Dokumen materi tidak ditemukan." },
        { status: 404 },
      );
    }

    throw error;
  }

  if (!material.fileUrl || material.documentType !== "PDF") {
    return Response.json(
      { message: "Materi ini tidak memiliki lampiran dokumen PDF." },
      { status: 404 },
    );
  }

  const storedKey = extractStoredPdfKey(material.fileUrl);
  const targetFilePath = storedKey
    ? resolveStoredMaterialPdfPath(storedKey)
    : resolveBundledPublicPdfPath(material.fileUrl);

  if (!targetFilePath) {
    return Response.json(
      { message: "Lokasi dokumen PDF tidak valid." },
      { status: 404 },
    );
  }

  let fileBuffer: Buffer;
  try {
    fileBuffer = await readFile(targetFilePath);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return Response.json(
        { message: "Berkas PDF tidak ditemukan pada penyimpanan server." },
        { status: 404 },
      );
    }

    throw error;
  }

  const isDownload = request.nextUrl.searchParams.get("download") === "1";
  const displayName = material.fileName ?? `${material.slug}.pdf`;

  return new Response(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(fileBuffer.byteLength),
      "Content-Disposition": buildContentDisposition(
        displayName,
        isDownload ? "attachment" : "inline",
      ),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
