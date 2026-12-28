import type { UserRole } from "@/types/user";

export type RouteAccessDecision =
  | { action: "allow" }
  | { action: "redirect"; destination: string };

const allRoles: readonly UserRole[] = ["admin", "dosen", "mahasiswa"];

const exactOrPrefixRoles: ReadonlyArray<{
  prefix: string;
  roles: readonly UserRole[];
}> = [
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/manajemen-pengguna", roles: ["admin"] },
  { prefix: "/pengaturan", roles: ["admin"] },
  { prefix: "/discussion-room", roles: allRoles },
  { prefix: "/discussion", roles: ["admin"] },
  { prefix: "/learning-assessment", roles: ["admin"] },
  { prefix: "/dosen", roles: ["dosen"] },
  { prefix: "/screening-monitoring", roles: ["dosen"] },
  { prefix: "/assessment-management", roles: ["dosen"] },
  { prefix: "/student-evaluation", roles: ["dosen"] },
  { prefix: "/mahasiswa", roles: ["mahasiswa"] },
  { prefix: "/my-assessment", roles: ["mahasiswa"] },
  { prefix: "/learning-progress", roles: ["mahasiswa"] },
  { prefix: "/learning-material", roles: allRoles },
  { prefix: "/case-studies", roles: allRoles },
  { prefix: "/family-empowerment", roles: allRoles },
];

export function getRoleDashboardPath(role: UserRole): string {
  return `/${role}`;
}

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === "/") {
    return "/";
  }

  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function getAllowedRolesForPath(pathname: string): readonly UserRole[] | null {
  if (matchesPrefix(pathname, "/stunting-screening")) {
    if (
      pathname === "/stunting-screening" ||
      matchesPrefix(pathname, "/stunting-screening/new") ||
      /^\/stunting-screening\/[^/]+\/edit(?:\/|$)/.test(pathname)
    ) {
      return ["admin", "mahasiswa"];
    }

    return allRoles;
  }

  const rule = exactOrPrefixRoles.find(({ prefix }) =>
    matchesPrefix(pathname, prefix),
  );
  return rule ? rule.roles : null;
}

export function resolveRouteAccess(
  rawPathname: string,
  userRole: UserRole | null,
): RouteAccessDecision {
  const pathname = normalizePathname(rawPathname);

  if (pathname === "/login") {
    return userRole
      ? { action: "redirect", destination: getRoleDashboardPath(userRole) }
      : { action: "allow" };
  }

  if (!userRole) {
    return { action: "redirect", destination: "/login" };
  }

  if (pathname === "/" || pathname === "/dashboard") {
    return { action: "redirect", destination: getRoleDashboardPath(userRole) };
  }

  const allowedRoles = getAllowedRolesForPath(pathname);
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return { action: "redirect", destination: getRoleDashboardPath(userRole) };
  }

  return { action: "allow" };
}
