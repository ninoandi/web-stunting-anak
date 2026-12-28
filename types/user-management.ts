import type { DatabaseUuid } from "@/types/identity";
import type { UserRole } from "@/types/user";

export const USER_MANAGEMENT_PAGE_SIZE = 10;

export type LecturerOptionView = {
  id: DatabaseUuid;
  name: string;
  email: string;
  initials: string;
};

export type ManagedUserView = {
  id: DatabaseUuid;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  initials: string;
  createdAtIso: string;
  updatedAtIso: string;
  assignedLecturers: LecturerOptionView[];
  assignedStudentCount: number;
};

export type UserRoleSummaryView = {
  total: number;
  admin: number;
  dosen: number;
  mahasiswa: number;
};

export type UserManagementActionResult =
  | {
      ok: true;
      message: string;
    }
  | {
      ok: false;
      message: string;
    };
