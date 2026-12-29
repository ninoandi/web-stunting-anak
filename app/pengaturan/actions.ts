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
