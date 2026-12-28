import { connection } from "next/server";
import { UserManagementView } from "@/components/users/user-management-view";
import { requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import {
  getRoleLabel,
  getUserInitials,
  isUserRole,
  type UserRole,
} from "@/types/user";
import {
  USER_MANAGEMENT_PAGE_SIZE,
  type LecturerOptionView,
  type ManagedUserView,
} from "@/types/user-management";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePageNumber(raw: string | undefined): number {
  const parsed = Number(raw ?? "1");
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return 1;
  }

  return Math.min(parsed, 10_000);
}

export default async function ManajemenPenggunaPage({
  searchParams,
}: PageProps<"/manajemen-pengguna">) {
  await connection();
  const currentAdmin = await requireUserRole(["admin"]);
  const params: SearchParams = await searchParams;

  const search = (firstValue(params.q) ?? "").trim().slice(0, 191);
  const rawRole = firstValue(params.role)?.trim() ?? "";
  const roleFilter: "" | UserRole = isUserRole(rawRole) ? rawRole : "";
  const requestedPage = parsePageNumber(firstValue(params.page));

  const services = createServices();
  const [firstPageResult, allLecturers] = await Promise.all([
    services.users.listUsersForAdmin(currentAdmin.id, {
      search,
      ...(roleFilter ? { role: roleFilter } : {}),
      page: {
        limit: USER_MANAGEMENT_PAGE_SIZE,
        offset: (requestedPage - 1) * USER_MANAGEMENT_PAGE_SIZE,
      },
    }),
    services.users.listAllLecturers(currentAdmin.id),
  ]);

  const pageCount = Math.max(
    1,
    Math.ceil(firstPageResult.total / USER_MANAGEMENT_PAGE_SIZE),
  );
  const normalizedPage = Math.min(requestedPage, pageCount);
  const pageResult =
    normalizedPage === requestedPage
      ? firstPageResult
      : await services.users.listUsersForAdmin(currentAdmin.id, {
          search,
          ...(roleFilter ? { role: roleFilter } : {}),
          page: {
            limit: USER_MANAGEMENT_PAGE_SIZE,
            offset: (normalizedPage - 1) * USER_MANAGEMENT_PAGE_SIZE,
          },
        });

  const lecturerOptions: LecturerOptionView[] = allLecturers.map(
    (lecturer) => ({
      id: lecturer.id,
      name: lecturer.name,
      email: lecturer.email,
      initials: getUserInitials(lecturer.name),
    }),
  );

  const items: ManagedUserView[] = pageResult.items.map((item) => ({
    id: item.id,
    name: item.name,
    email: item.email,
    role: item.role,
    roleLabel: getRoleLabel(item.role),
    initials: getUserInitials(item.name),
    createdAtIso: item.createdAt.toISOString(),
    updatedAtIso: item.updatedAt.toISOString(),
    assignedLecturers: item.assignedLecturers.map((lecturer) => ({
      id: lecturer.id,
      name: lecturer.name,
      email: lecturer.email,
      initials: getUserInitials(lecturer.name),
    })),
    assignedStudentCount: item.assignedStudentCount,
  }));

  return (
    <UserManagementView
      currentAdminId={currentAdmin.id}
      items={items}
      lecturers={lecturerOptions}
      page={normalizedPage}
      pageCount={pageCount}
      pageSize={USER_MANAGEMENT_PAGE_SIZE}
      roleFilter={roleFilter}
      search={search}
      summary={pageResult.summary}
      total={pageResult.total}
    />
  );
}
