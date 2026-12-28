"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  LoaderCircle,
  Pencil,
  Ruler,
  Scale,
  Sparkles,
  Trash2,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AIAnalysisSummary } from "@/components/screening/ai-analysis-summary";
import { useAIConversations } from "@/components/screening/ai-conversation-provider";
import { ChildProfileModal } from "@/components/screening/child-profile-modal";
import { ScreeningGrowthChart } from "@/components/screening/screening-growth-chart";
import { ScreeningNotFound } from "@/components/screening/screening-not-found";
import { useScreening } from "@/components/screening/screening-provider";
import { ScreeningReviewPanel } from "@/components/screening/screening-review";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { buildAIAnalysisSummary } from "@/lib/mock-data/ai-analysis";
import {
  canManageChildProfile,
  canManageScreeningRecord,
  canViewScreening,
  formatAgeAtExamination,
  getScreeningOverviewPath,
  getScreeningStatusTone,
  screeningReviewStatusLabels,
} from "@/lib/utils/screening";
import type {
  ScreeningRecord,
  ScreeningReviewStatus,
} from "@/types/screening";

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMeasurement(value: number) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(value);
}

function StatusBadge({ status }: { status: ScreeningReviewStatus }) {
  return (
    <Badge tone={getScreeningStatusTone(status)}>
      {screeningReviewStatusLabels[status]}
    </Badge>
  );
}

function DetailValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-foreground">
        {value}
      </dd>
    </div>
  );
}

function ConditionValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <h3 className="text-sm font-semibold text-foreground">{label}</h3>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
        {value.trim() || "Belum diisi"}
      </p>
    </div>
  );
}

export function ScreeningDetail({
  screeningId,
  showUpdatedNotice = false,
}: {
  screeningId: string;
  showUpdatedNotice?: boolean;
}) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const {
    deleteScreening,
    getChildById,
    getScreeningById,
    getScreeningsByChild,
    updateChildProfile,
  } = useScreening();
  const { getConversationSession, getConversationsForScreening } =
    useAIConversations();

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [isEditChildOpen, setIsEditChildOpen] = useState(false);
  const [editChildNonce, setEditChildNonce] = useState(0);
  const [feedbackMessage, setFeedbackMessage] = useState(
    showUpdatedNotice ? "Perubahan pemeriksaan berhasil disimpan." : "",
  );

  const screening = getScreeningById(screeningId);
  const child = screening ? getChildById(screening.childId) : undefined;
  const canView = Boolean(screening && canViewScreening(screening, user));
  const canManageRecord = Boolean(
    screening && canManageScreeningRecord(screening, user),
  );
  const canManageChild = Boolean(
    child && canManageChildProfile(child, user),
  );

  if (isLoading) {
    return (
      <p aria-live="polite" className="text-sm text-muted-foreground">
        Memeriksa sesi pengguna...
      </p>
    );
  }

  if (!screening || !child || !canView) {
    return <ScreeningNotFound />;
  }

  const currentScreening = screening;
  const currentChild = child;
  const overviewPath = getScreeningOverviewPath(user);
  const availableHistory = getScreeningsByChild(currentScreening.childId).filter(
    (record) => canViewScreening(record, user),
  );
  const history = [...availableHistory].sort((first, second) =>
    second.examinationDate.localeCompare(first.examinationDate),
  );
  const conversationViewer = user
    ? { id: user.id, role: user.role }
    : null;
  const conversations =
    conversationViewer
      ? getConversationsForScreening(currentScreening.id, conversationViewer)
          .map((conversation) =>
            getConversationSession(
              conversation.id,
              currentScreening.id,
              conversationViewer,
            ),
          )
          .filter((session) => session !== undefined)
      : [];
  const analysisSummary = buildAIAnalysisSummary({
    screening: currentScreening,
    child: currentChild,
    ageAtExamination: formatAgeAtExamination(
      currentChild.birthDate,
      currentScreening.examinationDate,
    ),
    history,
    conversations,
  });
  const methodLabel =
    currentScreening.measurementMethod === "lying" ? "Terlentang" : "Berdiri";

  async function handleDelete() {
    if (isDeleting) return;
    setDeleteError("");
    setIsDeleting(true);

    try {
      await deleteScreening(currentScreening.id);
      router.push(
        `${overviewPath}?deleted=${encodeURIComponent(currentScreening.id)}`,
      );
      router.refresh();
    } catch (error) {
      setIsDeleting(false);
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Pemeriksaan tidak dapat dihapus. Silakan coba kembali.",
      );
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        action={
          <Button onClick={() => router.push(overviewPath)} variant="outline">
            <ArrowLeft aria-hidden="true" className="size-4" />
            Kembali ke overview
          </Button>
        }
        description={`${currentChild.code} · ${currentChild.name} · diperiksa ${formatDate(currentScreening.examinationDate)}`}
        eyebrow="Stunting Screening"
        title="Detail Pemeriksaan"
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary">{currentChild.code}</Badge>
          <StatusBadge status={currentScreening.reviewStatus} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() =>
              router.push(
                `/stunting-screening/${encodeURIComponent(currentScreening.id)}/report`,
              )
            }
            variant="outline"
          >
            <FileText aria-hidden="true" className="size-4" />
            Lihat Laporan
          </Button>
          <Button
            onClick={() =>
              router.push(
                `/stunting-screening/${encodeURIComponent(currentScreening.id)}/ai`,
              )
            }
          >
            <Sparkles aria-hidden="true" className="size-4" />
            Analisis dengan AI
          </Button>
          {canManageRecord ? (
            <>
              <Button
                onClick={() =>
                  router.push(
                    `/stunting-screening/${encodeURIComponent(currentScreening.id)}/edit`,
                  )
                }
                variant="outline"
              >
                <Pencil aria-hidden="true" className="size-4" />
                Edit Pemeriksaan
              </Button>
              <Button
                className="border border-rose-200 text-rose-700 hover:bg-rose-50"
                onClick={() => {
                  setDeleteError("");
                  setIsDeleteOpen(true);
                }}
                variant="outline"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Hapus
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <p className="rounded-xl border border-secondary/20 bg-secondary/5 px-4 py-3 text-sm leading-6 text-muted-foreground">
        Data ini digunakan untuk pembelajaran dan pemantauan pencatatan.
        Informasi pengukuran bukan diagnosis medis dan tidak memuat klasifikasi
        klinis.
      </p>

      <section
        aria-label="Identitas anak"
        className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]"
      >
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTitle icon={UserRound} title="Identitas Anak" />
            {canManageChild ? (
              <Button
                onClick={() => {
                  setEditChildNonce((current) => current + 1);
                  setIsEditChildOpen(true);
                }}
                size="sm"
                variant="outline"
              >
                <Pencil aria-hidden="true" className="size-3.5" />
                Edit Profil Anak
              </Button>
            ) : null}
          </div>
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <DetailValue label="Nama/inisial" value={currentChild.name} />
            <DetailValue label="Kode anonim" value={currentChild.code} />
            <DetailValue
              label="Tanggal lahir"
              value={formatDate(currentChild.birthDate)}
            />
            <DetailValue
              label="Jenis kelamin"
              value={
                currentChild.gender === "male" ? "Laki-laki" : "Perempuan"
              }
            />
            <DetailValue
              label="Usia saat pemeriksaan"
              value={formatAgeAtExamination(
                currentChild.birthDate,
                currentScreening.examinationDate,
              )}
            />
          </dl>
        </Card>

        <Card className="space-y-5">
          <SectionTitle icon={ClipboardList} title="Informasi Pemeriksaan" />
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <DetailValue
              label="Mahasiswa pemeriksa"
              value={currentScreening.studentName}
            />
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                Status review dosen
              </dt>
              <dd className="mt-2">
                <StatusBadge status={currentScreening.reviewStatus} />
              </dd>
            </div>
            <DetailValue
              label="Tanggal dibuat"
              value={formatDateTime(currentScreening.createdAt)}
            />
            <DetailValue
              label="Terakhir diperbarui"
              value={formatDateTime(currentScreening.updatedAt)}
            />
          </dl>
        </Card>
      </section>

      <section aria-label="Data antropometri" className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Data Antropometri
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Nilai dicantumkan sesuai catatan pemeriksaan, tanpa interpretasi
            klinis.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard
            description="Hasil pengukuran tercatat"
            icon={Scale}
            label="Berat badan"
            tone="primary"
            value={`${formatMeasurement(currentScreening.weight)} kg`}
          />
          <StatCard
            description={`Metode: ${methodLabel.toLocaleLowerCase("id-ID")}`}
            icon={Ruler}
            label="Tinggi/panjang badan"
            tone="secondary"
            value={`${formatMeasurement(currentScreening.height)} cm`}
          />
        </div>
        <Card className="grid gap-4 sm:grid-cols-2">
          <DetailValue
            label="Tanggal pemeriksaan"
            value={formatDate(currentScreening.examinationDate)}
          />
          <DetailValue label="Metode pengukuran" value={methodLabel} />
        </Card>
      </section>

      <section aria-label="Informasi kondisi anak" className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Informasi Kondisi Anak
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Catatan berdasarkan informasi yang dimasukkan mahasiswa.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ConditionValue
            label="Riwayat ASI"
            value={currentScreening.breastfeedingHistory}
          />
          <ConditionValue
            label="Pola makan"
            value={currentScreening.dietaryPattern}
          />
          <ConditionValue
            label="Riwayat penyakit"
            value={currentScreening.diseaseHistory}
          />
          <ConditionValue
            label="Kondisi sanitasi"
            value={currentScreening.sanitationCondition}
          />
          <ConditionValue
            label="Kondisi sosial ekonomi"
            value={currentScreening.socioeconomicCondition}
          />
          <ConditionValue
            label="Catatan kondisi anak"
            value={currentScreening.observationNotes}
          />
        </div>
      </section>

      <AIAnalysisSummary summary={analysisSummary} />

      <ScreeningReviewPanel
        key={currentScreening.id}
        screeningId={currentScreening.id}
      />

      <section aria-label="Grafik perkembangan" className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Riwayat Pengukuran
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Grafik menggunakan catatan aktual dari MySQL untuk anak ini.
          </p>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <ScreeningGrowthChart metric="weight" records={history} />
          <ScreeningGrowthChart metric="height" records={history} />
        </div>
      </section>

      <section aria-label="Riwayat pemeriksaan anak" className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Riwayat Pemeriksaan Anak
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Menampilkan {history.length} pemeriksaan untuk kode anak{" "}
            {currentChild.code}, dari yang terbaru.
          </p>
        </div>
        <Card className="space-y-4">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[850px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-3 py-3 font-semibold">Tanggal</th>
                  <th className="px-3 py-3 font-semibold">Usia</th>
                  <th className="px-3 py-3 font-semibold">Berat</th>
                  <th className="px-3 py-3 font-semibold">Tinggi/Panjang</th>
                  <th className="px-3 py-3 font-semibold">Mahasiswa</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.map((record) => (
                  <HistoryRow
                    childBirthDate={currentChild.birthDate}
                    key={record.id}
                    onOpen={() => openScreening(router, record)}
                    record={record}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 md:hidden">
            {history.map((record) => (
              <article
                className="rounded-xl border border-border p-4"
                key={record.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">
                    {formatDate(record.examinationDate)}
                  </p>
                  <StatusBadge status={record.reviewStatus} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3">
                  <DetailValue
                    label="Usia"
                    value={formatAgeAtExamination(
                      currentChild.birthDate,
                      record.examinationDate,
                    )}
                  />
                  <DetailValue
                    label="Berat"
                    value={`${formatMeasurement(record.weight)} kg`}
                  />
                  <DetailValue
                    label="Tinggi/panjang"
                    value={`${formatMeasurement(record.height)} cm`}
                  />
                  <DetailValue label="Mahasiswa" value={record.studentName} />
                </dl>
                <Button
                  className="mt-4 w-full"
                  onClick={() => openScreening(router, record)}
                  variant="outline"
                >
                  Lihat Detail
                </Button>
              </article>
            ))}
          </div>
        </Card>
      </section>

      <Card className="flex items-start gap-3">
        <CalendarDays
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-neutral"
        />
        <p className="text-sm leading-6 text-muted-foreground">
          Riwayat ini merupakan catatan pembelajaran, bukan diagnosis medis.
          Perubahan nilai pengukuran tidak ditafsirkan sebagai status klinis.
        </p>
      </Card>

      {isEditChildOpen ? (
        <ChildProfileModal
          child={currentChild}
          isAdmin={user?.role === "admin"}
          key={`edit-child-${editChildNonce}`}
          mode="edit"
          onClose={() => setIsEditChildOpen(false)}
          onSubmit={async (values) => {
            const result = await updateChildProfile({
              childId: currentChild.id,
              name: values.name,
              birthDate: values.birthDate,
              gender: values.gender,
              screeningId: currentScreening.id,
            });
            setFeedbackMessage(result.message);
            setIsEditChildOpen(false);
            router.refresh();
          }}
          open={isEditChildOpen}
        />
      ) : null}

      <Modal
        description={`Pemeriksaan ${currentChild.code} pada ${formatDate(currentScreening.examinationDate)} akan dihapus dari basis data MySQL.`}
        onClose={() => {
          if (!isDeleting) {
            setIsDeleteOpen(false);
            setDeleteError("");
          }
        }}
        open={isDeleteOpen}
        title="Hapus pemeriksaan?"
      >
        <div className="space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">
            Tindakan ini akan menghapus catatan pemeriksaan beserta review
            akademik dan riwayat percakapan AI terkait secara permanen. Profil
            anak tetap tersimpan.
          </p>
          {deleteError ? (
            <p
              aria-live="assertive"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              {deleteError}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              disabled={isDeleting}
              onClick={() => {
                setIsDeleteOpen(false);
                setDeleteError("");
              }}
              variant="outline"
            >
              Batal
            </Button>
            <Button
              className="bg-rose-700 text-white hover:bg-rose-800"
              disabled={isDeleting}
              onClick={() => void handleDelete()}
            >
              {isDeleting ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                  Menghapus...
                </>
              ) : (
                "Hapus Pemeriksaan"
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  title,
}: {
  icon: LucideIcon;
  title: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-base font-bold text-foreground">
        {title}
      </h2>
    </div>
  );
}

function HistoryRow({
  childBirthDate,
  onOpen,
  record,
}: {
  childBirthDate: string;
  onOpen: () => void;
  record: ScreeningRecord;
}) {
  return (
    <tr>
      <td className="px-3 py-4">{formatDate(record.examinationDate)}</td>
      <td className="px-3 py-4">
        {formatAgeAtExamination(childBirthDate, record.examinationDate)}
      </td>
      <td className="px-3 py-4">{formatMeasurement(record.weight)} kg</td>
      <td className="px-3 py-4">{formatMeasurement(record.height)} cm</td>
      <td className="px-3 py-4">{record.studentName}</td>
      <td className="px-3 py-4">
        <StatusBadge status={record.reviewStatus} />
      </td>
      <td className="px-3 py-4">
        <Button onClick={onOpen} size="sm" variant="outline">
          Detail
        </Button>
      </td>
    </tr>
  );
}

function openScreening(
  router: ReturnType<typeof useRouter>,
  record: ScreeningRecord,
) {
  router.push(`/stunting-screening/${encodeURIComponent(record.id)}`);
}
