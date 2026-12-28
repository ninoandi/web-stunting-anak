import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import {
  getRoleDashboardPath,
  resolveRouteAccess,
} from "@/lib/auth/route-access";
import { readVerifiedSessionFromCookies } from "@/lib/auth/session";
import { createServices } from "@/lib/services/create-services";
import {
  toSessionUser,
  type SessionUser,
  type UserRole,
} from "@/types/user";

const loadCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await readVerifiedSessionFromCookies();
  if (!session) {
    return null;
  }

  const services = createServices();
  try {
    const dbUser = await services.users.getById(session.userId, session.userId);
    return toSessionUser(dbUser);
  } catch {
    return null;
  }
});

export async function getCurrentUser(): Promise<SessionUser | null> {
  return loadCurrentUser();
}

export async function requireCurrentUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireUserRole(
  allowedRoles: readonly UserRole[],
): Promise<SessionUser>;
export async function requireUserRole(
  ...allowedRoles: readonly UserRole[]
): Promise<SessionUser>;
export async function requireUserRole(
  first?: UserRole | readonly UserRole[],
  ...rest: readonly UserRole[]
): Promise<SessionUser> {
  const allowedRoles: readonly UserRole[] =
    first === undefined
      ? []
      : Array.isArray(first)
        ? first
        : [first as UserRole, ...rest];
  const user = await requireCurrentUser();
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    redirect(getRoleDashboardPath(user.role));
  }

  return user;
}

export async function enforceRouteAccess(
  pathname: string,
): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  const decision = resolveRouteAccess(pathname, user?.role ?? null);
  if (decision.action === "redirect") {
    redirect(decision.destination);
  }

  return user;
}
