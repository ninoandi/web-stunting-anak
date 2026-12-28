"use server";

import { clearSessionCookie, createSessionCookie } from "@/lib/auth/session";
import { createServices } from "@/lib/services/create-services";
import { DatabaseError } from "@/lib/services/errors";
import { toSessionUser, type SessionUser } from "@/types/user";

export type LoginActionResult =
  | {
      ok: true;
      user: SessionUser;
    }
  | {
      ok: false;
      code: "INVALID_CREDENTIALS" | "VALIDATION_ERROR" | "SERVER_ERROR";
      message: string;
    };

export async function loginAction(input: {
  email: string;
  password: string;
  rememberMe: boolean;
}): Promise<LoginActionResult> {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Masukkan alamat email yang valid.",
    };
  }

  if (!input.password) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Password wajib diisi.",
    };
  }

  try {
    const services = createServices();
    const authenticated = await services.auth.authenticate(
      normalizedEmail,
      input.password,
    );

    if (!authenticated) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "Email atau password tidak sesuai.",
      };
    }

    await createSessionCookie(
      { userId: authenticated.id, role: authenticated.role },
      Boolean(input.rememberMe),
    );

    return {
      ok: true,
      user: toSessionUser(authenticated),
    };
  } catch (error) {
    console.error("Gagal memproses login:", error);
    if (error instanceof DatabaseError && error.databaseKind === "unavailable") {
      return {
        ok: false,
        code: "SERVER_ERROR",
        message:
          "Layanan database sedang tidak tersedia. Pastikan MySQL aktif lalu coba kembali.",
      };
    }

    return {
      ok: false,
      code: "SERVER_ERROR",
      message:
        "Terjadi kendala pada server saat memverifikasi akun. Silakan coba kembali.",
    };
  }
}

export async function logoutAction(): Promise<{ ok: true }> {
  await clearSessionCookie();
  return { ok: true };
}
