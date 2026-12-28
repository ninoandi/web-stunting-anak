import assert from "node:assert/strict";
import { access, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { ValidationError } from "../../lib/services/errors";
import {
  buildMaterialFileUrl,
  deleteStoredMaterialPdfByUrl,
  extractStoredPdfKey,
  MAX_LEARNING_MATERIAL_PDF_BYTES,
  resolveStoredMaterialPdfPath,
  saveValidatedMaterialPdf,
} from "../../lib/storage/learning-material-files";
import { databaseUuid } from "../../types/identity";

function makeValidPdfFile(
  name = "modul-stunting.pdf",
  type = "application/pdf",
  extraBytes = 128,
): File {
  const header = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n", "ascii");
  const padding = Buffer.alloc(extraBytes, 0x20);
  const content = Buffer.concat([header, padding]);
  return new File([content], name, { type });
}

test("saveValidatedMaterialPdf validates PDF MIME, %PDF- magic bytes, and 10 MB limit", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "stuntedu-pdf-test-"));

  try {
    const validFile = makeValidPdfFile("../../Panduan Gizi Balita.pdf");
    const saved = await saveValidatedMaterialPdf(validFile, { baseDir: tempDir });

    assert.equal(saved.fileName, "Panduan Gizi Balita.pdf");
    assert.match(
      saved.storedKey,
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    assert.ok(saved.fileSize.endsWith("KB") || saved.fileSize.endsWith("MB"));

    const diskPath = resolveStoredMaterialPdfPath(saved.storedKey, tempDir);
    assert.ok(diskPath);
    await access(diskPath);

    // Reject wrong MIME type
    const wrongMime = makeValidPdfFile("catatan.txt", "text/plain");
    await assert.rejects(
      () => saveValidatedMaterialPdf(wrongMime, { baseDir: tempDir }),
      ValidationError,
    );

    // Reject spoofed magic bytes despite application/pdf MIME and .pdf extension
    const spoofed = new File(
      [Buffer.from("<html><body>Bukan PDF</body></html>", "utf8")],
      "palsu.pdf",
      { type: "application/pdf" },
    );
    await assert.rejects(
      () => saveValidatedMaterialPdf(spoofed, { baseDir: tempDir }),
      ValidationError,
    );

    // Reject empty file
    const empty = new File([Buffer.alloc(0)], "kosong.pdf", {
      type: "application/pdf",
    });
    await assert.rejects(
      () => saveValidatedMaterialPdf(empty, { baseDir: tempDir }),
      ValidationError,
    );

    // Reject file exceeding 10 MB
    const header = Buffer.from("%PDF-1.4\n", "ascii");
    const tooLarge = new File(
      [
        Buffer.concat([
          header,
          Buffer.alloc(MAX_LEARNING_MATERIAL_PDF_BYTES - header.length + 1, 0x41),
        ]),
      ],
      "terlalu-besar.pdf",
      { type: "application/pdf" },
    );
    await assert.rejects(
      () => saveValidatedMaterialPdf(tooLarge, { baseDir: tempDir }),
      ValidationError,
    );
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});

test("buildMaterialFileUrl, extractStoredPdfKey, and deleteStoredMaterialPdfByUrl manage disk cleanup safely", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "stuntedu-pdf-clean-"));
  const materialId = databaseUuid("f10991f5-fb94-5bcc-bd09-444f854e0883");

  try {
    const saved = await saveValidatedMaterialPdf(makeValidPdfFile(), {
      baseDir: tempDir,
    });
    const fileUrl = buildMaterialFileUrl(materialId, saved.storedKey);
    assert.equal(
      fileUrl,
      `/api/learning-materials/${materialId}/file?key=${saved.storedKey}`,
    );
    assert.equal(extractStoredPdfKey(fileUrl), saved.storedKey);
    assert.equal(extractStoredPdfKey("/documents/pengantar-stunting.pdf"), null);
    assert.equal(
      extractStoredPdfKey(
        `/api/learning-materials/${materialId}/file?key=../../etc/passwd`,
      ),
      null,
    );

    const diskPath = resolveStoredMaterialPdfPath(saved.storedKey, tempDir);
    assert.ok(diskPath);
    await access(diskPath);

    await deleteStoredMaterialPdfByUrl(fileUrl, { baseDir: tempDir });
    await assert.rejects(() => access(diskPath));

    // Safe no-op when called a second time or on bundled static document URL
    await deleteStoredMaterialPdfByUrl(fileUrl, { baseDir: tempDir });
    await deleteStoredMaterialPdfByUrl("/documents/pengantar-stunting.pdf", {
      baseDir: tempDir,
    });
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});
