"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { ServiceError } from "@/lib/services/errors";

export type ProfileUpdateActionResult =
  | {
      ok: true;
      message: string;
      user: { name: string; email: string };
    }
  | {
      ok: false;
      message: string;
    };

export type PasswordUpdateActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export async function updateProfileAction(input: {
  name: string;
  email: string;
}): Promise<ProfileUpdateActionResult> {
  const actor = await requireCurrentUser();

  try {
    const updated = await createServices().users.updateOwnProfile(
      actor.id,
      input,
    );
    revalidatePath("/pengaturan");

    return {
      ok: true,
      message: "Profil berhasil diperbarui.",
      user: { name: updated.name, email: updated.email },
    };
  } catch (error) {
    if (error instanceof ServiceError) {
      return { ok: false, message: error.message };
    }

    console.error("Gagal memperbarui profil pengguna:", error);
    return {
      ok: false,
      message: "Terjadi kendala saat memperbarui profil. Silakan coba kembali.",
    };
  }
}

export async function updatePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<PasswordUpdateActionResult> {
  const actor = await requireCurrentUser();

  if (input.newPassword !== input.confirmPassword) {
    return {
      ok: false,
      message: "Konfirmasi password baru tidak sesuai.",
    };
  }

  try {
    await createServices().users.updateOwnPassword(actor.id, input);

    return {
      ok: true,
      message: "Password berhasil diperbarui.",
    };
  } catch (error) {
    if (error instanceof ServiceError) {
      return { ok: false, message: error.message };
    }

    console.error("Gagal memperbarui password pengguna:", error);
    return {
      ok: false,
      message: "Terjadi kendala saat memperbarui password. Silakan coba kembali.",
    };
  }
}
