import assert from "node:assert/strict";
import test from "node:test";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../../lib/db/schema";
import {
  aiConversations,
  children,
  screeningRecords,
  screeningReviews,
  users,
} from "../../lib/db/schema";
import { buildInitialSeedData } from "../../lib/db/seed-data";
import {
  resolveChildCode,
  resolveLegacyReviewId,
  resolveLegacyScreeningId,
} from "../../lib/migrations/identity-mapping";
import { mockUsersByRole } from "../../lib/mock-data/users";
import { ForbiddenError } from "../../lib/services/errors";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";

dotenv.config({ path: [".env.development.local", ".env"] });

test("buildInitialSeedData includes mapped children, screening records, and screening reviews with identity-mapping UUIDs", async () => {
  const seed = await buildInitialSeedData();

  assert.equal(seed.children.length, 8);
  const child1 = resolveChildCode("ANK-26-001");
  const child5 = resolveChildCode("ANK-26-005");
  assert.equal(child1.status, "mapped");
  assert.equal(child5.status, "mapped");

  if (child1.status === "mapped" && child5.status === "mapped") {
    const seededChild1 = seed.children.find((c) => c.id === child1.databaseId);
    const seededChild5 = seed.children.find((c) => c.id === child5.databaseId);
    assert.equal(seededChild1?.ownerStudentId, mockUsersByRole.mahasiswa.id);
    assert.equal(seededChild5?.ownerStudentId, mockUsersByRole.mahasiswa.id);
  }

  assert.equal(seed.screeningRecords.length, 4);
  for (const legacyId of [
    "skrining-2026-001",
    "skrining-2026-005",
    "skrining-2026-009",
    "skrining-2026-011",
  ]) {
    const res = resolveLegacyScreeningId(legacyId);
    assert.equal(res.status, "mapped");
    if (res.status === "mapped") {
      assert.ok(
        seed.screeningRecords.some((row) => row.id === res.databaseId),
        `Expected seeded screening for ${legacyId}`,
      );
    }
  }

  assert.equal(seed.screeningReviews.length, 2);
  for (const legacyReviewId of ["review-2026-005", "review-2026-009"]) {
    const res = resolveLegacyReviewId(legacyReviewId);
    assert.equal(res.status, "mapped");
    if (res.status === "mapped") {
      assert.ok(
        seed.screeningReviews.some((row) => row.id === res.databaseId),
        `Expected seeded review for ${legacyReviewId}`,
      );
    }
  }
});

test("MySQL Screening integration: seeded records, 3-role child & screening CRUD, review status sync, and AI chat persistence", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl, "DATABASE_URL wajib diatur untuk uji integrasi MySQL");

  const { createServices } = await import(
    "../../lib/services/create-services"
  );
  const {
    loadScreeningOverviewWorkspace,
    loadScreeningDetailWorkspace,
  } = await import("../../lib/services/screening-workspace");

  const pool = mysql.createPool(databaseUrl);
  const database = drizzle({ client: pool, mode: "default", schema });
  const services = createServices(database);

  const adminId = mockUsersByRole.admin.id;
  const dosenId = mockUsersByRole.dosen.id;
  const mhsId = mockUsersByRole.mahasiswa.id;

  const tempOtherMhsId = databaseUuid("99999999-8888-4777-8666-555555555555");
  let createdChildId: DatabaseUuid | null = null;
  let createdScreeningId: DatabaseUuid | null = null;

  try {
    // Create an unassigned student in MySQL to test cross-student & dosen isolation
    await database
      .insert(users)
      .values({
        id: tempOtherMhsId,
        name: "Mahasiswa Uji Isolasi",
        email: `isolasi-${Date.now()}@example.com`,
        passwordHash: "unused-hash-in-service-test",
        role: "mahasiswa",
      });

    // 1. Seeded workspace for mahasiswa has at least 4 screenings across 2 owned children
    const initialOverview = await loadScreeningOverviewWorkspace(
      {
        id: mhsId,
        email: mockUsersByRole.mahasiswa.email,
        name: mockUsersByRole.mahasiswa.name,
        role: "mahasiswa",
        initials: mockUsersByRole.mahasiswa.initials,
        roleLabel: mockUsersByRole.mahasiswa.roleLabel,
      },
      database,
    );
    assert.ok(initialOverview.screenings.length >= 4);
    assert.ok(initialOverview.children.length >= 2);

    // 2. Mahasiswa creates a new child profile (auto-generated code) and screening in MySQL
    const createdChild = await services.children.create(mhsId, {
      name: "Anak Uji Lapangan",
      birthDate: "2024-07-10",
      gender: "male",
      referenceYearDate: "2026-11-20",
    });
    createdChildId = createdChild.id;
    assert.equal(createdChild.ownerStudentId, mhsId);
    assert.match(createdChild.childCode, /^ANK-26-\d{3}$/);

    const createdScreening = await services.screenings.create(mhsId, {
      childId: createdChild.id,
      examinationDate: "2026-11-20",
      weight: 11.3,
      height: 83.5,
      measurementMethod: "standing",
      breastfeedingHistory: "ASI eksklusif 6 bulan, lanjut MPASI.",
      dietaryPattern: "Makan 3 kali sehari dengan lauk protein hewani.",
      diseaseHistory: "Tidak ada keluhan.",
      sanitationCondition: "Air sumur tertutup dan jamban sehat.",
      socioeconomicCondition: "Usaha mikro keluarga.",
      observationNotes: "Anak aktif saat pengukuran.",
    });
    createdScreeningId = createdScreening.id;
    assert.equal(createdScreening.reviewStatus, "pending");

    // 3. Unassigned student cannot view or edit this child or screening
    await assert.rejects(
      () => services.children.getById(tempOtherMhsId, createdChild.id),
      ForbiddenError,
    );
    await assert.rejects(
      () => services.screenings.getById(tempOtherMhsId, createdScreening.id),
      ForbiddenError,
    );

    // 4. Mahasiswa starts an AI conversation and sends a message -> persisted in MySQL
    const conv = await services.ai.startConversation(
      mhsId,
      createdScreening.id,
      { title: "Percakapan baru" },
    );
    const exchange = await services.ai.sendSimulatedMessage(
      mhsId,
      conv.id,
      "Apa faktor yang dapat dikaji dari pemeriksaan ini?",
    );
    assert.equal(exchange.assistantMessage.role, "assistant");

    // 5. Assigned Dosen can view detail workspace (including review & AI conversation) and submit review
    const dosenDetailBefore = await loadScreeningDetailWorkspace(
      {
        id: dosenId,
        email: mockUsersByRole.dosen.email,
        name: mockUsersByRole.dosen.name,
        role: "dosen",
        initials: mockUsersByRole.dosen.initials,
        roleLabel: mockUsersByRole.dosen.roleLabel,
      },
      createdScreening.id,
      database,
    );
    assert.ok(dosenDetailBefore);
    assert.equal(dosenDetailBefore.aiSessions.length, 1);
    assert.equal(dosenDetailBefore.aiSessions[0]?.messages.length, 2);

    // Dosen saves revision_requested -> screening_records.review_status updates to revision_requested
    await services.reviews.createOrUpdate(dosenId, createdScreening.id, {
      feedback: "Mohon tambahkan keterangan porsi makan.",
      riskFactorFeedback: "Catat secara netral.",
      recommendation: "Konfirmasi pada kunjungan berikutnya.",
      followUpQuestions: "Berapa porsi protein harian?",
      status: "revision_requested",
    });
    const afterRevision = await services.screenings.getById(
      dosenId,
      createdScreening.id,
    );
    assert.equal(afterRevision.reviewStatus, "revision_requested");

    // Dosen updates review to reviewed -> screening_records.review_status updates to reviewed
    await services.reviews.createOrUpdate(dosenId, createdScreening.id, {
      feedback: "Data porsi makan sudah diperjelas dengan baik.",
      riskFactorFeedback: "Bahasa deskriptif sudah tepat.",
      recommendation: "Lanjutkan pemantauan berkala.",
      followUpQuestions: "",
      status: "reviewed",
    });
    const afterReviewed = await services.screenings.getById(
      adminId,
      createdScreening.id,
    );
    assert.equal(afterReviewed.reviewStatus, "reviewed");

    // 6. Mahasiswa deletes own screening -> cascades review & AI conversation in MySQL
    await services.screenings.delete(mhsId, createdScreening.id, {
      confirmRelatedDataDeletion: true,
    });
    createdScreeningId = null;

    // 7. Admin deletes temporary child profile (now that it has no screenings)
    await services.children.delete(adminId, createdChild.id);
    createdChildId = null;
  } finally {
    if (createdScreeningId) {
      await database
        .delete(aiConversations)
        .where(eq(aiConversations.screeningId, createdScreeningId));
      await database
        .delete(screeningReviews)
        .where(eq(screeningReviews.screeningId, createdScreeningId));
      await database
        .delete(screeningRecords)
        .where(eq(screeningRecords.id, createdScreeningId));
    }
    if (createdChildId) {
      await database.delete(children).where(eq(children.id, createdChildId));
    }
    await database.delete(users).where(eq(users.id, tempOtherMhsId));
    await pool.end();
  }
});
