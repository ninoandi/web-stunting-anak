"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BookUser,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { DeleteUserModal } from "@/components/users/delete-user-modal";
import { StudentAdvisorModal } from "@/components/users/student-advisor-modal";
import { UserFormModal } from "@/components/users/user-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import type { UserRole } from "@/types/user";
import type {
  LecturerOptionView,
  ManagedUserView,
  UserRoleSummaryView,
} from "@/types/user-management";

type RoleFilterValue = "" | UserRole;

type UserManagementViewProps = {
  currentAdminId: string;
  items: ManagedUserView[];
  lecturers: LecturerOptionView[];
  page: number;
  pageCount: number;
  pageSize: number;
  roleFilter: RoleFilterValue;
  search: string;
  summary: UserRoleSummaryView;
  total: number;
};

type ActiveModalState =
  | { kind: "closed"; nonce: number }
  | { kind: "create"; nonce: number }
  | { kind: "edit"; user: ManagedUserView; nonce: number }
  | { kind: "advisor"; student: ManagedUserView; nonce: number }
  | { kind: "delete"; user: ManagedUserView; nonce: number };

const roleFilterTabs: ReadonlyArray<{
  label: string;
  value: RoleFilterValue;
}> = [
  { label: "Semua Peran", value: "" },
  { label: "Admin", value: "admin" },
  { label: "Dosen", value: "dosen" },
  { label: "Mahasiswa", value: "mahasiswa" },
];

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

function getRoleBadgeTone(role: UserRole): "primary" | "secondary" | "success" {
  if (role === "admin") return "primary";
  if (role === "dosen") return "secondary";
  return "success";
}

export function UserManagementView({
  currentAdminId,
  items,
  lecturers,
  page,
  pageCount,
  pageSize,
  roleFilter,
  search: initialSearch,
  summary,
  total,
}: UserManagementViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(initialSearch);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [modalState, setModalState] = useState<ActiveModalState>({
    kind: "closed",
    nonce: 0,
  });
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    },
    [],
  );

  function clearSearchTimer() {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  }

  function navigateWithFilters(overrides: {
    page?: number;
    role?: RoleFilterValue;
    search?: string;
  }) {
    clearSearchTimer();
    const nextSearch = (overrides.search ?? search).trim();
    const nextRole = overrides.role !== undefined ? overrides.role : roleFilter;
    const nextPage = overrides.page ?? page;

    const params = new URLSearchParams();
    if (nextSearch) {
      params.set("q", nextSearch);
    }
    if (nextRole) {
      params.set("role", nextRole);
    }
    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    clearSearchTimer();
    searchTimerRef.current = setTimeout(() => {
      navigateWithFilters({ search: value, page: 1 });
    }, 320);
  }

  function handleMutationSuccess(message: string) {
    setModalState((prev) => ({ kind: "closed", nonce: prev.nonce + 1 }));
    setFeedbackMessage(message);
    router.refresh();
  }

  const hasActiveFilter = Boolean(search.trim() || roleFilter);
  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(total, page * pageSize);
  const firstVisiblePage = Math.max(1, Math.min(page - 2, pageCount - 4));
  const visiblePages = Array.from(
    { length: Math.min(pageCount, 5) },
    (_, index) => firstVisiblePage + index,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        action={
          <Button
            onClick={() =>
              setModalState((prev) => ({
                kind: "create",
                nonce: prev.nonce + 1,
              }))
            }
          >
            <UserPlus aria-hidden="true" className="size-4" />
            Tambah Pengguna
          </Button>
        }
        description="Kelola akun Admin, Dosen, dan Mahasiswa beserta penugasan dosen pembimbing akademik secara terpusat di MySQL."
        eyebrow="Administrasi Sistem"
        title="Manajemen Pengguna"
      />

      {feedbackMessage ? (
        <div
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-900"
          role="status"
        >
          <span className="inline-flex items-center gap-2.5 font-medium">
            <CheckCircle2
              aria-hidden="true"
              className="size-5 shrink-0 text-emerald-700"
            />
            {feedbackMessage}
          </span>
          <button
            aria-label="Tutup pemberitahuan"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-primary"
            onClick={() => setFeedbackMessage("")}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      <section
        aria-label="Ringkasan jumlah akun per peran"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          description="Seluruh akun terdaftar di basis data"
          icon={Users}
          label="Total Pengguna"
          tone="primary"
          value={formatNumber(summary.total)}
        />
        <StatCard
          description="Pengelola pengguna & konfigurasi"
          icon={ShieldCheck}
          label="Admin"
          tone="primary"
          value={formatNumber(summary.admin)}
        />
        <StatCard
          description="Pengampu materi & peninjau skrining"
          icon={GraduationCap}
          label="Dosen"
          tone="secondary"
          value={formatNumber(summary.dosen)}
        />
        <StatCard
          description="Peserta pembelajaran & skrining"
          icon={BookUser}
          label="Mahasiswa"
          tone="tertiary"
          value={formatNumber(summary.mahasiswa)}
        />
      </section>

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form
            className="relative w-full lg:max-w-md"
            onSubmit={(event) => {
              event.preventDefault();
              navigateWithFilters({ search, page: 1 });
            }}
          >
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-neutral"
            />
            <Input
              aria-label="Cari nama atau email pengguna"
              className="pl-10 pr-9"
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Cari berdasarkan nama atau alamat email..."
              value={search}
            />
            {search ? (
              <button
                aria-label="Bersihkan kata kunci pencarian"
                className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-lg text-neutral hover:bg-muted-background focus-visible:outline-2 focus-visible:outline-primary"
                onClick={() => {
                  setSearch("");
                  navigateWithFilters({ search: "", page: 1 });
                }}
                type="button"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </form>

          <div
            aria-label="Filter peran pengguna"
            className="flex flex-wrap items-center gap-2"
            role="group"
          >
            {roleFilterTabs.map((tab) => {
              const isActive = roleFilter === tab.value;
              return (
                <Button
                  aria-pressed={isActive}
                  key={tab.label}
                  onClick={() =>
                    navigateWithFilters({ role: tab.value, page: 1 })
                  }
                  size="sm"
                  variant={isActive ? "primary" : "outline"}
                >
                  {tab.label}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span>
            {total > 0
              ? `Menampilkan ${formatNumber(rangeStart)}-${formatNumber(rangeEnd)} dari ${formatNumber(total)} akun`
              : "Tidak ada akun yang cocok dengan filter saat ini"}
          </span>
          {hasActiveFilter ? (
            <button
              className="font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
              onClick={() => {
                setSearch("");
                navigateWithFilters({ search: "", role: "", page: 1 });
              }}
              type="button"
            >
              Reset pencarian & filter
            </button>
          ) : null}
        </div>
      </Card>

      <Card className="overflow-hidden p-0 sm:p-0">
        {items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Users
              aria-hidden="true"
              className="mx-auto size-10 text-neutral"
            />
            <h2 className="mt-4 font-heading text-lg font-semibold text-foreground">
              Pengguna tidak ditemukan
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">
              {hasActiveFilter
                ? "Tidak ada akun yang sesuai dengan kata kunci pencarian atau filter peran yang dipilih."
                : "Belum ada data pengguna terdaftar pada basis data."}
            </p>
            {hasActiveFilter ? (
              <Button
                className="mt-5"
                onClick={() => {
                  setSearch("");
                  navigateWithFilters({ search: "", role: "", page: 1 });
                }}
                variant="outline"
              >
                Tampilkan Semua Pengguna
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted-background/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-6 py-3.5" scope="col">
                      Pengguna
                    </th>
                    <th className="px-4 py-3.5" scope="col">
                      Peran
                    </th>
                    <th className="px-4 py-3.5" scope="col">
                      Relasi Akademik
                    </th>
                    <th className="px-4 py-3.5" scope="col">
                      Terdaftar
                    </th>
                    <th className="px-6 py-3.5 text-right" scope="col">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => {
                    const isSelf = item.id === currentAdminId;
                    const isOnlyAdmin =
                      item.role === "admin" && summary.admin <= 1;
                    const deleteDisabledReason = isSelf
                      ? "Akun yang sedang aktif digunakan tidak dapat dihapus."
                      : isOnlyAdmin
                        ? "Admin aktif terakhir tidak dapat dihapus."
                        : undefined;

                    return (
                      <tr
                        className="transition-colors hover:bg-muted-background/40"
                        key={item.id}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {item.initials}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-foreground">
                                  {item.name}
                                </p>
                                {isSelf ? (
                                  <Badge tone="neutral">Akun Anda</Badge>
                                ) : null}
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {item.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <Badge tone={getRoleBadgeTone(item.role)}>
                            {item.roleLabel}
                          </Badge>
                        </td>

                        <td className="px-4 py-4">
                          {item.role === "mahasiswa" ? (
                            item.assignedLecturers.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {item.assignedLecturers.map((lecturer) => (
                                  <Badge key={lecturer.id} tone="secondary">
                                    {lecturer.name}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Belum diatur pembimbing
                              </span>
                            )
                          ) : item.role === "dosen" ? (
                            <span className="text-xs font-medium text-foreground">
                              {formatNumber(item.assignedStudentCount)} mahasiswa
                              bimbingan
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Akses administrasi penuh
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">
                          {formatDate(item.createdAtIso)}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {item.role === "mahasiswa" ? (
                              <Button
                                onClick={() =>
                                  setModalState((prev) => ({
                                    kind: "advisor",
                                    student: item,
                                    nonce: prev.nonce + 1,
                                  }))
                                }
                                size="sm"
                                variant="outline"
                              >
                                <UserCog
                                  aria-hidden="true"
                                  className="size-4"
                                />
                                Pembimbing
                              </Button>
                            ) : null}

                            <Button
                              aria-label={`Edit pengguna ${item.name}`}
                              onClick={() =>
                                setModalState((prev) => ({
                                  kind: "edit",
                                  user: item,
                                  nonce: prev.nonce + 1,
                                }))
                              }
                              size="sm"
                              variant="outline"
                            >
                              <Pencil aria-hidden="true" className="size-4" />
                              Edit
                            </Button>

                            <Button
                              aria-label={`Hapus pengguna ${item.name}`}
                              className="text-rose-700 hover:bg-rose-50"
                              disabled={Boolean(deleteDisabledReason)}
                              onClick={() =>
                                setModalState((prev) => ({
                                  kind: "delete",
                                  user: item,
                                  nonce: prev.nonce + 1,
                                }))
                              }
                              size="sm"
                              title={deleteDisabledReason}
                              variant="ghost"
                            >
                              <Trash2 aria-hidden="true" className="size-4" />
                              Hapus
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid divide-y divide-border lg:hidden">
              {items.map((item) => {
                const isSelf = item.id === currentAdminId;
                const isOnlyAdmin =
                  item.role === "admin" && summary.admin <= 1;
                const deleteDisabledReason = isSelf
                  ? "Akun yang sedang aktif digunakan tidak dapat dihapus."
                  : isOnlyAdmin
                    ? "Admin aktif terakhir tidak dapat dihapus."
                    : undefined;

                return (
                  <article className="space-y-4 p-4 sm:p-5" key={item.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                          {item.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate font-semibold text-foreground">
                              {item.name}
                            </p>
                            {isSelf ? (
                              <Badge tone="neutral">Akun Anda</Badge>
                            ) : null}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.email}
                          </p>
                        </div>
                      </div>
                      <Badge tone={getRoleBadgeTone(item.role)}>
                        {item.roleLabel}
                      </Badge>
                    </div>

                    <dl className="grid grid-cols-1 gap-2 rounded-xl bg-muted-background/50 p-3 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="font-medium text-muted-foreground">
                          Relasi Akademik
                        </dt>
                        <dd className="mt-1 text-foreground">
                          {item.role === "mahasiswa"
                            ? item.assignedLecturers.length > 0
                              ? item.assignedLecturers
                                  .map((lecturer) => lecturer.name)
                                  .join(", ")
                              : "Belum diatur pembimbing"
                            : item.role === "dosen"
                              ? `${formatNumber(item.assignedStudentCount)} mahasiswa bimbingan`
                              : "Akses administrasi penuh"}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-muted-foreground">
                          Tanggal Terdaftar
                        </dt>
                        <dd className="mt-1 text-foreground">
                          {formatDate(item.createdAtIso)}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.role === "mahasiswa" ? (
                        <Button
                          className="flex-1 sm:flex-none"
                          onClick={() =>
                            setModalState((prev) => ({
                              kind: "advisor",
                              student: item,
                              nonce: prev.nonce + 1,
                            }))
                          }
                          size="sm"
                          variant="outline"
                        >
                          <UserCog aria-hidden="true" className="size-4" />
                          Atur Pembimbing
                        </Button>
                      ) : null}

                      <Button
                        className="flex-1 sm:flex-none"
                        onClick={() =>
                          setModalState((prev) => ({
                            kind: "edit",
                            user: item,
                            nonce: prev.nonce + 1,
                          }))
                        }
                        size="sm"
                        variant="outline"
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        Edit
                      </Button>

                      <Button
                        className="flex-1 text-rose-700 hover:bg-rose-50 sm:flex-none"
                        disabled={Boolean(deleteDisabledReason)}
                        onClick={() =>
                          setModalState((prev) => ({
                            kind: "delete",
                            user: item,
                            nonce: prev.nonce + 1,
                          }))
                        }
                        size="sm"
                        title={deleteDisabledReason}
                        variant="ghost"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                        Hapus
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {pageCount > 1 ? (
          <nav
            aria-label="Navigasi halaman daftar pengguna"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 sm:px-6"
          >
            <p className="text-xs text-muted-foreground">
              Halaman {formatNumber(page)} dari {formatNumber(pageCount)}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                disabled={page <= 1}
                onClick={() =>
                  navigateWithFilters({ page: Math.max(1, page - 1) })
                }
                size="sm"
                variant="outline"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
                Sebelumnya
              </Button>
              {visiblePages.map((pageNumber) => (
                <Button
                  aria-current={pageNumber === page ? "page" : undefined}
                  key={pageNumber}
                  onClick={() => navigateWithFilters({ page: pageNumber })}
                  size="sm"
                  variant={pageNumber === page ? "primary" : "outline"}
                >
                  {pageNumber}
                </Button>
              ))}
              <Button
                disabled={page >= pageCount}
                onClick={() =>
                  navigateWithFilters({
                    page: Math.min(pageCount, page + 1),
                  })
                }
                size="sm"
                variant="outline"
              >
                Berikutnya
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </nav>
        ) : null}
      </Card>

      <UserFormModal
        isSelf={
          modalState.kind === "edit" && modalState.user.id === currentAdminId
        }
        key={`form-${modalState.nonce}`}
        mode={modalState.kind === "edit" ? "edit" : "create"}
        onClose={() =>
          setModalState((prev) => ({ kind: "closed", nonce: prev.nonce + 1 }))
        }
        onSuccess={handleMutationSuccess}
        open={modalState.kind === "create" || modalState.kind === "edit"}
        user={modalState.kind === "edit" ? modalState.user : null}
      />

      <StudentAdvisorModal
        key={`advisor-${modalState.nonce}`}
        lecturers={lecturers}
        onClose={() =>
          setModalState((prev) => ({ kind: "closed", nonce: prev.nonce + 1 }))
        }
        onSuccess={handleMutationSuccess}
        open={modalState.kind === "advisor"}
        student={modalState.kind === "advisor" ? modalState.student : null}
      />

      <DeleteUserModal
        key={`delete-${modalState.nonce}`}
        onClose={() =>
          setModalState((prev) => ({ kind: "closed", nonce: prev.nonce + 1 }))
        }
        onSuccess={handleMutationSuccess}
        open={modalState.kind === "delete"}
        user={modalState.kind === "delete" ? modalState.user : null}
      />
    </div>
  );
}
