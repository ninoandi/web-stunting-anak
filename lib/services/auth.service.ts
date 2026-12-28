import "server-only";

import { verifyPassword } from "@/lib/auth/password";
import type { UserRecord, UserRepository } from "@/lib/repositories/contracts";

// Precomputed bcrypt hash (cost 10) to keep timing consistent when email is absent.
const TIMING_MITIGATION_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8hN2N6sC9v3pE7rT1kU2lM3nO4pQ5S";

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async authenticate(
    email: string,
    password: string,
  ): Promise<UserRecord | null> {
    const normalizedEmail = email.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !password ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return null;
    }

    const candidate = await this.users.findAuthByEmail(normalizedEmail);
    if (!candidate) {
      await verifyPassword(password, TIMING_MITIGATION_HASH);
      return null;
    }

    const isMatch = await verifyPassword(password, candidate.passwordHash);
    if (!isMatch) {
      return null;
    }

    return {
      id: candidate.id,
      name: candidate.name,
      email: candidate.email,
      role: candidate.role,
    };
  }
}
