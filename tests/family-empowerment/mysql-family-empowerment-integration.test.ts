import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../../lib/db/schema";
import {
  children,
  familyEmpowermentPlans,
  familyGuides,
  users,
} from "../../lib/db/schema";
import { buildInitialSeedData } from "../../lib/db/seed-data";
import { mockUsersByRole } from "../../lib/mock-data/users";
import { ForbiddenError } from "../../lib/services/errors";
import { familyGuideCategories } from "../../types/family-empowerment";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";

dotenv.config({ path: [".env.development.local", ".env"] });

test("buildInitialSeedData includes 4 family guides across all 4 categories and 2 family empowerment plans linked to mahasiswa children", async () => {
  const seed = await buildInitialSeedData();

  assert.equal(seed.familyGuides.length, 4);
  const seededCategories = new Set(seed.familyGuides.map((g) => g.category));
  for (const category of familyGuideCategories) {
    assert.equal(
      seededCategories.has(category),
      true,
      `Expected seeded guide for category ${category}`,
    );
  }

  assert.equal(seed.familyEmpowermentPlans.length, 2);
  const mahasiswaId = mockUsersByRole.mahasiswa.id;
  const mahasiswaChildIds = new Set(
    seed.children
      .filter((child) => child.ownerStudentId === mahasiswaId)
      .map((child) => child.id),
  );

  for (const plan of seed.familyEmpowermentPlans) {
    assert.equal(plan.studentId, mahasiswaId);
    assert.equal(
      mahasiswaChildIds.has(plan.childId),
      true,
      `Expected plan childId ${plan.childId} to belong to seeded mahasiswa`,
    );
  }
});

test("MySQL FamilyEmpowermentService integration: seeded data, 3-role guide & plan CRUD, childId ownership, and dosen read-only bimbingan scope", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl, "DATABASE_URL wajib diatur untuk uji integrasi MySQL");

  const { createServices } = await import(
    "../../lib/services/create-services"
  );
  const pool = mysql.createPool({
    uri: databaseUrl,
    connectionLimit: 2,
  });
  const database = drizzle({ client: pool, mode: "default", schema });
  const services = createServices(database);

  const adminId = mockUsersByRole.admin.id;
  const dosenId = mockUsersByRole.dosen.id;
  const mhsId = mockUsersByRole.mahasiswa.id;

  const tempOtherMhsId = databaseUuid(randomUUID());
  const tempOtherChildId = databaseUuid(randomUUID());
  let createdGuideId: DatabaseUuid | null = null;
  let createdMhsPlanId: DatabaseUuid | null = null;
  let createdOtherPlanId: DatabaseUuid | null = null;

  try {
    await database.insert(users).values({
      id: tempOtherMhsId,
      name: "Mahasiswa Survei Luar Scope",
      email: `keluarga-luar-${Date.now()}@example.com`,
      passwordHash: "unused-in-service-test",
      role: "mahasiswa",
    });

    await database.insert(children).values({
      id: tempOtherChildId,
      childCode: `ANK-FE-${String(Date.now()).slice(-5)}`,
      name: "Anak Uji Luar",
      birthDate: "2024-04-10",
      gender: "male",
      ownerStudentId: tempOtherMhsId,
    });

    // 1. Seeded guides and plans are readable from MySQL
    const initialGuides = await services.familyEmpowerment.listEnrichedGuides(
      mhsId,
    );
    assert.ok(initialGuides.total >= 4);

    const initialMhsPlans = await services.familyEmpowerment.listEnrichedPlans(
      mhsId,
    );
    assert.ok(initialMhsPlans.total >= 2);

    // 2. Dosen creates guide, updates it, mahasiswa reads it
    const createdGuide = await services.familyEmpowerment.createGuide(dosenId, {
      title: `Panduan Uji MySQL ${Date.now()}`,
      category: "seribu_hpk",
      targetAudience: "Ibu hamil dan ibu menyusui balita",
      summary: "Ringkasan pendampingan nutrisi periode 1000 HPK berbasis keluarga.",
      actionSteps:
        "1. Konsumsi tablet tambah darah rutin.\n2. Berikan ASI eksklusif selama 6 bulan penuh.",
    });
    createdGuideId = createdGuide.id;

    const updatedGuide = await services.familyEmpowerment.updateGuide(
      dosenId,
      createdGuide.id,
      {
        targetAudience: "Ibu hamil, ibu menyusui, dan ayah siaga",
      },
    );
    assert.equal(
      updatedGuide.targetAudience,
      "Ibu hamil, ibu menyusui, dan ayah siaga",
    );

    // 3. Seeded mahasiswa blocked from creating plan for tempOtherChildId
    await assert.rejects(
      () =>
        services.familyEmpowerment.createPlan(mhsId, {
          childId: tempOtherChildId,
          guardianName: "Ibu Wali Luar",
          actionPlan: "Rencana tindak lanjut yang seharusnya ditolak.",
          familyCommitment: "Komitmen keluarga uji.",
        }),
      ForbiddenError,
    );

    // 4. Seeded mahasiswa creates plan for her own child
    const selectableForMhs =
      await services.familyEmpowerment.listSelectableChildren(mhsId);
    assert.ok(selectableForMhs.length >= 2);
    const ownChildId = databaseUuid(selectableForMhs[0]!.id);

    const createdPlan = await services.familyEmpowerment.createPlan(mhsId, {
      childId: ownChildId,
      guardianName: "Ibu Wali Integrasi MySQL",
      checklistAsiMpasi: true,
      checklistImunisasi: true,
      checklistSanitasiAir: true,
      checklistPhbs: false,
      checklistPosyandu: true,
      actionPlan: "Pendampingan kebiasaan cuci tangan pakai sabun sebelum makan.",
      familyCommitment: "Menyediakan sabun dan air mengalir di dekat meja makan.",
      followUpDate: "2026-12-29",
      status: "berjalan",
    });
    createdMhsPlanId = createdPlan.id;

    // Unassigned student creates plan for his own child
    const otherPlan = await services.familyEmpowerment.createPlan(
      tempOtherMhsId,
      {
        childId: tempOtherChildId,
        guardianName: "Bapak Wali Luar Scope",
        checklistAsiMpasi: true,
        checklistImunisasi: false,
        checklistSanitasiAir: false,
        checklistPhbs: false,
        checklistPosyandu: false,
        actionPlan: "Edukasi kelengkapan jadwal Posyandu dan imunisasi dasar.",
        familyCommitment: "Hadir ke Posyandu pekan depan.",
        status: "direncanakan",
      },
    );
    createdOtherPlanId = otherPlan.id;

    // 5. Dosen sees assigned student's new plan (4/5 pilar terpenuhi), does NOT see unassigned student's plan, and is read-only
    const dosenPlans = await services.familyEmpowerment.listEnrichedPlans(
      dosenId,
    );
    const foundInDosen = dosenPlans.items.find((p) => p.id === createdPlan.id);
    assert.ok(foundInDosen);
    assert.equal(foundInDosen.complianceLabel, "4/5 pilar terpenuhi");
    assert.equal(
      dosenPlans.items.some((p) => p.id === otherPlan.id),
      false,
    );

    await assert.rejects(
      () =>
        services.familyEmpowerment.updatePlan(dosenId, createdPlan.id, {
          status: "selesai",
        }),
      ForbiddenError,
    );

    // 6. Admin sees both plans and clean up mutations succeed
    const adminPlans = await services.familyEmpowerment.listEnrichedPlans(
      adminId,
    );
    assert.equal(
      adminPlans.items.some((p) => p.id === createdPlan.id),
      true,
    );
    assert.equal(
      adminPlans.items.some((p) => p.id === otherPlan.id),
      true,
    );

    await services.familyEmpowerment.deletePlan(mhsId, createdPlan.id);
    createdMhsPlanId = null;

    await services.familyEmpowerment.deletePlan(adminId, otherPlan.id);
    createdOtherPlanId = null;

    await services.familyEmpowerment.deleteGuide(dosenId, createdGuide.id);
    createdGuideId = null;
  } finally {
    if (createdMhsPlanId) {
      await database
        .delete(familyEmpowermentPlans)
        .where(eq(familyEmpowermentPlans.id, createdMhsPlanId));
    }
    if (createdOtherPlanId) {
      await database
        .delete(familyEmpowermentPlans)
        .where(eq(familyEmpowermentPlans.id, createdOtherPlanId));
    }
    if (createdGuideId) {
      await database
        .delete(familyGuides)
        .where(eq(familyGuides.id, createdGuideId));
    }
    await database
      .delete(children)
      .where(eq(children.id, tempOtherChildId));
    await database.delete(users).where(eq(users.id, tempOtherMhsId));
    await pool.end();
  }
});
