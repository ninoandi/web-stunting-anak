import assert from "node:assert/strict";
import { access, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../../lib/db/schema";
import { learningMaterials } from "../../lib/db/schema";
import { mockUsersByRole } from "../../lib/mock-data/users";
import {
  extractStoredPdfKey,
  resolveStoredMaterialPdfPath,
} from "../../lib/storage/learning-material-files";

dotenv.config({ path: [".env.development.local", ".env"] });

test("MySQL LearningMaterialsService integration: seeded catalog + create/update/delete with PDF cleanup", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl, "DATABASE_URL wajib diatur untuk uji integrasi MySQL");

  const { createServices } = await import(
    "../../lib/services/create-services"
  );
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "stuntedu-mysql-pdf-"));
  const pool = mysql.createPool(databaseUrl);
  const database = drizzle({ client: pool, mode: "default", schema });
  const services = createServices(database);
  const dosenId = mockUsersByRole.dosen.id;

  let createdMaterialId: typeof dosenId | null = null;

  try {
    // 1. Seeded catalog should have at least 12 materials
    const summary = await services.learningMaterials.getCatalogSummary();
    assert.ok(summary.totalMaterials >= 12);
    assert.ok(summary.documents >= 1);

    // 2. Create material with PDF
    const pdfV1 = new File(
      [Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n", "ascii")],
      "modul-uji-v1.pdf",
      { type: "application/pdf" },
    );

    const uniqueTitle = `Modul Uji Integrasi ${Date.now()}`;
    const created =
      await services.learningMaterials.createMaterialWithPdf(
        dosenId,
        {
          title: uniqueTitle,
          description: "Deskripsi singkat uji integrasi MySQL.",
          fullDescription: "Deskripsi lengkap uji integrasi penyimpanan MySQL.",
          category: "Dasar Stunting",
          publishedAt: "2026-12-25",
          readingDuration: 11,
          summary: ["Poin ringkasan A", "Poin ringkasan B"],
          file: pdfV1,
        },
        { storageBaseDir: tempDir },
      );
    createdMaterialId = created.id;
    assert.equal(created.authorId, dosenId);
    assert.equal(created.documentType, "PDF");
    const keyV1 = extractStoredPdfKey(created.fileUrl);
    assert.ok(keyV1);
    const pathV1 = resolveStoredMaterialPdfPath(keyV1, tempDir)!;
    await access(pathV1);

    // 3. Replace PDF -> old file deleted, new file saved
    const pdfV2 = new File(
      [Buffer.from("%PDF-1.7\n2 0 obj\n<<>>\nendobj\n%%EOF\n", "ascii")],
      "modul-uji-v2.pdf",
      { type: "application/pdf" },
    );
    const updated =
      await services.learningMaterials.updateMaterialWithPdf(
        dosenId,
        created.id,
        {
          title: `${uniqueTitle} Revisi`,
          file: pdfV2,
        },
        { storageBaseDir: tempDir },
      );
    const keyV2 = extractStoredPdfKey(updated.fileUrl);
    assert.ok(keyV2);
    assert.notEqual(keyV2, keyV1);
    const pathV2 = resolveStoredMaterialPdfPath(keyV2, tempDir)!;
    await access(pathV2);
    await assert.rejects(() => access(pathV1));

    // 4. Delete material -> DB row deleted and v2 PDF deleted
    await services.learningMaterials.deleteMaterialWithPdf(
      dosenId,
      created.id,
      { storageBaseDir: tempDir },
    );
    createdMaterialId = null;
    await assert.rejects(() => access(pathV2));
  } finally {
    if (createdMaterialId) {
      await database
        .delete(learningMaterials)
        .where(eq(learningMaterials.id, createdMaterialId));
    }
    await pool.end();
    await rm(tempDir, { recursive: true, force: true });
  }
});
