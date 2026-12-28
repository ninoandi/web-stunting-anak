import { lecturerStudentScope } from "@/lib/mock-data/screening-access";
import { mockUsersByRole } from "@/lib/mock-data/users";
import { databaseUuid, isDatabaseUuid, type DatabaseUuid } from "@/types/identity";

export type IdentityResolution<T> =
  | {
      status: "mapped";
      legacyValue: T;
      databaseId: DatabaseUuid;
    }
  | {
      status: "unmapped";
      legacyValue: T;
      reason: string;
    };

export type LecturerStudentAssignmentMapping =
  | {
      status: "mapped";
      lecturerReference: string;
      studentReference: string;
      lecturerId: DatabaseUuid;
      studentId: DatabaseUuid;
    }
  | {
      status: "unmapped";
      lecturerReference: string;
      studentReference: string;
      reason: string;
    };

export type UnmappedMockIdentity = {
  entity:
    | "screeningOwner"
    | "lecturerStudentAssignment"
    | "learningMaterialAuthor"
    | "caseStudyAuthor";
  identifier: string;
  reason: string;
};

export type MockIdentityAuditSources = {
  screeningOwnerReferences: readonly string[];
  learningMaterialAuthorNames: readonly string[];
  caseStudyAuthorNames: readonly string[];
};

const childCodeByLegacyId: Record<string, string> = {
  "anak-001": "ANK-26-001",
  "anak-002": "ANK-26-002",
  "anak-003": "ANK-26-003",
  "anak-004": "ANK-26-004",
  "anak-005": "ANK-26-005",
  "anak-006": "ANK-26-006",
  "anak-007": "ANK-26-007",
  "anak-008": "ANK-26-008",
};

const childUuidByCode: Record<string, DatabaseUuid> = {
  "ANK-26-001": databaseUuid("24776956-9dc5-50f6-ba91-a2c0681882c5"),
  "ANK-26-002": databaseUuid("b81a651b-569e-5ba6-9362-d9c89ccd600a"),
  "ANK-26-003": databaseUuid("910f4538-c5cb-5a04-bb56-737c90eb5a65"),
  "ANK-26-004": databaseUuid("91743dc6-732b-5432-9fec-af48dc15a0aa"),
  "ANK-26-005": databaseUuid("5508f70b-98a5-58c4-9539-667e76947b50"),
  "ANK-26-006": databaseUuid("6a2dab1c-00d7-5f56-801d-172a7a696c07"),
  "ANK-26-007": databaseUuid("d152fcb7-ec5d-5c6a-9aab-87702f91509c"),
  "ANK-26-008": databaseUuid("db1ebb94-ada8-5ae0-94d8-8f6675b9f5d1"),
};

const screeningUuidByLegacyId: Record<string, DatabaseUuid> = {
  "skrining-2026-001": databaseUuid("aae199ab-7f8c-5788-a1ca-c411c5d17811"),
  "skrining-2026-002": databaseUuid("f0b2c06b-af52-5a99-b3ad-0531886b08c9"),
  "skrining-2026-003": databaseUuid("0cd81adb-e457-5eda-b50c-f7af98cdce65"),
  "skrining-2026-004": databaseUuid("e8d5b03f-c832-52ff-b44f-dbf320691a93"),
  "skrining-2026-005": databaseUuid("64721de8-c570-50a4-8c45-639447d5569e"),
  "skrining-2026-006": databaseUuid("65a44d1e-6e8e-5297-a16f-e10e1abdf7b5"),
  "skrining-2026-007": databaseUuid("a7515ed5-15fd-5141-8834-30ca3bc8439b"),
  "skrining-2026-008": databaseUuid("800c62a3-b261-5a31-adce-598a11ff2ef3"),
  "skrining-2026-009": databaseUuid("2702d3bf-a98c-5ea4-bef9-e77cf02a60fb"),
  "skrining-2026-010": databaseUuid("5a86ebaa-546d-5b79-b18d-2b3c30a47ca6"),
  "skrining-2026-011": databaseUuid("fe3e7e8e-ec25-5646-90a8-7d87f521d02e"),
  "skrining-2026-012": databaseUuid("189e2d02-1b20-5de5-9ece-648bcb273730"),
};

const reviewUuidByLegacyId: Record<string, DatabaseUuid> = {
  "review-2026-002": databaseUuid("17aafc6e-ab48-59ff-9947-a6e5e3de86fd"),
  "review-2026-004": databaseUuid("ca6007e7-fc47-5fbe-a772-0bd870d34d5e"),
  "review-2026-005": databaseUuid("497e6b23-d7dc-5a78-9d85-c8830b046c3d"),
  "review-2026-007": databaseUuid("340ef690-17c3-50ad-af34-98356d9c6d22"),
  "review-2026-009": databaseUuid("6ed90528-82a5-5a3e-984f-853cd25c268a"),
  "review-2026-010": databaseUuid("76203d19-45d8-541f-93d7-48424b6a5344"),
  "review-2026-012": databaseUuid("f9edc2e0-613e-583a-a356-d52c74bee8e3"),
};

const materialUuidBySlug: Record<string, DatabaseUuid> = {
  "pengantar-stunting": databaseUuid("f10991f5-fb94-5bcc-bd09-444f854e0883"),
  "faktor-risiko-stunting": databaseUuid("e1f7f842-25b5-5f85-877f-8e9022167c21"),
  "antropometri-anak": databaseUuid("04c09d03-769c-5bce-8349-00d832e77c32"),
  "gizi-seimbang-anak": databaseUuid("67db189a-a0c6-5117-8798-bcfa718e4602"),
  "pencegahan-stunting": databaseUuid("f7beea12-28d2-548d-8655-0049e016e0a1"),
  "pemantauan-pertumbuhan": databaseUuid("86175700-8cec-5ad2-a328-0fef03e60807"),
  "1000-hari-pertama": databaseUuid("5179a40a-f639-5e36-9a03-d4cde4b77ed0"),
  "sanitasi-lingkungan": databaseUuid("cd08f5b2-0ff8-56a4-b340-b47a4cea5a79"),
  "komunikasi-keluarga": databaseUuid("f4108a90-86b9-54af-9a76-0888de471828"),
  "pemberian-makan-responsif": databaseUuid("8baa28af-6458-54f4-8bd7-cc5a472d2b06"),
  "kolaborasi-layanan": databaseUuid("9c4c4eb1-d8fa-59cb-802d-de578a2bacac"),
  "edukasi-komunitas": databaseUuid("690d5ee2-2404-5ab4-9d8d-7228241d67a3"),
};

const caseStudyUuidBySlug: Record<string, DatabaseUuid> = {
  "analisis-pertumbuhan-anak-dua-tahun": databaseUuid("bf46f3bb-fd70-560a-b7d2-494e07251f54"),
  "faktor-risiko-gizi-keluarga": databaseUuid("6a8fddd1-f46d-5487-8505-38174fbc684a"),
  "sanitasi-pertumbuhan-anak": databaseUuid("f025f9bd-4291-58f4-a261-4edca6e5f1b3"),
  "pola-asuh-pemenuhan-nutrisi": databaseUuid("cc0a8d6a-5091-5d45-ae5d-a754bcf8ea47"),
  "pemantauan-pertumbuhan-anak": databaseUuid("7facf918-efe1-5d86-9183-828efba1e5c6"),
  "edukasi-kesehatan-keluarga": databaseUuid("03e375a7-6405-59da-a24b-dc4f8e87c3ef"),
  "lingkungan-risiko-stunting": databaseUuid("75301acc-ae3b-53a8-9a1c-4d89001fd762"),
  "analisis-pola-konsumsi-anak": databaseUuid("5fa0d7e2-cfb8-579e-a664-abee1178a090"),
  "pentingnya-pemeriksaan-antropometri": databaseUuid("097d77e8-5dcc-5263-afd8-521d9d73f1d7"),
  "strategi-pencegahan-masyarakat": databaseUuid("6b797354-b24d-514e-befc-b10c39186917"),
};

function mapped<T>(
  legacyValue: T,
  databaseId: DatabaseUuid,
): IdentityResolution<T> {
  return { status: "mapped", legacyValue, databaseId };
}

function unmapped<T>(legacyValue: T, reason: string): IdentityResolution<T> {
  return { status: "unmapped", legacyValue, reason };
}

export function resolveUserByEmail(email: string): IdentityResolution<string> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = Object.values(mockUsersByRole).find(
    (candidate) => candidate.email === normalizedEmail,
  );

  return user
    ? mapped(email, user.id)
    : unmapped(email, "Email ini tidak memiliki akun demo yang terdaftar.");
}

export function resolveUserByLegacyId(
  legacyId: string,
): IdentityResolution<string> {
  const user = Object.values(mockUsersByRole).find(
    (candidate) => candidate.legacyId === legacyId,
  );

  return user
    ? mapped(legacyId, user.id)
    : unmapped(legacyId, "Legacy user ID ini tidak memiliki akun pasangan.");
}

export function resolveUserReference(
  reference: string,
): IdentityResolution<string> {
  const emailResolution = resolveUserByEmail(reference);
  return emailResolution.status === "mapped"
    ? emailResolution
    : resolveUserByLegacyId(reference);
}

export function resolveChildCode(code: string): IdentityResolution<string> {
  const databaseId = childUuidByCode[code];

  return databaseId
    ? mapped(code, databaseId)
    : unmapped(code, "Child code ini tidak memiliki mapping fixture.");
}

export function resolveLegacyChildId(
  legacyId: string,
): IdentityResolution<string> {
  const childCode = childCodeByLegacyId[legacyId];
  return childCode
    ? resolveChildCode(childCode)
    : unmapped(legacyId, "Legacy child ID ini tidak memiliki mapping.");
}

export function resolveLegacyScreeningId(
  legacyId: string,
): IdentityResolution<string> {
  const databaseId = screeningUuidByLegacyId[legacyId];

  return databaseId
    ? mapped(legacyId, databaseId)
    : unmapped(legacyId, "Legacy screening ID ini tidak memiliki mapping.");
}

export function resolveLegacyReviewId(
  legacyId: string,
): IdentityResolution<string> {
  const databaseId = reviewUuidByLegacyId[legacyId];

  return databaseId
    ? mapped(legacyId, databaseId)
    : unmapped(legacyId, "Legacy review ID ini tidak memiliki mapping.");
}

export function resolveMaterialSlug(
  slug: string,
): IdentityResolution<string> {
  const databaseId = materialUuidBySlug[slug];

  return databaseId
    ? mapped(slug, databaseId)
    : unmapped(slug, "Slug materi ini tidak memiliki mapping fixture.");
}

export function resolveCaseStudySlug(
  slug: string,
): IdentityResolution<string> {
  const databaseId = caseStudyUuidBySlug[slug];

  return databaseId
    ? mapped(slug, databaseId)
    : unmapped(slug, "Slug studi kasus ini tidak memiliki mapping fixture.");
}

export function resolveDatabaseUuid(
  value: string,
): IdentityResolution<string> {
  return isDatabaseUuid(value)
    ? mapped(value, value)
    : unmapped(value, "Nilai bukan UUID database murni.");
}

export function resolveConversationId(
  legacyId: string,
): IdentityResolution<string> {
  return resolveDatabaseUuid(legacyId);
}

export function resolveMessageId(
  legacyId: string,
): IdentityResolution<string> {
  return resolveDatabaseUuid(legacyId);
}

export function resolveAuthorName(
  authorName: string,
): IdentityResolution<string> {
  return unmapped(
    authorName,
    "Nama author tidak dipakai untuk menebak user ID; authorId belum tersedia.",
  );
}

export function getLecturerStudentAssignmentMappings(
  scope: Readonly<Record<string, readonly string[]>> = lecturerStudentScope,
): LecturerStudentAssignmentMapping[] {
  return Object.entries(scope).flatMap(
    ([lecturerReference, studentReferences]) =>
      studentReferences.map((studentReference) => {
        const lecturerResolution = resolveUserReference(lecturerReference);
        const studentResolution = resolveUserReference(studentReference);

        if (
          lecturerResolution.status !== "mapped" ||
          studentResolution.status !== "mapped"
        ) {
          return {
            status: "unmapped" as const,
            lecturerReference,
            studentReference,
            reason: [
              lecturerResolution.status === "unmapped"
                ? lecturerResolution.reason
                : null,
              studentResolution.status === "unmapped"
                ? studentResolution.reason
                : null,
            ]
              .filter(Boolean)
              .join(" "),
          };
        }

        const lecturer = Object.values(mockUsersByRole).find(
          (user) => user.id === lecturerResolution.databaseId,
        );
        const student = Object.values(mockUsersByRole).find(
          (user) => user.id === studentResolution.databaseId,
        );

        if (lecturer?.role !== "dosen" || student?.role !== "mahasiswa") {
          return {
            status: "unmapped" as const,
            lecturerReference,
            studentReference,
            reason: "Pasangan mock tidak sesuai role dosen–mahasiswa.",
          };
        }

        return {
          status: "mapped" as const,
          lecturerReference,
          studentReference,
          lecturerId: lecturer.id,
          studentId: student.id,
        };
      }),
  );
}

export function listUnmappedMockIdentities(
  sources: MockIdentityAuditSources,
): UnmappedMockIdentity[] {
  const identities: UnmappedMockIdentity[] = [];

  for (const identifier of new Set(sources.screeningOwnerReferences)) {
    const resolution = resolveUserReference(identifier);
    if (resolution.status === "unmapped") {
      identities.push({
        entity: "screeningOwner",
        identifier,
        reason: resolution.reason,
      });
    }
  }

  for (const assignment of getLecturerStudentAssignmentMappings()) {
    if (assignment.status === "unmapped") {
      identities.push({
        entity: "lecturerStudentAssignment",
        identifier: `${assignment.lecturerReference} -> ${assignment.studentReference}`,
        reason: assignment.reason,
      });
    }
  }

  for (const authorName of new Set(sources.learningMaterialAuthorNames)) {
    const resolution = resolveAuthorName(authorName);
    if (resolution.status === "unmapped") {
      identities.push({
        entity: "learningMaterialAuthor",
        identifier: authorName,
        reason: resolution.reason,
      });
    }
  }

  for (const authorName of new Set(sources.caseStudyAuthorNames)) {
    const resolution = resolveAuthorName(authorName);
    if (resolution.status === "unmapped") {
      identities.push({
        entity: "caseStudyAuthor",
        identifier: authorName,
        reason: resolution.reason,
      });
    }
  }

  return identities;
}

const allKnownDatabaseIds = [
  ...Object.values(mockUsersByRole).map(({ id }) => id),
  ...Object.values(childUuidByCode),
  ...Object.values(screeningUuidByLegacyId),
  ...Object.values(reviewUuidByLegacyId),
  ...Object.values(materialUuidBySlug),
  ...Object.values(caseStudyUuidBySlug),
];

if (new Set(allKnownDatabaseIds).size !== allKnownDatabaseIds.length) {
  throw new Error("UUID pada identity mapping harus unik.");
}

