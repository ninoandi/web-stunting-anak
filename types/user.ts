import type { DatabaseUuid } from "@/types/identity";

export const userRoles = ["admin", "dosen", "mahasiswa"] as const;

export type UserRole = (typeof userRoles)[number];

export type UserIdentity = {
  id: DatabaseUuid;
  legacyId?: string;
  email: string;
  name: string;
  role: UserRole;
};

export type SessionUser = UserIdentity & {
  initials: string;
  roleLabel: string;
};

export type DemoUser = SessionUser;

const roleLabelsByRole: Record<UserRole, string> = {
  admin: "Admin",
  dosen: "Dosen",
  mahasiswa: "Mahasiswa",
};

export function isUserRole(value: unknown): value is UserRole {
  return userRoles.some((role) => role === value);
}

export function getRoleLabel(role: UserRole): string {
  return roleLabelsByRole[role];
}

export function getUserInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean);

  if (words.length === 0) {
    return "U";
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function toSessionUser(user: UserIdentity): SessionUser {
  return {
    ...user,
    initials: getUserInitials(user.name),
    roleLabel: getRoleLabel(user.role),
  };
}
