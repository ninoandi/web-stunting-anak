import assert from "node:assert/strict";
import test from "node:test";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../../lib/db/schema";
import { caseStudies, studentCaseAnalyses } from "../../lib/db/schema";
import { mockUsersByRole } from "../../lib/mock-data/users";
import { ConflictError } from "../../lib/services/errors";

dotenv.config({ path: [".env.development.local", ".env"] });

test("MySQL CaseStudiesService integration: seeded catalog, CRUD, student analysis upsert, and role-scoped visibility", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl, "DATABASE_URL wajib diatur untuk uji integrasi MySQL");

  const { createServices } = await import(
    "../../lib/services/create-services"
  );
  const pool = mysql.createPool(databaseUrl);
  const database = drizzle({ client: pool, mode: "default", schema });
  const services = createServices(database);

  const adminId = mockUsersByRole.admin.id;
  const dosenId = mockUsersByRole.dosen.id;
  const mhsId = mockUsersByRole.mahasiswa.id;

  let createdCaseId: typeof dosenId | null = null;

  try {
    // 1. Seeded catalog should have at least 10 published case studies
    const catalogPage = await services.caseStudies.listPublishedCatalog(
      {},
      { limit: 1, offset: 0 },
    );
    assert.ok(catalogPage.total >= 10);

    // 2. Dosen creates a published case study with auto-slug
    const uniqueTitle = `Studi Kasus Uji Integrasi ${Date.now()}`;
    const q1 = "Informasi apa yang perlu digali terlebih dahulu?";
    const q2 = "Bagaimana langkah komunikasi dengan keluarga?";

    const created = await services.caseStudies.createPublishedCaseStudy(
      dosenId,
      {
        title: uniqueTitle,
        description: "Deskripsi singkat uji integrasi MySQL.",
        category: "Pertumbuhan Anak",
        difficulty: "Menengah",
        publishedAt: "2026-12-25",
        estimatedDuration: 25,
        background: "Latar belakang skenario pembelajaran fiktif.",
        caseDescription: "Kondisi kunjungan posyandu bulanan.",
        supportingData: ["Catatan penimbangan tersedia"],
        riskFactors: ["Jadwal kunjungan sempat terlewat"],
        analysisQuestions: [q1, q2],
        discussion: "Pembahasan kolaboratif bersama keluarga.",
        recommendations: ["Susun jadwal pemantauan rutin"],
        references: ["Buku KIA Kemenkes RI"],
      },
    );
    createdCaseId = created.id;
    assert.equal(created.status, "published");
    assert.equal(created.authorId, dosenId);

    // 3. Assigned Mahasiswa submits analysis, then updates it (1 row upsert)
    const firstSave = await services.caseStudies.submitMyAnalysis(
      mhsId,
      created.id,
      {
        answers: {
          [q1]: "Riwayat pengukuran tiga bulan terakhir.",
          [q2]: "Mendengarkan kendala pengasuh secara empatik.",
        },
        reflection: "Refleksi awal mahasiswa.",
      },
    );

    const secondSave = await services.caseStudies.submitMyAnalysis(
      mhsId,
      created.id,
      {
        answers: {
          [q1]: "Riwayat pengukuran enam bulan terakhir beserta KMS.",
          [q2]: "Dialog dua arah tanpa menghakimi pengasuh.",
        },
        reflection: "Refleksi mahasiswa setelah peninjauan ulang.",
      },
    );
    assert.equal(secondSave.id, firstSave.id);
    assert.equal(
      secondSave.reflection,
      "Refleksi mahasiswa setelah peninjauan ulang.",
    );

    // 4. Assigned Dosen and Admin can read the enriched analysis
    const dosenList = await services.caseStudies.listEnrichedAnalysesByCase(
      dosenId,
      created.id,
    );
    assert.equal(dosenList.total, 1);
    assert.equal(dosenList.items[0]?.studentId, mhsId);
    assert.equal(dosenList.items[0]?.studentName, mockUsersByRole.mahasiswa.name);

    const adminList = await services.caseStudies.listEnrichedAnalysesByCase(
      adminId,
      created.id,
    );
    assert.equal(adminList.total, 1);

    // 5. Deleting a case study with submitted analyses is blocked by ConflictError
    await assert.rejects(
      () => services.caseStudies.delete(dosenId, created.id),
      ConflictError,
    );

    // 6. Clean up analysis row first, then delete the test case study via service
    await database
      .delete(studentCaseAnalyses)
      .where(eq(studentCaseAnalyses.caseStudyId, created.id));
    await services.caseStudies.delete(dosenId, created.id);
    createdCaseId = null;
  } finally {
    if (createdCaseId) {
      await database
        .delete(studentCaseAnalyses)
        .where(eq(studentCaseAnalyses.caseStudyId, createdCaseId));
      await database
        .delete(caseStudies)
        .where(eq(caseStudies.id, createdCaseId));
    }
    await pool.end();
  }
});
