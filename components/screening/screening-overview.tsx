"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Pencil,
  Plus,
  Search,
  Stethoscope,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ChildProfileModal } from "@/components/screening/child-profile-modal";
import { useScreening } from "@/components/screening/screening-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import {
  canManageChildProfile,
  canManageScreeningRecord,
  canViewScreening,
  formatAgeAtExamination,
  getScreeningStatusTone,
  screeningReviewStatusLabels,
} from "@/lib/utils/screening";
import type { ChildProfile, ScreeningReviewStatus } from "@/types/screening";

const PAGE_SIZE = 6;

type ScreeningOverviewProps = {
  createdScreeningId?: string;
  deletedScreeningId?: string;
  mode?: "screening" | "monitoring";
};

type ChildModalState =
  | { kind: "closed"; nonce: number }
  | { kind: "create"; nonce: number }
  | { kind: "edit"; child: ChildProfile; nonce: number };

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMeasurement(value: number) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(value);
}

export function ScreeningOverview({
  createdScreeningId,
  deletedScreeningId,
  mode = "screening",
}: ScreeningOverviewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const {
    createChildProfile,
    getChildById,
    getChildren,
    getScreeningById,
    getScreenings,
    getScreeningsByStudent,
    getStudents,
    updateChildProfile,
  } = useScreening();
  const [query, setQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [reviewStatus, setReviewStatus] = useState("");
  const [page, setPage] = useState(1);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [childModal, setChildModal] = useState<ChildModalState>({
    kind: "closed",
    nonce: 0,
  });

  const childrenList = getChildren();
  const students = getStudents();

  const roleScreenings = useMemo(() => {
    if (!user) return [];
    if (user.role === "mahasiswa") return getScreeningsByStudent(user.id);
    if (user.role === "admin" || user.role === "dosen") {
      return getScreenings().filter((screening) =>
        canViewScreening(screening, user),
      );
    }
    return [];
  }, [getScreenings, getScreeningsByStudent, user]);

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(
    now.getMonth() + 1,
  ).padStart(2, "0")}`;
  const totalChildren = new Set([
    ...childrenList.map((child) => child.id),
    ...roleScreenings.map((screening) => screening.childId),
  ]).size;
  const currentMonthTotal = roleScreenings.filter((screening) =>
    screening.examinationDate.startsWith(currentMonth),
  ).length;
  const pendingTotal = roleScreenings.filter(
    (screening) => screening.reviewStatus === "pending",
  ).length;

  const filteredScreenings = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");
    return [...roleScreenings]
      .filter((screening) => {
        const child = getChildById(screening.childId);
        const matchesQuery =
          !normalizedQuery ||
          [child?.code, child?.name, screening.studentName]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase("id-ID")
            .includes(normalizedQuery);
        const matchesFrom =
          !dateFrom || screening.examinationDate >= dateFrom;
        const matchesTo = !dateTo || screening.examinationDate <= dateTo;
        const matchesStatus =
          !reviewStatus || screening.reviewStatus === reviewStatus;

        return matchesQuery && matchesFrom && matchesTo && matchesStatus;
      })
      .sort((first, second) =>
        second.examinationDate.localeCompare(first.examinationDate),
      );
  }, [dateFrom, dateTo, getChildById, query, reviewStatus, roleScreenings]);

  const pageCount = Math.max(
    1,
    Math.ceil(filteredScreenings.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, pageCount);
  const visibleScreenings = filteredScreenings.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const createdScreening = createdScreeningId
    ? getScreeningById(createdScreeningId)
    : undefined;

  function updateFilter(update: () => void) {
    update();
    setPage(1);
  }

  function changeStatus(value: string) {
    setReviewStatus(value);
    setPage(1);
  }

  const isStudent = user?.role === "mahasiswa";
  const isAdmin = user?.role === "admin";
  const canCreateRecords =
    mode === "screening" && Boolean(isStudent || isAdmin);
  const isReviewer = user?.role === "admin" || user?.role === "dosen";
  const canAccessMonitoring =
    mode !== "monitoring" || user?.role === "admin" || user?.role === "dosen";
  const showCreatedNotice = Boolean(
    createdScreening && canManageScreeningRecord(createdScreening, user),
  );
  const showDeletedNotice = Boolean(
    deletedScreeningId && (isStudent || isAdmin),
  );
  const title =
    mode === "monitoring" ? "Screening Monitoring" : "Stunting Screening";

  if (!canAccessMonitoring) {
    return (
      <Card
        aria-label="Akses monitoring dibatasi"
        className="mx-auto max-w-xl border-dashed py-10 text-center shadow-none"
        role="alert"
      >
        <h1 className="font-heading text-xl font-bold text-foreground">
          Akses monitoring dibatasi
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Halaman ini hanya tersedia untuk dosen dan admin.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        action={
          canCreateRecords ? (
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() =>
                  setChildModal((prev) => ({
                    kind: "create",
                    nonce: prev.nonce + 1,
                  }))
                }
                variant="outline"
              >
                <UserPlus aria-hidden="true" className="size-4" />
                Tambah Profil Anak
              </Button>
              <Button onClick={() => router.push("/stunting-screening/new")}>
                <Stethoscope aria-hidden="true" className="size-4" />
                Tambah Pemeriksaan
              </Button>
            </div>
          ) : undefined
        }
        description="Pemantauan data pemeriksaan pertumbuhan anak yang tersimpan pada basis data MySQL."
        eyebrow={mode === "monitoring" ? "Ruang pengajar" : "Skrining edukatif"}
        title={title}
      />

      {feedbackMessage ? (
        <div
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-tertiary/30 bg-tertiary/10 px-4 py-3 text-sm font-medium text-teal-900"
          role="status"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            {feedbackMessage}
          </span>
          <button
            aria-label="Tutup pemberitahuan"
            className="inline-flex size-7 items-center justify-center rounded-lg text-teal-900 hover:bg-tertiary/20 focus-visible:outline-2 focus-visible:outline-primary"
            onClick={() => setFeedbackMessage("")}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      {showCreatedNotice ? (
        <p
          aria-live="polite"
          className="rounded-xl border border-tertiary/30 bg-tertiary/10 px-4 py-3 text-sm font-medium text-teal-900"
          role="status"
        >
          Pemeriksaan berhasil disimpan ke basis data dan ditambahkan ke daftar.
        </p>
      ) : null}
      {showDeletedNotice ? (
        <p
          aria-live="polite"
          className="rounded-xl border border-tertiary/30 bg-tertiary/10 px-4 py-3 text-sm font-medium text-teal-900"
          role="status"
        >
          Pemeriksaan berhasil dihapus dari basis data.
        </p>
      ) : null}

      <p className="rounded-xl border border-secondary/20 bg-secondary/5 px-4 py-3 text-sm leading-6 text-muted-foreground">
        Data anonim ini hanya untuk simulasi pembelajaran. Informasi pengukuran
        bukan diagnosis medis dan tidak menggantikan penilaian tenaga kesehatan.
      </p>

      <section
        aria-label="Ringkasan pemeriksaan"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          description="Profil anak dalam cakupan akses Anda"
          icon={UsersRound}
          label="Total Anak"
          value={totalChildren}
        />
        <StatCard
          description="Data yang tersedia pada tampilan ini"
          icon={ClipboardList}
          label="Total Pemeriksaan"
          tone="secondary"
          value={roleScreenings.length}
        />
        <StatCard
          description="Berdasarkan bulan berjalan"
          icon={CalendarDays}
          label="Pemeriksaan Bulan Ini"
          tone="tertiary"
          value={currentMonthTotal}
        />
        <StatCard
          description="Menunggu tinjauan akademik"
          icon={Stethoscope}
          label="Menunggu Tinjauan"
          value={pendingTotal}
        />
      </section>

      <details className="group rounded-2xl border border-border bg-card p-4 sm:p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <div>
            <h2 className="font-heading text-base font-bold text-foreground">
              {mode === "monitoring"
                ? `Profil Anak Bimbingan (${childrenList.length})`
                : `Profil Anak Terdaftar (${childrenList.length})`}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isStudent
                ? "Daftar profil anak milik akun Anda untuk pemeriksaan berkala."
                : user?.role === "dosen"
                  ? "Profil anak yang diperiksa oleh mahasiswa dalam bimbingan Anda."
                  : "Seluruh profil anak terdaftar pada basis data."}
            </p>
          </div>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-neutral transition-transform group-open:rotate-180"
          />
        </summary>

        <div className="mt-4 border-t border-border pt-4">
          {childrenList.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {childrenList.map((child) => {
                const canEdit = canManageChildProfile(child, user);
                const visitCount = roleScreenings.filter(
                  (item) => item.childId === child.id,
                ).length;

                return (
                  <article
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-muted-background/35 p-3.5"
                    key={child.id}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="primary">{child.code}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {visitCount} pemeriksaan
                        </span>
                      </div>
                      <p className="mt-2 font-semibold text-foreground">
                        {child.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Lahir {formatDate(child.birthDate)} ·{" "}
                        {child.gender === "male" ? "Laki-laki" : "Perempuan"}
                      </p>
                    </div>
                    {canCreateRecords ? (
                      <div className="flex flex-wrap gap-2">
                        {canEdit ? (
                          <Button
                            onClick={() =>
                              setChildModal((prev) => ({
                                kind: "edit",
                                child,
                                nonce: prev.nonce + 1,
                              }))
                            }
                            size="sm"
                            variant="outline"
                          >
                            <Pencil aria-hidden="true" className="size-3.5" />
                            Edit Profil
                          </Button>
                        ) : null}
                        <Button
                          onClick={() =>
                            router.push(
                              `/stunting-screening/new?childId=${encodeURIComponent(child.id)}`,
                            )
                          }
                          size="sm"
                        >
                          <Plus aria-hidden="true" className="size-3.5" />
                          Catat Pemeriksaan
                        </Button>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Belum ada profil anak yang terdaftar pada cakupan akses ini.
            </p>
          )}
        </div>
      </details>

      <Card className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Daftar Pemeriksaan
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isStudent
              ? "Hanya pemeriksaan yang dibuat oleh akun Anda yang ditampilkan."
              : user?.role === "dosen"
                ? "Hanya pemeriksaan mahasiswa dalam cakupan bimbingan akun Anda yang ditampilkan."
                : "Pemeriksaan tersedia sesuai hak administratif akun Anda."}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_180px_180px_200px]">
          <Input
            aria-label="Cari nama mahasiswa atau kode anak"
            onChange={(event) => {
              const value = event.currentTarget.value;
              updateFilter(() => setQuery(value));
            }}
            placeholder="Cari nama mahasiswa atau kode anak..."
            value={query}
          />
          <Input
            aria-label="Tanggal pemeriksaan dari"
            onChange={(event) => {
              const value = event.currentTarget.value;
              updateFilter(() => setDateFrom(value));
            }}
            type="date"
            value={dateFrom}
          />
          <Input
            aria-label="Tanggal pemeriksaan sampai"
            onChange={(event) => {
              const value = event.currentTarget.value;
              updateFilter(() => setDateTo(value));
            }}
            type="date"
            value={dateTo}
          />
          <label className="sr-only" htmlFor="screening-review-status">
            Filter status tinjauan
          </label>
          <select
            className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
            id="screening-review-status"
            onChange={(event) => changeStatus(event.currentTarget.value)}
            value={reviewStatus}
          >
            <option value="">Semua status tinjauan</option>
            <option value="pending">Menunggu Tinjauan</option>
            <option value="reviewed">Ditinjau</option>
            <option value="revision_requested">Perlu Revisi</option>
          </select>
        </div>
        <p aria-live="polite" className="text-sm text-muted-foreground">
          Menampilkan {filteredScreenings.length} dari {roleScreenings.length}{" "}
          pemeriksaan
        </p>

        {visibleScreenings.length ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="px-3 py-3 font-semibold">Anak</th>
                    <th className="px-3 py-3 font-semibold">Usia</th>
                    <th className="px-3 py-3 font-semibold">Jenis Kelamin</th>
                    <th className="px-3 py-3 font-semibold">Tanggal</th>
                    <th className="px-3 py-3 font-semibold">Berat</th>
                    <th className="px-3 py-3 font-semibold">Tinggi/Panjang</th>
                    <th className="px-3 py-3 font-semibold">Mahasiswa</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-3 py-3 font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleScreenings.map((screening) => {
                    const child = getChildById(screening.childId);
                    if (!child) return null;
                    return (
                      <tr key={screening.id}>
                        <td className="px-3 py-4">
                          <span className="block font-semibold text-foreground">
                            {child.code}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {child.name}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          {formatAgeAtExamination(
                            child.birthDate,
                            screening.examinationDate,
                          )}
                        </td>
                        <td className="px-3 py-4">
                          {child.gender === "male" ? "Laki-laki" : "Perempuan"}
                        </td>
                        <td className="px-3 py-4">
                          {formatDate(screening.examinationDate)}
                        </td>
                        <td className="px-3 py-4">
                          {formatMeasurement(screening.weight)} kg
                        </td>
                        <td className="px-3 py-4">
                          {formatMeasurement(screening.height)} cm
                        </td>
                        <td className="px-3 py-4">{screening.studentName}</td>
                        <td className="px-3 py-4">
                          <StatusBadge status={screening.reviewStatus} />
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              onClick={() =>
                                router.push(
                                  `/stunting-screening/${encodeURIComponent(screening.id)}`,
                                )
                              }
                              size="sm"
                              variant="outline"
                            >
                              Detail
                            </Button>
                            {mode === "monitoring" && isReviewer ? (
                              <Button
                                onClick={() =>
                                  router.push(
                                    `/stunting-screening/${encodeURIComponent(screening.id)}/ai`,
                                  )
                                }
                                size="sm"
                              >
                                Analisis AI
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 md:hidden">
              {visibleScreenings.map((screening) => {
                const child = getChildById(screening.childId);
                if (!child) return null;
                return (
                  <article
                    className="rounded-xl border border-border bg-card p-4"
                    key={screening.id}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">
                          {child.code}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {child.name} ·{" "}
                          {child.gender === "male" ? "Laki-laki" : "Perempuan"}
                        </p>
                      </div>
                      <StatusBadge status={screening.reviewStatus} />
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                      <DataCell
                        label="Usia saat pemeriksaan"
                        value={formatAgeAtExamination(
                          child.birthDate,
                          screening.examinationDate,
                        )}
                      />
                      <DataCell
                        label="Tanggal pemeriksaan"
                        value={formatDate(screening.examinationDate)}
                      />
                      <DataCell
                        label="Berat badan"
                        value={`${formatMeasurement(screening.weight)} kg`}
                      />
                      <DataCell
                        label="Tinggi/panjang"
                        value={`${formatMeasurement(screening.height)} cm`}
                      />
                      <DataCell
                        label="Mahasiswa"
                        value={screening.studentName}
                      />
                    </dl>
                    <Button
                      className="mt-4 w-full"
                      onClick={() =>
                        router.push(
                          `/stunting-screening/${encodeURIComponent(screening.id)}`,
                        )
                      }
                      variant="outline"
                    >
                      Detail Pemeriksaan
                    </Button>
                    {mode === "monitoring" && isReviewer ? (
                      <Button
                        className="mt-2 w-full"
                        onClick={() =>
                          router.push(
                            `/stunting-screening/${encodeURIComponent(screening.id)}/ai`,
                          )
                        }
                      >
                        Analisis AI dan percakapan
                      </Button>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <Card className="border-dashed py-10 text-center shadow-none">
            <Search aria-hidden="true" className="mx-auto size-8 text-neutral" />
            <h3 className="mt-3 font-heading text-lg font-semibold text-foreground">
              Pemeriksaan tidak ditemukan
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {query || dateFrom || dateTo || reviewStatus
                ? "Coba ubah kata kunci, rentang tanggal, atau status tinjauan."
                : "Belum ada catatan pemeriksaan yang tersimpan untuk akun ini."}
            </p>
            {query || dateFrom || dateTo || reviewStatus ? (
              <Button
                className="mt-4"
                onClick={() => {
                  setQuery("");
                  setDateFrom("");
                  setDateTo("");
                  setReviewStatus("");
                  setPage(1);
                }}
                variant="outline"
              >
                Hapus filter
              </Button>
            ) : canCreateRecords ? (
              <Button
                className="mt-4"
                onClick={() => router.push("/stunting-screening/new")}
              >
                <Stethoscope aria-hidden="true" className="size-4" />
                Tambah Pemeriksaan Pertama
              </Button>
            ) : null}
          </Card>
        )}

        {filteredScreenings.length > PAGE_SIZE ? (
          <nav
            aria-label="Pagination pemeriksaan"
            className="flex flex-wrap items-center justify-center gap-3 border-t border-border pt-4"
          >
            <Button
              aria-label="Halaman sebelumnya"
              disabled={safePage === 1}
              onClick={() =>
                setPage((current) => Math.max(1, Math.min(current, pageCount) - 1))
              }
              size="sm"
              variant="outline"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              Sebelumnya
            </Button>
            <span className="text-sm text-muted-foreground">
              Halaman {safePage} dari {pageCount}
            </span>
            <Button
              aria-label="Halaman berikutnya"
              disabled={safePage === pageCount}
              onClick={() =>
                setPage((current) =>
                  Math.min(pageCount, Math.min(current, pageCount) + 1),
                )
              }
              size="sm"
              variant="outline"
            >
              Berikutnya
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </nav>
        ) : null}
      </Card>

      {childModal.kind !== "closed" ? (
        <ChildProfileModal
          child={childModal.kind === "edit" ? childModal.child : null}
          isAdmin={Boolean(isAdmin)}
          key={`child-modal-${childModal.nonce}`}
          mode={childModal.kind === "edit" ? "edit" : "create"}
          onClose={() =>
            setChildModal((prev) => ({
              kind: "closed",
              nonce: prev.nonce + 1,
            }))
          }
          onSubmit={async (values) => {
            if (childModal.kind === "edit") {
              const result = await updateChildProfile({
                childId: childModal.child.id,
                name: values.name,
                birthDate: values.birthDate,
                gender: values.gender,
              });
              setFeedbackMessage(result.message);
            } else {
              const result = await createChildProfile({
                name: values.name,
                birthDate: values.birthDate,
                gender: values.gender,
                ownerStudentId: values.ownerStudentId,
              });
              setFeedbackMessage(result.message);
            }
            setChildModal((prev) => ({
              kind: "closed",
              nonce: prev.nonce + 1,
            }));
            router.refresh();
          }}
          open
          students={students}
        />
      ) : null}
    </div>
  );
}

function StatusBadge({ status }: { status: ScreeningReviewStatus }) {
  return (
    <Badge tone={getScreeningStatusTone(status)}>
      {screeningReviewStatusLabels[status]}
    </Badge>
  );
}

function DataCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium text-foreground">{value}</dd>
    </div>
  );
}
