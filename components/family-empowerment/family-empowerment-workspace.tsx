"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookHeart,
  CalendarClock,
  CheckCircle2,
  Circle,
  ClipboardList,
  Eye,
  HeartHandshake,
  LoaderCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  deleteEmpowermentPlanAction,
  deleteFamilyGuideAction,
} from "@/app/family-empowerment/actions";
import { FamilyPrintSheetModal } from "@/components/family-empowerment/family-print-sheet-modal";
import {
  getGuideCategoryBadgeTone,
  GuideDetailModal,
} from "@/components/family-empowerment/guide-detail-modal";
import { GuideFormModal } from "@/components/family-empowerment/guide-form-modal";
import { PlanFormModal } from "@/components/family-empowerment/plan-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import {
  computeFamilyEmpowermentSummaryStats,
  empowermentPlanStatuses,
  empowermentPlanStatusLabels,
  familyGuideCategories,
  familyGuideCategoryLabels,
  familyPillarDefinitions,
  isEmpowermentPlanStatus,
  isFamilyGuideCategory,
  type EmpowermentPlanStatus,
  type FamilyEmpowermentPlanView,
  type FamilyGuideCategory,
  type FamilyGuideView,
  type SelectableChildOption,
} from "@/types/family-empowerment";
import type { DemoUser } from "@/types/user";

type FamilyEmpowermentWorkspaceProps = {
  currentUser: DemoUser;
  initialGuides: FamilyGuideView[];
  initialPlans: FamilyEmpowermentPlanView[];
  selectableChildren: SelectableChildOption[];
};

type ActiveTab = "guides" | "plans";

type GuideModalState =
  | { kind: "closed"; nonce: number }
  | { kind: "create"; nonce: number }
  | { kind: "edit"; guide: FamilyGuideView; nonce: number };

type PlanModalState =
  | { kind: "closed"; nonce: number }
  | { kind: "create"; nonce: number }
  | { kind: "edit"; plan: FamilyEmpowermentPlanView; nonce: number };

function getPlanStatusTone(
  status: EmpowermentPlanStatus,
): "neutral" | "secondary" | "success" {
  switch (status) {
    case "direncanakan":
      return "neutral";
    case "berjalan":
      return "secondary";
    case "selesai":
      return "success";
  }
}

function formatFollowUpDate(value: string | null): string {
  if (!value) {
    return "Belum dijadwalkan";
  }
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function FamilyEmpowermentWorkspace({
  currentUser,
  initialGuides,
  initialPlans,
  selectableChildren,
}: FamilyEmpowermentWorkspaceProps) {
  const router = useRouter();
  const guideCategoryFilterId = useId();
  const planStatusFilterId = useId();

  const [prevInitialGuides, setPrevInitialGuides] = useState(initialGuides);
  const [guides, setGuides] = useState<FamilyGuideView[]>(initialGuides);
  if (prevInitialGuides !== initialGuides) {
    setPrevInitialGuides(initialGuides);
    setGuides(initialGuides);
  }

  const [prevInitialPlans, setPrevInitialPlans] = useState(initialPlans);
  const [plans, setPlans] =
    useState<FamilyEmpowermentPlanView[]>(initialPlans);
  if (prevInitialPlans !== initialPlans) {
    setPrevInitialPlans(initialPlans);
    setPlans(initialPlans);
  }

  const [activeTab, setActiveTab] = useState<ActiveTab>("guides");

  const [guideSearch, setGuideSearch] = useState("");
  const [guideCategoryFilter, setGuideCategoryFilter] = useState<
    "" | FamilyGuideCategory
  >("");

  const [planSearch, setPlanSearch] = useState("");
  const [planStatusFilter, setPlanStatusFilter] = useState<
    "" | EmpowermentPlanStatus
  >("");

  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [viewingGuide, setViewingGuide] = useState<FamilyGuideView | null>(
    null,
  );
  const [guideModal, setGuideModal] = useState<GuideModalState>({
    kind: "closed",
    nonce: 0,
  });
  const [guideToDelete, setGuideToDelete] = useState<FamilyGuideView | null>(
    null,
  );
  const [isDeletingGuide, setIsDeletingGuide] = useState(false);

  const [planModal, setPlanModal] = useState<PlanModalState>({
    kind: "closed",
    nonce: 0,
  });
  const [planToDelete, setPlanToDelete] =
    useState<FamilyEmpowermentPlanView | null>(null);
  const [isDeletingPlan, setIsDeletingPlan] = useState(false);

  const [printModal, setPrintModal] = useState<{
    plan: FamilyEmpowermentPlanView | null;
    nonce: number;
  }>({ plan: null, nonce: 0 });

  const canCreateGuide =
    currentUser.role === "admin" || currentUser.role === "dosen";
  const canCreatePlan =
    currentUser.role === "admin" || currentUser.role === "mahasiswa";

  const stats = useMemo(
    () => computeFamilyEmpowermentSummaryStats(guides.length, plans),
    [guides.length, plans],
  );

  const filteredGuides = useMemo(() => {
    const query = guideSearch.trim().toLocaleLowerCase("id-ID");
    return guides.filter((guide) => {
      if (guideCategoryFilter && guide.category !== guideCategoryFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        guide.title.toLocaleLowerCase("id-ID").includes(query) ||
        guide.summary.toLocaleLowerCase("id-ID").includes(query) ||
        guide.targetAudience.toLocaleLowerCase("id-ID").includes(query) ||
        guide.actionSteps.toLocaleLowerCase("id-ID").includes(query)
      );
    });
  }, [guideCategoryFilter, guideSearch, guides]);

  const filteredPlans = useMemo(() => {
    const query = planSearch.trim().toLocaleLowerCase("id-ID");
    return plans.filter((plan) => {
      if (planStatusFilter && plan.status !== planStatusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        plan.childCode.toLocaleLowerCase("id-ID").includes(query) ||
        plan.childName.toLocaleLowerCase("id-ID").includes(query) ||
        plan.guardianName.toLocaleLowerCase("id-ID").includes(query) ||
        plan.studentName.toLocaleLowerCase("id-ID").includes(query) ||
        plan.actionPlan.toLocaleLowerCase("id-ID").includes(query) ||
        plan.familyCommitment.toLocaleLowerCase("id-ID").includes(query)
      );
    });
  }, [planSearch, planStatusFilter, plans]);

  async function handleConfirmDeleteGuide() {
    if (!guideToDelete) return;
    setIsDeletingGuide(true);
    setErrorMessage("");
    setFeedbackMessage("");

    try {
      const result = await deleteFamilyGuideAction({
        guideId: guideToDelete.id,
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setGuides((prev) =>
        prev.filter((item) => item.id !== result.deletedGuideId),
      );
      setFeedbackMessage(result.message);
      setGuideToDelete(null);
      router.refresh();
    } catch {
      setErrorMessage("Terjadi gangguan jaringan saat menghapus panduan.");
    } finally {
      setIsDeletingGuide(false);
    }
  }

  async function handleConfirmDeletePlan() {
    if (!planToDelete) return;
    setIsDeletingPlan(true);
    setErrorMessage("");
    setFeedbackMessage("");

    try {
      const result = await deleteEmpowermentPlanAction({
        planId: planToDelete.id,
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setPlans((prev) =>
        prev.filter((item) => item.id !== result.deletedPlanId),
      );
      setFeedbackMessage(result.message);
      setPlanToDelete(null);
      router.refresh();
    } catch {
      setErrorMessage(
        "Terjadi gangguan jaringan saat menghapus rencana pendampingan.",
      );
    } finally {
      setIsDeletingPlan(false);
    }
  }

  const headerAction =
    activeTab === "guides" && canCreateGuide ? (
      <Button
        onClick={() =>
          setGuideModal((prev) => ({ kind: "create", nonce: prev.nonce + 1 }))
        }
      >
        <Plus aria-hidden="true" className="size-4" />
        Tambah Panduan Keluarga
      </Button>
    ) : activeTab === "plans" && canCreatePlan ? (
      <Button
        onClick={() =>
          setPlanModal((prev) => ({ kind: "create", nonce: prev.nonce + 1 }))
        }
      >
        <Plus aria-hidden="true" className="size-4" />
        Buat Rencana Pendampingan
      </Button>
    ) : null;

  return (
    <>
      <div className="space-y-6" data-family-screen-workspace="">
        <PageHeader
          action={headerAction}
          description="Pendampingan edukasi kesehatan keluarga pasca survei skrining: kumpulan panduan praktis berbahasa sederhana untuk orang tua serta pemantauan 5 pilar sehat keluarga balita."
          eyebrow="Family Empowerment"
          title="Pendampingan & Edukasi Keluarga"
        />

        <div className="rounded-2xl border border-secondary/20 bg-secondary/5 px-4 py-3 text-sm leading-6 text-muted-foreground">
          <strong className="font-semibold text-foreground">
            Catatan Pendampingan Akademik:
          </strong>{" "}
          Edukasi keluarga dan checklist 5 pilar ini merupakan tindak lanjut
          pembelajaran kesehatan masyarakat pasca survei, bukan penegakan
          diagnosis klinis. Untuk evaluasi medis pertumbuhan balita, arahkan
          keluarga ke bidan atau tenaga kesehatan Puskesmas berstandar WHO.
        </div>

        {feedbackMessage ? (
          <div
            className="flex items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
            role="status"
          >
            <span>{feedbackMessage}</span>
            <button
              aria-label="Tutup pemberitahuan"
              className="rounded-lg p-1 text-teal-800 hover:bg-teal-100"
              onClick={() => setFeedbackMessage("")}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            role="alert"
          >
            <span>{errorMessage}</span>
            <button
              aria-label="Tutup pesan kesalahan"
              className="rounded-lg p-1 text-rose-700 hover:bg-rose-100"
              onClick={() => setErrorMessage("")}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        ) : null}

        <section
          aria-label="Ringkasan statistik pemberdayaan keluarga"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            description="Materi praktis untuk orang tua"
            icon={BookHeart}
            label="Panduan Keluarga"
            tone="primary"
            value={stats.totalGuides}
          />
          <StatCard
            description={
              currentUser.role === "dosen"
                ? "Keluarga dampingan mahasiswa bimbingan"
                : currentUser.role === "mahasiswa"
                  ? "Keluarga balita hasil survei Anda"
                  : "Seluruh rencana pendampingan tercatat"
            }
            icon={HeartHandshake}
            label="Rencana Pendampingan"
            tone="secondary"
            value={stats.totalPlans}
          />
          <StatCard
            description={`Rata-rata ${stats.averageFulfilledPillars}/5 pilar terpenuhi`}
            icon={ShieldCheck}
            label="Kepatuhan 5 Pilar"
            tone="tertiary"
            value={`${stats.averageCompliancePercent}%`}
          />
          <StatCard
            description={`${stats.inProgressCount} berjalan · ${stats.completedCount} selesai`}
            icon={ClipboardList}
            label="Pendampingan Aktif & Selesai"
            tone="primary"
            value={stats.inProgressCount + stats.completedCount}
          />
        </section>

        <div
          aria-label="Navigasi tab Family Empowerment"
          className="flex flex-wrap gap-2 border-b border-border pb-3"
          role="tablist"
        >
          <button
            aria-controls="panel-family-guides"
            aria-selected={activeTab === "guides"}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              activeTab === "guides"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-card text-neutral hover:bg-muted-background hover:text-foreground"
            }`}
            id="tab-family-guides"
            onClick={() => setActiveTab("guides")}
            role="tab"
            type="button"
          >
            <BookHeart aria-hidden="true" className="size-4" />
            Panduan Praktis Orang Tua
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                activeTab === "guides"
                  ? "bg-white/20 text-primary-foreground"
                  : "bg-muted-background text-foreground"
              }`}
            >
              {guides.length}
            </span>
          </button>

          <button
            aria-controls="panel-family-plans"
            aria-selected={activeTab === "plans"}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              activeTab === "plans"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-card text-neutral hover:bg-muted-background hover:text-foreground"
            }`}
            id="tab-family-plans"
            onClick={() => setActiveTab("plans")}
            role="tab"
            type="button"
          >
            <ClipboardList aria-hidden="true" className="size-4" />
            Rencana Pendampingan & Checklist Keluarga
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                activeTab === "plans"
                  ? "bg-white/20 text-primary-foreground"
                  : "bg-muted-background text-foreground"
              }`}
            >
              {plans.length}
            </span>
          </button>
        </div>

        {activeTab === "guides" ? (
          <section
            aria-labelledby="tab-family-guides"
            className="space-y-5"
            id="panel-family-guides"
            role="tabpanel"
          >
            <Card className="space-y-4">
              <div className="grid gap-3 md:grid-cols-[1fr_240px_auto] md:items-end">
                <div className="relative">
                  <Input
                    label="Cari Panduan Keluarga"
                    onChange={(event) => setGuideSearch(event.target.value)}
                    placeholder="Cari judul, sasaran usia balita, atau kata kunci langkah praktis..."
                    value={guideSearch}
                  />
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 bottom-3.5 size-4 text-muted-foreground"
                  />
                </div>

                <div className="grid gap-2">
                  <label
                    className="text-sm font-medium text-foreground"
                    htmlFor={guideCategoryFilterId}
                  >
                    Filter Kategori
                  </label>
                  <select
                    className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
                    id={guideCategoryFilterId}
                    onChange={(event) => {
                      const val = event.target.value;
                      setGuideCategoryFilter(
                        isFamilyGuideCategory(val) ? val : "",
                      );
                    }}
                    value={guideCategoryFilter}
                  >
                    <option value="">Semua Kategori ({guides.length})</option>
                    {familyGuideCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {familyGuideCategoryLabels[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                {guideSearch || guideCategoryFilter ? (
                  <Button
                    onClick={() => {
                      setGuideSearch("");
                      setGuideCategoryFilter("");
                    }}
                    variant="outline"
                  >
                    Reset Filter
                  </Button>
                ) : null}
              </div>
            </Card>

            {filteredGuides.length === 0 ? (
              <Card className="py-12 text-center">
                <BookHeart
                  aria-hidden="true"
                  className="mx-auto size-10 text-muted-foreground"
                />
                <h2 className="mt-3 font-heading text-lg font-bold text-foreground">
                  Panduan keluarga tidak ditemukan
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">
                  {guides.length === 0
                    ? "Belum ada panduan praktis orang tua yang tersimpan di sistem."
                    : "Tidak ada panduan yang cocok dengan kata kunci atau filter kategori saat ini."}
                </p>
                {canCreateGuide && guides.length === 0 ? (
                  <Button
                    className="mt-4"
                    onClick={() =>
                      setGuideModal((prev) => ({
                        kind: "create",
                        nonce: prev.nonce + 1,
                      }))
                    }
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    Tambah Panduan Pertama
                  </Button>
                ) : null}
              </Card>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {filteredGuides.map((guide) => (
                  <Card
                    className="flex flex-col justify-between space-y-4"
                    key={guide.id}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone={getGuideCategoryBadgeTone(guide.category)}>
                          {guide.categoryLabel}
                        </Badge>
                        <span className="text-xs font-medium text-muted-foreground">
                          Oleh {guide.creatorName}
                        </span>
                      </div>

                      <div>
                        <h2 className="font-heading text-lg font-bold text-foreground">
                          {guide.title}
                        </h2>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                          <Users aria-hidden="true" className="size-3.5" />
                          Sasaran: {guide.targetAudience}
                        </p>
                      </div>

                      <p className="text-sm leading-6 text-muted-foreground">
                        {guide.summary}
                      </p>

                      {guide.actionStepList.length > 0 ? (
                        <div className="rounded-2xl border border-border bg-muted-background/55 p-3.5">
                          <p className="text-xs font-semibold text-foreground">
                            Cuplikan langkah praktis (
                            {guide.actionStepList.length} poin):
                          </p>
                          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-foreground">
                            {guide.actionStepList
                              .slice(0, 2)
                              .map((step, index) => (
                                <li
                                  className="flex items-start gap-2"
                                  key={`${guide.id}-preview-${index}`}
                                >
                                  <CheckCircle2
                                    aria-hidden="true"
                                    className="mt-0.5 size-3.5 shrink-0 text-primary"
                                  />
                                  <span className="line-clamp-2">{step}</span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                      <Button
                        onClick={() => setViewingGuide(guide)}
                        size="sm"
                        variant="outline"
                      >
                        <Eye aria-hidden="true" className="size-4" />
                        Baca Langkah Lengkap
                      </Button>

                      {guide.canManage ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            aria-label={`Edit panduan ${guide.title}`}
                            onClick={() =>
                              setGuideModal((prev) => ({
                                kind: "edit",
                                guide,
                                nonce: prev.nonce + 1,
                              }))
                            }
                            size="sm"
                            variant="ghost"
                          >
                            <Pencil aria-hidden="true" className="size-4" />
                            Edit
                          </Button>
                          <Button
                            aria-label={`Hapus panduan ${guide.title}`}
                            className="text-rose-700 hover:bg-rose-50"
                            onClick={() => setGuideToDelete(guide)}
                            size="sm"
                            variant="ghost"
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                            Hapus
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section
            aria-labelledby="tab-family-plans"
            className="space-y-5"
            id="panel-family-plans"
            role="tabpanel"
          >
            {currentUser.role === "dosen" ? (
              <div className="rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm leading-6 text-foreground">
                <strong>Mode Pemantauan Dosen Pembimbing:</strong> Menampilkan
                rencana pendampingan keluarga yang disusun oleh mahasiswa
                bimbingan Anda secara baca-saja. Anda tetap dapat membuka
                pratinjau lembar edukasi keluarga.
              </div>
            ) : null}

            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading text-base font-bold text-foreground">
                    Ringkasan Progres 5 Pilar Keluarga Sehat
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Distribusi ketercapaian masing-masing pilar sehat pada{" "}
                    {stats.totalPlans} rencana pendampingan keluarga.
                  </p>
                </div>
                <Badge tone="primary">
                  Rata-rata {stats.averageFulfilledPillars}/5 pilar (
                  {stats.averageCompliancePercent}%)
                </Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {stats.pillarBreakdown.map((pillar) => (
                  <div
                    className="rounded-2xl border border-border bg-muted-background/45 p-3.5"
                    key={pillar.key}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        {pillar.shortLabel}
                      </p>
                      <span className="text-xs font-bold text-primary">
                        {pillar.percent}%
                      </span>
                    </div>
                    <div
                      aria-label={`${pillar.label}: ${pillar.fulfilledCount} dari ${pillar.totalPlans} keluarga`}
                      className="mt-2 h-2 w-full overflow-hidden rounded-full bg-border"
                      role="progressbar"
                      aria-valuemax={100}
                      aria-valuemin={0}
                      aria-valuenow={pillar.percent}
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pillar.percent}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {pillar.fulfilledCount}/{pillar.totalPlans} keluarga
                      terpenuhi
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="space-y-4">
              <div className="grid gap-3 md:grid-cols-[1fr_220px_auto] md:items-end">
                <div className="relative">
                  <Input
                    label="Cari Rencana Pendampingan"
                    onChange={(event) => setPlanSearch(event.target.value)}
                    placeholder="Cari kode anak (ANK-26-001), nama wali, mahasiswa, atau isi rencana..."
                    value={planSearch}
                  />
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 bottom-3.5 size-4 text-muted-foreground"
                  />
                </div>

                <div className="grid gap-2">
                  <label
                    className="text-sm font-medium text-foreground"
                    htmlFor={planStatusFilterId}
                  >
                    Filter Status
                  </label>
                  <select
                    className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
                    id={planStatusFilterId}
                    onChange={(event) => {
                      const val = event.target.value;
                      setPlanStatusFilter(
                        isEmpowermentPlanStatus(val) ? val : "",
                      );
                    }}
                    value={planStatusFilter}
                  >
                    <option value="">Semua Status ({plans.length})</option>
                    {empowermentPlanStatuses.map((st) => (
                      <option key={st} value={st}>
                        {empowermentPlanStatusLabels[st]}
                      </option>
                    ))}
                  </select>
                </div>

                {planSearch || planStatusFilter ? (
                  <Button
                    onClick={() => {
                      setPlanSearch("");
                      setPlanStatusFilter("");
                    }}
                    variant="outline"
                  >
                    Reset Filter
                  </Button>
                ) : null}
              </div>
            </Card>

            {filteredPlans.length === 0 ? (
              <Card className="py-12 text-center">
                <HeartHandshake
                  aria-hidden="true"
                  className="mx-auto size-10 text-muted-foreground"
                />
                <h2 className="mt-3 font-heading text-lg font-bold text-foreground">
                  Belum ada rencana pendampingan keluarga
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">
                  {plans.length === 0
                    ? currentUser.role === "dosen"
                      ? "Mahasiswa bimbingan Anda belum mencatat rencana pendampingan keluarga."
                      : "Mulai catat rencana pendampingan dan checklist 5 pilar sehat untuk keluarga balita hasil skrining Anda."
                    : "Tidak ada rencana pendampingan yang sesuai dengan pencarian atau filter status saat ini."}
                </p>
                {canCreatePlan && plans.length === 0 ? (
                  <Button
                    className="mt-4"
                    onClick={() =>
                      setPlanModal((prev) => ({
                        kind: "create",
                        nonce: prev.nonce + 1,
                      }))
                    }
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    Buat Rencana Pendampingan Pertama
                  </Button>
                ) : null}
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredPlans.map((plan) => (
                  <Card className="space-y-4" key={plan.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="primary">{plan.childCode}</Badge>
                          <Badge tone={getPlanStatusTone(plan.status)}>
                            {plan.statusLabel}
                          </Badge>
                          <Badge
                            tone={
                              plan.fulfilledPillars >= 4
                                ? "success"
                                : plan.fulfilledPillars >= 2
                                  ? "secondary"
                                  : "neutral"
                            }
                          >
                            {plan.complianceLabel}
                          </Badge>
                        </div>
                        <h3 className="font-heading text-lg font-bold text-foreground">
                          {plan.childName} · Wali: {plan.guardianName}
                        </h3>
                        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>Mahasiswa: {plan.studentName}</span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock
                              aria-hidden="true"
                              className="size-3.5 text-primary"
                            />
                            Kunjungan berikutnya:{" "}
                            <strong className="font-semibold text-foreground">
                              {formatFollowUpDate(plan.followUpDate)}
                            </strong>
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          onClick={() =>
                            setPrintModal((prev) => ({
                              plan,
                              nonce: prev.nonce + 1,
                            }))
                          }
                          size="sm"
                          variant="outline"
                        >
                          <Printer aria-hidden="true" className="size-4" />
                          Cetak Lembar Edukasi
                        </Button>

                        {plan.canManage ? (
                          <>
                            <Button
                              onClick={() =>
                                setPlanModal((prev) => ({
                                  kind: "edit",
                                  plan,
                                  nonce: prev.nonce + 1,
                                }))
                              }
                              size="sm"
                              variant="ghost"
                            >
                              <Pencil aria-hidden="true" className="size-4" />
                              Edit
                            </Button>
                            <Button
                              className="text-rose-700 hover:bg-rose-50"
                              onClick={() => setPlanToDelete(plan)}
                              size="sm"
                              variant="ghost"
                            >
                              <Trash2 aria-hidden="true" className="size-4" />
                              Hapus
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <div
                      aria-label={`Checklist 5 pilar untuk ${plan.childCode}`}
                      className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5"
                    >
                      {familyPillarDefinitions.map((pillar) => {
                        const fulfilled = plan[pillar.key];
                        return (
                          <div
                            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                              fulfilled
                                ? "border-primary/30 bg-primary/5 text-foreground"
                                : "border-border bg-muted-background/50 text-muted-foreground"
                            }`}
                            key={pillar.key}
                          >
                            {fulfilled ? (
                              <CheckCircle2
                                aria-hidden="true"
                                className="size-4 shrink-0 text-primary"
                              />
                            ) : (
                              <Circle
                                aria-hidden="true"
                                className="size-4 shrink-0 text-neutral"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {pillar.shortLabel}
                              </p>
                              <p className="text-[11px]">
                                {fulfilled ? "Terpenuhi" : "Perlu edukasi"}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-border bg-muted-background/45 p-3.5">
                        <p className="text-xs font-semibold text-muted-foreground">
                          Rencana Tindak Lanjut & Edukasi Keluarga
                        </p>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-foreground">
                          {plan.actionPlan}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-border bg-muted-background/45 p-3.5">
                        <p className="text-xs font-semibold text-muted-foreground">
                          Kesepakatan & Komitmen Keluarga
                        </p>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-foreground">
                          {plan.familyCommitment}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      <GuideDetailModal
        guide={viewingGuide}
        onClose={() => setViewingGuide(null)}
        onEdit={(guide) =>
          setGuideModal((prev) => ({
            kind: "edit",
            guide,
            nonce: prev.nonce + 1,
          }))
        }
      />

      {guideModal.kind !== "closed" ? (
        <GuideFormModal
          initialGuide={
            guideModal.kind === "edit" ? guideModal.guide : undefined
          }
          key={`guide-modal-${guideModal.nonce}`}
          onClose={() =>
            setGuideModal((prev) => ({ kind: "closed", nonce: prev.nonce }))
          }
          onSaved={(savedGuide, message, isNew) => {
            setGuides((prev) =>
              isNew
                ? [savedGuide, ...prev]
                : prev.map((item) =>
                    item.id === savedGuide.id ? savedGuide : item,
                  ),
            );
            setFeedbackMessage(message);
            setErrorMessage("");
            setGuideModal((prev) => ({ kind: "closed", nonce: prev.nonce }));
            router.refresh();
          }}
          open
        />
      ) : null}

      {planModal.kind !== "closed" ? (
        <PlanFormModal
          initialPlan={planModal.kind === "edit" ? planModal.plan : undefined}
          key={`plan-modal-${planModal.nonce}`}
          onClose={() =>
            setPlanModal((prev) => ({ kind: "closed", nonce: prev.nonce }))
          }
          onSaved={(savedPlan, message, isNew) => {
            setPlans((prev) =>
              isNew
                ? [savedPlan, ...prev]
                : prev.map((item) =>
                    item.id === savedPlan.id ? savedPlan : item,
                  ),
            );
            setFeedbackMessage(message);
            setErrorMessage("");
            setPlanModal((prev) => ({ kind: "closed", nonce: prev.nonce }));
            router.refresh();
          }}
          open
          selectableChildren={selectableChildren}
        />
      ) : null}

      <Modal
        description="Tindakan ini akan menghapus panduan keluarga secara permanen dari database MySQL."
        onClose={() => {
          if (!isDeletingGuide) setGuideToDelete(null);
        }}
        open={Boolean(guideToDelete)}
        title="Hapus Panduan Keluarga?"
      >
        {guideToDelete ? (
          <div className="space-y-4">
            <p className="text-sm leading-6 text-foreground">
              Apakah Anda yakin ingin menghapus panduan{" "}
              <strong>&quot;{guideToDelete.title}&quot;</strong>?
            </p>
            <div className="flex flex-wrap justify-end gap-2.5">
              <Button
                disabled={isDeletingGuide}
                onClick={() => setGuideToDelete(null)}
                variant="outline"
              >
                Batal
              </Button>
              <Button
                className="bg-rose-700 text-white hover:bg-rose-800"
                disabled={isDeletingGuide}
                onClick={handleConfirmDeleteGuide}
              >
                {isDeletingGuide ? (
                  <>
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 aria-hidden="true" className="size-4" />
                    Ya, Hapus Panduan
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        description="Rencana pendampingan keluarga yang dihapus tidak dapat dikembalikan."
        onClose={() => {
          if (!isDeletingPlan) setPlanToDelete(null);
        }}
        open={Boolean(planToDelete)}
        title="Hapus Rencana Pendampingan?"
      >
        {planToDelete ? (
          <div className="space-y-4">
            <p className="text-sm leading-6 text-foreground">
              Apakah Anda yakin ingin menghapus rencana pendampingan untuk{" "}
              <strong>
                {planToDelete.childCode} ({planToDelete.guardianName})
              </strong>
              ?
            </p>
            <div className="flex flex-wrap justify-end gap-2.5">
              <Button
                disabled={isDeletingPlan}
                onClick={() => setPlanToDelete(null)}
                variant="outline"
              >
                Batal
              </Button>
              <Button
                className="bg-rose-700 text-white hover:bg-rose-800"
                disabled={isDeletingPlan}
                onClick={handleConfirmDeletePlan}
              >
                {isDeletingPlan ? (
                  <>
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 aria-hidden="true" className="size-4" />
                    Ya, Hapus Rencana
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {printModal.plan ? (
        <FamilyPrintSheetModal
          guides={guides}
          key={`print-modal-${printModal.nonce}`}
          onClose={() => setPrintModal((prev) => ({ plan: null, nonce: prev.nonce }))}
          plan={printModal.plan}
        />
      ) : null}
    </>
  );
}
