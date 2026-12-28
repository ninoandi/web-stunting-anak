import { mockUsersByRole } from "@/lib/mock-data/users";
import type { DemoUser } from "@/types/user";

export function isDemoLoginEnabled(): boolean {
  return process.env.NODE_ENV === "development";
}

export function authenticateDemoUser(
  email: string,
  password: string,
): DemoUser | null {
  if (!isDemoLoginEnabled()) {
    return null;
  }

  const configuredPassword = process.env.NEXT_PUBLIC_DEMO_LOGIN_PASSWORD;
  if (!configuredPassword || password !== configuredPassword) {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();
  return (
    Object.values(mockUsersByRole).find(
      (candidate) => candidate.email === normalizedEmail,
    ) ?? null
  );
}
