import { databaseUuid } from "@/types/identity";
import { isUserRole, type DemoUser, type UserRole } from "@/types/user";

export const mockUsersByRole: Record<UserRole, DemoUser> = {
  admin: {
    id: databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b"),
    email: "admin@example.com",
    initials: "NA",
    name: "Nino Andi",
    role: "admin",
    roleLabel: "Admin",
  },
  dosen: {
    id: databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48"),
    email: "dosen@example.com",
    initials: "SR",
    name: "Siti Rahmawati, M.Kes.",
    role: "dosen",
    roleLabel: "Dosen",
  },
  mahasiswa: {
    id: databaseUuid("f81b1d13-ccbe-5d15-ad5c-9ae3be311ff6"),
    email: "mahasiswa@example.com",
    initials: "NP",
    name: "Serenity",
    role: "mahasiswa",
    roleLabel: "Mahasiswa",
  },
};

export function normalizeDemoUser(value: unknown): DemoUser | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const candidate = value as Record<string, unknown>;
  if (!isUserRole(candidate.role)) {
    return null;
  }

  const expectedUser = mockUsersByRole[candidate.role];
  const matchesDemoIdentity =
    candidate.email === expectedUser.email &&
    candidate.initials === expectedUser.initials &&
    candidate.name === expectedUser.name &&
    candidate.roleLabel === expectedUser.roleLabel &&
    (candidate.id === undefined || candidate.id === expectedUser.id) &&
    (candidate.legacyId === undefined ||
      candidate.legacyId === expectedUser.legacyId);

  return matchesDemoIdentity ? expectedUser : null;
}
