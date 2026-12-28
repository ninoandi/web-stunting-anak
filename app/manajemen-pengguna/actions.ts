"use server";

import { revalidatePath } from "next/cache";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { ServiceError } from "@/lib/services/errors";
import type { UserRole } from "@/types/user";
import type { UserManagementActionResult } from "@/types/user-management";

function handleActionError(
  error: unknown,
  fallbackMessage: string,
): UserManagementActionResult {
  if (error instanceof ServiceError) {
    return {
      ok: false,
      message: error.message,
    };
  }

  console.error(fallbackMessage, error);
  return {
    ok: false,
    message: fallbackMessage,
  };
}

export async function createUserAction(input: {
  name: string;
  email: string;
  role: UserRole;
  password: string;
}): Promise<UserManagementActionResult> {
  const actor = await requireUserRole(["admin"]);

  try {
    const created = await createServices().users.createUser(actor.id, input);
    revalidatePath("/manajemen-pengguna");
    return {
      ok: true,
      message: `Akun ${created.name} (${created.email}) berhasil ditambahkan.`,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Terjadi kendala saat menambahkan pengguna baru.",
    );
  }
}

export async function updateUserAction(input: {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  newPassword?: string;
}): Promise<UserManagementActionResult> {
  const actor = await requireUserRole(["admin"]);

  try {
    const updated = await createServices().users.updateUser(
      actor.id,
      input.userId,
      {
        name: input.name,
        email: input.email,
        role: input.role,
        ...(input.newPassword ? { newPassword: input.newPassword } : {}),
      },
    );
    revalidatePath("/manajemen-pengguna");
    const passwordNote = input.newPassword
      ? " beserta pembaruan password"
      : "";
    return {
      ok: true,
      message: `Profil ${updated.name}${passwordNote} berhasil diperbarui.`,
    };
  } catch (error) {
    return handleActionError(
      error,
      "Terjadi kendala saat memperbarui data pengguna.",
    );
  }
}

export async function deleteUserAction(input: {
  userId: string;
}): Promise<UserManagementActionResult> {
  const actor = await requireUserRole(["admin"]);

  try {
    await createServices().users.deleteUser(actor.id, input.userId);
    revalidatePath("/manajemen-pengguna");
    return {
      ok: true,
      message: "Akun pengguna berhasil dihapus dari sistem.",
    };
  } catch (error) {
    return handleActionError(
      error,
      "Terjadi kendala saat menghapus akun pengguna.",
    );
  }
}

export async function updateStudentLecturersAction(input: {
  studentId: string;
  lecturerIds: string[];
}): Promise<UserManagementActionResult> {
  const actor = await requireUserRole(["admin"]);

  try {
    const assigned = await createServices().users.setLecturersForStudent(
      actor.id,
      input.studentId,
      input.lecturerIds,
    );
    revalidatePath("/manajemen-pengguna");
    return {
      ok: true,
      message:
        assigned.length > 0
          ? `Dosen pembimbing berhasil diperbarui (${assigned.length} dosen ditetapkan).`
          : "Penugasan dosen pembimbing mahasiswa telah dikosongkan.",
    };
  } catch (error) {
    return handleActionError(
      error,
      "Terjadi kendala saat menyimpan penugasan dosen pembimbing.",
    );
  }
}
