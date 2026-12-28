"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileEdit,
  Globe,
  ListChecks,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  addAssessmentQuestionAction,
  createAssessmentAction,
  deleteAssessmentAction,
  deleteAssessmentQuestionAction,
  loadManagedAssessmentQuestionsAction,
  setAssessmentStatusAction,
  updateAssessmentAction,
  updateAssessmentQuestionAction,
} from "@/app/assessment-management/actions";
import { AssessmentFormModal } from "@/components/assessment/assessment-form-modal";
import { EvaluationRecapPanel } from "@/components/assessment/evaluation-recap-panel";
import { QuestionFormModal } from "@/components/assessment/question-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import {
  assessmentCategories,
  assessmentCategoryLabels,
  assessmentOptionKeys,
  assessmentStatusLabels,
  isAssessmentCategory,
  isAssessmentStatus,
  type AssessmentAttemptSummaryView,
  type AssessmentCategory,
  type AssessmentStatus,
  type AssessmentSummaryView,
  type EvaluationOverviewStats,
  type ManagedQuestionView,
} from "@/types/assessment";

type AssessmentManagerWorkspaceProps = {
  initialAssessments: AssessmentSummaryView[];
  initialAttempts?: AssessmentAttemptSummaryView[];
  initialStats?: EvaluationOverviewStats;
  mode: "dosen" | "admin";
};

type QuizModalState =
  | { kind: "closed"; nonce: number }
  | { kind: "create"; nonce: number }
  | { kind: "edit"; assessment: AssessmentSummaryView; nonce: number };

type QuestionModalState =
  | { kind: "closed"; nonce: number }
  | { kind: "create"; assessmentId: string; nonce: number }
  | {
      kind: "edit";
      assessmentId: string;
      question: ManagedQuestionView;
      nonce: number;
    };

const EMPTY_ATTEMPTS: AssessmentAttemptSummaryView[] = [];
const EMPTY_STATS: EvaluationOverviewStats = {
  totalAttempts: 0,
  uniqueStudents: 0,
  averageScore: 0,
  passRate: 0,
  passedCount: 0,
};

export function AssessmentManagerWorkspace({
  initialAssessments,
  initialAttempts = EMPTY_ATTEMPTS,
  initialStats = EMPTY_STATS,
  mode,
}: AssessmentManagerWorkspaceProps) {
  const router = useRouter();

  const [prevInitialAssessments, setPrevInitialAssessments] =
    useState(initialAssessments);
  const [assessments, setAssessments] =
    useState<AssessmentSummaryView[]>(initialAssessments);

  if (prevInitialAssessments !== initialAssessments) {
    setPrevInitialAssessments(initialAssessments);
    setAssessments(initialAssessments);
  }

  const [activeTab, setActiveTab] = useState<"manage" | "recap">("manage");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"" | AssessmentCategory>(
    "",
  );
  const [statusFilter, setStatusFilter] = useState<"" | AssessmentStatus>("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [quizModal, setQuizModal] = useState<QuizModalState>({
    kind: "closed",
    nonce: 0,
  });
  const [questionModal, setQuestionModal] = useState<QuestionModalState>({
    kind: "closed",
    nonce: 0,
  });

  const [selectedQuizForQuestions, setSelectedQuizForQuestions] =
    useState<AssessmentSummaryView | null>(null);
  const [managedQuestions, setManagedQuestions] = useState<
    ManagedQuestionView[]
  >([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(
    null,
  );
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);

  const [quizToDelete, setQuizToDelete] =
    useState<AssessmentSummaryView | null>(null);
  const [isDeletingQuiz, setIsDeletingQuiz] = useState(false);
  const [deleteQuizError, setDeleteQuizError] = useState("");

  const filteredAssessments = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase("id-ID");
    return assessments.filter((quiz) => {
      if (categoryFilter && quiz.category !== categoryFilter) return false;
      if (statusFilter && quiz.status !== statusFilter) return false;
      if (!normalized) return true;
      return [
        quiz.title,
        quiz.description,
        quiz.creatorName,
        assessmentCategoryLabels[quiz.category],
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID")
        .includes(normalized);
    });
  }, [assessments, categoryFilter, search, statusFilter]);

  const publishedCount = assessments.filter(
    (item) => item.status === "published",
  ).length;
  const draftCount = assessments.filter(
    (item) => item.status === "draft",
  ).length;
  const totalQuestionBank = assessments.reduce(
    (acc, item) => acc + item.questionCount,
    0,
  );

  async function handleOpenQuestionPanel(quiz: AssessmentSummaryView) {
    setErrorMessage("");
    setSelectedQuizForQuestions(quiz);
    setManagedQuestions([]);
    setIsLoadingQuestions(true);

    try {
      const result = await loadManagedAssessmentQuestionsAction({
        assessmentId: quiz.id,
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        setSelectedQuizForQuestions(null);
        return;
      }
      setSelectedQuizForQuestions(result.assessment);
      setManagedQuestions(result.questions);
    } finally {
      setIsLoadingQuestions(false);
    }
  }

  async function handleToggleStatus(quiz: AssessmentSummaryView) {
    if (togglingStatusId) return;
    setErrorMessage("");
    setFeedbackMessage("");
    setTogglingStatusId(quiz.id);

    const targetStatus: AssessmentStatus =
      quiz.status === "published" ? "draft" : "published";

    try {
      const result = await setAssessmentStatusAction({
        assessmentId: quiz.id,
        status: targetStatus,
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setAssessments((current) =>
        current.map((item) =>
          item.id === result.assessment.id ? result.assessment : item,
        ),
      );
      if (selectedQuizForQuestions?.id === result.assessment.id) {
        setSelectedQuizForQuestions(result.assessment);
      }
      setFeedbackMessage(result.message);
      router.refresh();
    } finally {
      setTogglingStatusId(null);
    }
  }

  async function handleConfirmDeleteQuiz() {
    if (!quizToDelete || isDeletingQuiz) return;
    setDeleteQuizError("");
    setIsDeletingQuiz(true);

    try {
      const result = await deleteAssessmentAction({
        assessmentId: quizToDelete.id,
      });
      if (!result.ok) {
        setDeleteQuizError(result.message);
        setIsDeletingQuiz(false);
        return;
      }
      setAssessments((current) =>
        current.filter((item) => item.id !== result.deletedAssessmentId),
      );
      if (selectedQuizForQuestions?.id === result.deletedAssessmentId) {
        setSelectedQuizForQuestions(null);
        setManagedQuestions([]);
      }
      setQuizToDelete(null);
      setIsDeletingQuiz(false);
      setFeedbackMessage(result.message);
      router.refresh();
    } catch {
      setDeleteQuizError(
        "Terjadi kendala saat menghapus kuis evaluasi. Silakan coba kembali.",
      );
      setIsDeletingQuiz(false);
    }
  }

  async function handleDeleteQuestion(questionId: string) {
    if (!selectedQuizForQuestions || deletingQuestionId) return;
    setDeletingQuestionId(questionId);
    setErrorMessage("");

    try {
      const result = await deleteAssessmentQuestionAction({
        assessmentId: selectedQuizForQuestions.id,
        questionId,
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setSelectedQuizForQuestions(result.assessment);
      setManagedQuestions(result.questions);
      setAssessments((current) =>
        current.map((item) =>
          item.id === result.assessment.id ? result.assessment : item,
        ),
      );
      setFeedbackMessage(result.message);
      router.refresh();
    } finally {
      setDeletingQuestionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        action={
          activeTab === "manage" ? (
            <Button
              onClick={() =>
                setQuizModal((prev) => ({
                  kind: "create",
                  nonce: prev.nonce + 1,
                }))
              }
            >
              <Plus aria-hidden="true" className="size-4" />
              Tambah Kuis Evaluasi
            </Button>
          ) : undefined
        }
        description={
          mode === "admin"
            ? "Kelola seluruh bank kuis evaluasi pengetahuan stunting beserta rekapitulasi nilai pengerjaan mahasiswa secara terpusat."
            : "Susun kuis pilihan ganda, kelola butir soal dan pembahasan, serta atur status publikasi evaluasi pembelajaran Anda."
        }
        eyebrow="Evaluasi Pembelajaran"
        title={
          mode === "admin" ? "Learning Assessment" : "Assessment Management"
        }
      />

      {mode === "admin" ? (
        <div
          aria-label="Navigasi modul evaluasi admin"
          className="flex flex-wrap gap-2 border-b border-border pb-3"
          role="tablist"
        >
          <Button
            aria-selected={activeTab === "manage"}
            onClick={() => setActiveTab("manage")}
            role="tab"
            size="sm"
            variant={activeTab === "manage" ? "primary" : "outline"}
          >
            <ListChecks aria-hidden="true" className="size-4" />
            Kelola Kuis & Soal ({assessments.length})
          </Button>
          <Button
            aria-selected={activeTab === "recap"}
            onClick={() => setActiveTab("recap")}
            role="tab"
            size="sm"
            variant={activeTab === "recap" ? "primary" : "outline"}
          >
            <BarChart3 aria-hidden="true" className="size-4" />
            Rekap Nilai Mahasiswa ({initialAttempts.length})
          </Button>
        </div>
      ) : null}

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

      {errorMessage ? (
        <div
          aria-live="assertive"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          role="alert"
        >
          <span>{errorMessage}</span>
          <button
            aria-label="Tutup pesan kesalahan"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-rose-800 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-primary"
            onClick={() => setErrorMessage("")}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      {mode === "admin" && activeTab === "recap" ? (
        <EvaluationRecapPanel
          attempts={initialAttempts}
          scopeDescription="Menampilkan seluruh riwayat pengerjaan evaluasi mahasiswa yang tersimpan pada basis data MySQL."
          stats={initialStats}
        />
      ) : (
        <>
          <section
            aria-label="Ringkasan kuis evaluasi"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              description="Kuis dalam cakupan pengelolaan Anda"
              icon={ClipboardCheck}
              label="Total Kuis"
              tone="primary"
              value={assessments.length}
            />
            <StatCard
              description="Dapat dikerjakan mahasiswa"
              icon={Globe}
              label="Kuis Terbit"
              tone="tertiary"
              value={publishedCount}
            />
            <StatCard
              description="Masih disusun sebelum terbit"
              icon={FileEdit}
              label="Kuis Draf"
              tone="secondary"
              value={draftCount}
            />
            <StatCard
              description="Total soal pilihan ganda terdaftar"
              icon={BookOpenCheck}
              label="Bank Soal"
              tone="primary"
              value={totalQuestionBank}
            />
          </section>

          <Card className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_210px_190px]">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-neutral"
                />
                <Input
                  aria-label="Cari judul kuis evaluasi"
                  className="pl-10 pr-9"
                  onChange={(event) => setSearch(event.currentTarget.value)}
                  placeholder="Cari judul atau deskripsi kuis..."
                  value={search}
                />
                {search ? (
                  <button
                    aria-label="Bersihkan kata kunci"
                    className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-lg text-neutral hover:bg-muted-background focus-visible:outline-2 focus-visible:outline-primary"
                    onClick={() => setSearch("")}
                    type="button"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                ) : null}
              </div>

              <div>
                <label className="sr-only" htmlFor="manage-category-filter">
                  Filter kategori evaluasi
                </label>
                <select
                  className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
                  id="manage-category-filter"
                  onChange={(event) => {
                    const nextVal = event.currentTarget.value;
                    setCategoryFilter(
                      isAssessmentCategory(nextVal) ? nextVal : "",
                    );
                  }}
                  value={categoryFilter}
                >
                  <option value="">Semua kategori</option>
                  {assessmentCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {assessmentCategoryLabels[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="sr-only" htmlFor="manage-status-filter">
                  Filter status evaluasi
                </label>
                <select
                  className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
                  id="manage-status-filter"
                  onChange={(event) => {
                    const nextVal = event.currentTarget.value;
                    setStatusFilter(isAssessmentStatus(nextVal) ? nextVal : "");
                  }}
                  value={statusFilter}
                >
                  <option value="">Semua status</option>
                  <option value="published">Terbit</option>
                  <option value="draft">Draf</option>
                </select>
              </div>
            </div>

            {filteredAssessments.length > 0 ? (
              <div className="grid gap-4">
                {filteredAssessments.map((quiz) => {
                  const isSelected = selectedQuizForQuestions?.id === quiz.id;
                  const isTogglingThis = togglingStatusId === quiz.id;

                  return (
                    <article
                      className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
                        isSelected
                          ? "border-primary/45 bg-primary/5"
                          : "border-border bg-card"
                      }`}
                      key={quiz.id}
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="primary">
                              {assessmentCategoryLabels[quiz.category]}
                            </Badge>
                            <Badge
                              tone={
                                quiz.status === "published"
                                  ? "success"
                                  : "neutral"
                              }
                            >
                              {assessmentStatusLabels[quiz.status]}
                            </Badge>
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock3 aria-hidden="true" className="size-3.5" />
                              {quiz.durationMinutes} menit
                            </span>
                            <span className="text-xs text-muted-foreground">
                              · KKM {quiz.passingScore}
                            </span>
                          </div>

                          <h3 className="font-heading text-lg font-bold text-foreground">
                            {quiz.title}
                          </h3>
                          <p className="text-sm leading-6 text-muted-foreground">
                            {quiz.description}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Pengampu:{" "}
                            <span className="font-semibold text-foreground">
                              {quiz.creatorName}
                            </span>{" "}
                            ·{" "}
                            <span className="font-semibold text-foreground">
                              {quiz.questionCount} soal
                            </span>{" "}
                            · {quiz.attemptCount} pengerjaan mahasiswa
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                          <Button
                            onClick={() =>
                              isSelected
                                ? setSelectedQuizForQuestions(null)
                                : void handleOpenQuestionPanel(quiz)
                            }
                            size="sm"
                            variant={isSelected ? "primary" : "outline"}
                          >
                            <ListChecks aria-hidden="true" className="size-4" />
                            {isSelected
                              ? "Tutup Panel Soal"
                              : `Kelola Soal (${quiz.questionCount})`}
                          </Button>

                          <Button
                            disabled={
                              Boolean(togglingStatusId) ||
                              (quiz.status === "draft" &&
                                quiz.questionCount < 1)
                            }
                            onClick={() => void handleToggleStatus(quiz)}
                            size="sm"
                            title={
                              quiz.status === "draft" && quiz.questionCount < 1
                                ? "Tambahkan minimal 1 soal sebelum menerbitkan kuis"
                                : undefined
                            }
                            variant="outline"
                          >
                            {isTogglingThis ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-4 animate-spin"
                              />
                            ) : (
                              <Globe aria-hidden="true" className="size-4" />
                            )}
                            {quiz.status === "published"
                              ? "Jadikan Draf"
                              : "Terbitkan"}
                          </Button>

                          <Button
                            onClick={() =>
                              setQuizModal((prev) => ({
                                kind: "edit",
                                assessment: quiz,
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
                            className="border-rose-200 text-rose-700 hover:bg-rose-50"
                            onClick={() => {
                              setDeleteQuizError("");
                              setQuizToDelete(quiz);
                            }}
                            size="sm"
                            variant="outline"
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                            Hapus
                          </Button>
                        </div>
                      </div>

                      {isSelected ? (
                        <section
                          aria-label={`Daftar soal untuk ${quiz.title}`}
                          className="mt-5 space-y-4 border-t border-border pt-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h4 className="font-heading text-base font-bold text-foreground">
                                Butir Soal Pilihan Ganda (
                                {managedQuestions.length})
                              </h4>
                              <p className="text-xs text-muted-foreground">
                                Kunci jawaban dan pembahasan di bawah ini tidak
                                pernah dikirim ke browser mahasiswa sebelum kuis
                                dikumpulkan.
                              </p>
                            </div>
                            <Button
                              onClick={() =>
                                setQuestionModal((prev) => ({
                                  kind: "create",
                                  assessmentId: quiz.id,
                                  nonce: prev.nonce + 1,
                                }))
                              }
                              size="sm"
                            >
                              <Plus aria-hidden="true" className="size-4" />
                              Tambah Soal
                            </Button>
                          </div>

                          {isLoadingQuestions ? (
                            <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-card py-10 text-sm text-muted-foreground">
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-5 animate-spin text-primary"
                              />
                              Memuat daftar soal evaluasi...
                            </div>
                          ) : managedQuestions.length > 0 ? (
                            <div className="space-y-3">
                              {managedQuestions.map((question) => {
                                const optionTextByKey = {
                                  A: question.optionA,
                                  B: question.optionB,
                                  C: question.optionC,
                                  D: question.optionD,
                                } as const;

                                return (
                                  <div
                                    className="space-y-3 rounded-xl border border-border bg-card p-4"
                                    key={question.id}
                                  >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                      <p className="text-sm font-semibold leading-6 text-foreground">
                                        <span className="mr-1.5 text-primary">
                                          Soal {question.orderIndex}.
                                        </span>
                                        {question.questionText}
                                      </p>
                                      <div className="flex shrink-0 items-center gap-2">
                                        <Button
                                          onClick={() =>
                                            setQuestionModal((prev) => ({
                                              kind: "edit",
                                              assessmentId: quiz.id,
                                              question,
                                              nonce: prev.nonce + 1,
                                            }))
                                          }
                                          size="sm"
                                          variant="outline"
                                        >
                                          <Pencil
                                            aria-hidden="true"
                                            className="size-3.5"
                                          />
                                          Edit Soal
                                        </Button>
                                        <Button
                                          className="border-rose-200 text-rose-700 hover:bg-rose-50"
                                          disabled={Boolean(deletingQuestionId)}
                                          onClick={() =>
                                            void handleDeleteQuestion(
                                              question.id,
                                            )
                                          }
                                          size="sm"
                                          variant="outline"
                                        >
                                          {deletingQuestionId ===
                                          question.id ? (
                                            <LoaderCircle
                                              aria-hidden="true"
                                              className="size-3.5 animate-spin"
                                            />
                                          ) : (
                                            <Trash2
                                              aria-hidden="true"
                                              className="size-3.5"
                                            />
                                          )}
                                          Hapus
                                        </Button>
                                      </div>
                                    </div>

                                    <div className="grid gap-2 sm:grid-cols-2">
                                      {assessmentOptionKeys.map((key) => {
                                        const isCorrect =
                                          question.correctOption === key;
                                        return (
                                          <div
                                            className={`rounded-xl border px-3 py-2 text-xs leading-5 ${
                                              isCorrect
                                                ? "border-emerald-300 bg-emerald-50/80 font-medium text-emerald-950"
                                                : "border-border bg-muted-background/40 text-muted-foreground"
                                            }`}
                                            key={key}
                                          >
                                            <span className="font-bold">
                                              {key}.
                                            </span>{" "}
                                            {optionTextByKey[key]}
                                            {isCorrect ? (
                                              <span className="ml-1.5 font-bold text-emerald-800">
                                                (Kunci)
                                              </span>
                                            ) : null}
                                          </div>
                                        );
                                      })}
                                    </div>

                                    <p className="rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-xs leading-5 text-foreground">
                                      <strong className="text-primary">
                                        Pembahasan:
                                      </strong>{" "}
                                      {question.explanation}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
                              <p className="text-sm font-semibold text-foreground">
                                Belum ada soal pada kuis ini
                              </p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                Tambahkan minimal 1 soal pilihan ganda agar kuis
                                dapat diterbitkan untuk mahasiswa.
                              </p>
                            </div>
                          )}
                        </section>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border px-5 py-12 text-center">
                <ClipboardCheck
                  aria-hidden="true"
                  className="mx-auto size-9 text-neutral"
                />
                <h3 className="mt-3 font-heading text-base font-bold text-foreground">
                  {assessments.length === 0
                    ? "Belum ada kuis evaluasi"
                    : "Kuis evaluasi tidak ditemukan"}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {assessments.length === 0
                    ? "Klik tombol Tambah Kuis Evaluasi di kanan atas untuk membuat kuis pertama."
                    : "Coba ubah kata kunci pencarian atau filter kategori dan status."}
                </p>
                {search || categoryFilter || statusFilter ? (
                  <Button
                    className="mt-4"
                    onClick={() => {
                      setSearch("");
                      setCategoryFilter("");
                      setStatusFilter("");
                    }}
                    size="sm"
                    variant="outline"
                  >
                    Reset Filter
                  </Button>
                ) : null}
              </div>
            )}
          </Card>
        </>
      )}

      {quizModal.kind !== "closed" ? (
        <AssessmentFormModal
          assessment={quizModal.kind === "edit" ? quizModal.assessment : null}
          key={`quiz-modal-${quizModal.nonce}`}
          mode={quizModal.kind === "edit" ? "edit" : "create"}
          onClose={() =>
            setQuizModal((prev) => ({
              kind: "closed",
              nonce: prev.nonce + 1,
            }))
          }
          onSubmit={async (values) => {
            if (quizModal.kind === "edit") {
              const result = await updateAssessmentAction({
                assessmentId: quizModal.assessment.id,
                ...values,
              });
              if (!result.ok) {
                throw new Error(result.message);
              }
              setAssessments((current) =>
                current.map((item) =>
                  item.id === result.assessment.id ? result.assessment : item,
                ),
              );
              if (selectedQuizForQuestions?.id === result.assessment.id) {
                setSelectedQuizForQuestions(result.assessment);
              }
              setFeedbackMessage(result.message);
            } else {
              const result = await createAssessmentAction(values);
              if (!result.ok) {
                throw new Error(result.message);
              }
              setAssessments((current) => [result.assessment, ...current]);
              setSelectedQuizForQuestions(result.assessment);
              setManagedQuestions([]);
              setFeedbackMessage(result.message);
            }
            setQuizModal((prev) => ({
              kind: "closed",
              nonce: prev.nonce + 1,
            }));
            router.refresh();
          }}
          open
        />
      ) : null}

      {questionModal.kind !== "closed" ? (
        <QuestionFormModal
          key={`question-modal-${questionModal.nonce}`}
          mode={questionModal.kind === "edit" ? "edit" : "create"}
          onClose={() =>
            setQuestionModal((prev) => ({
              kind: "closed",
              nonce: prev.nonce + 1,
            }))
          }
          onSubmit={async (values) => {
            if (questionModal.kind === "edit") {
              const result = await updateAssessmentQuestionAction({
                assessmentId: questionModal.assessmentId,
                questionId: questionModal.question.id,
                ...values,
              });
              if (!result.ok) {
                throw new Error(result.message);
              }
              setSelectedQuizForQuestions(result.assessment);
              setManagedQuestions(result.questions);
              setAssessments((current) =>
                current.map((item) =>
                  item.id === result.assessment.id ? result.assessment : item,
                ),
              );
              setFeedbackMessage(result.message);
            } else {
              const result = await addAssessmentQuestionAction({
                assessmentId: questionModal.assessmentId,
                ...values,
              });
              if (!result.ok) {
                throw new Error(result.message);
              }
              setSelectedQuizForQuestions(result.assessment);
              setManagedQuestions(result.questions);
              setAssessments((current) =>
                current.map((item) =>
                  item.id === result.assessment.id ? result.assessment : item,
                ),
              );
              setFeedbackMessage(result.message);
            }
            setQuestionModal((prev) => ({
              kind: "closed",
              nonce: prev.nonce + 1,
            }));
            router.refresh();
          }}
          open
          question={
            questionModal.kind === "edit" ? questionModal.question : null
          }
        />
      ) : null}

      <Modal
        description="Menghapus kuis ini juga akan menghapus seluruh soal dan riwayat nilai mahasiswa pada kuis tersebut secara permanen."
        onClose={() => {
          if (!isDeletingQuiz) {
            setQuizToDelete(null);
            setDeleteQuizError("");
          }
        }}
        open={Boolean(quizToDelete)}
        title="Hapus kuis evaluasi?"
      >
        <div className="space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">
            Anda akan menghapus kuis{" "}
            <span className="font-semibold text-foreground">
              {quizToDelete?.title}
            </span>
            . Tindakan ini tidak dapat dibatalkan.
          </p>

          {deleteQuizError ? (
            <p
              aria-live="assertive"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
              role="alert"
            >
              {deleteQuizError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              disabled={isDeletingQuiz}
              onClick={() => {
                setQuizToDelete(null);
                setDeleteQuizError("");
              }}
              type="button"
              variant="outline"
            >
              Batal
            </Button>
            <Button
              className="bg-rose-700 text-white hover:bg-rose-800"
              disabled={isDeletingQuiz}
              onClick={() => void handleConfirmDeleteQuiz()}
              type="button"
            >
              {isDeletingQuiz ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                  Menghapus...
                </>
              ) : (
                "Hapus Kuis Evaluasi"
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
