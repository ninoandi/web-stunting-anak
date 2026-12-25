"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock3,
  History,
  LoaderCircle,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import {
  getMyAttemptDetailAction,
  submitAssessmentAttemptAction,
} from "@/app/my-assessment/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import {
  assessmentCategoryLabels,
  assessmentOptionKeys,
  type AssessmentAttemptDetailView,
  type AssessmentAttemptSummaryView,
  type AssessmentOptionKey,
  type AssessmentSummaryView,
  type StudentQuizQuestionView,
} from "@/types/assessment";

type StudentQuizRunnerProps = {
  assessment: AssessmentSummaryView;
  initialAttemptResult: AssessmentAttemptDetailView | null;
  myAttempts: AssessmentAttemptSummaryView[];
  questions: StudentQuizQuestionView[];
};

function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function StudentQuizRunner({
  assessment,
  initialAttemptResult,
  myAttempts: initialAttempts,
  questions,
}: StudentQuizRunnerProps) {
  const router = useRouter();

  const [activeResult, setActiveResult] =
    useState<AssessmentAttemptDetailView | null>(initialAttemptResult);
  const [attemptHistory, setAttemptHistory] =
    useState<AssessmentAttemptSummaryView[]>(initialAttempts);
  const [answers, setAnswers] = useState<
    Partial<Record<string, AssessmentOptionKey>>
  >({});
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingPastAttempt, setIsLoadingPastAttempt] = useState<
    string | null
  >(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [resultBanner, setResultBanner] = useState("");

  const totalQuestions = questions.length;
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const progressPercent =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const allAnswered = answeredCount === totalQuestions && totalQuestions > 0;

  function selectOption(questionId: string, option: AssessmentOptionKey) {
    setAnswers((current) => ({
      ...current,
      [questionId]: option,
    }));
    if (errorMessage) {
      setErrorMessage("");
    }
  }

  function jumpToQuestion(orderIndex: number) {
    const el = document.getElementById(`quiz-question-${orderIndex}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function handleOpenSubmitConfirm() {
    setErrorMessage("");
    if (!allAnswered) {
      const firstMissing = questions.find((q) => !answers[q.id]);
      setErrorMessage(
        `Masih ada ${totalQuestions - answeredCount} soal yang belum dijawab. Lengkapi seluruh jawaban sebelum mengumpulkan evaluasi.`,
      );
      if (firstMissing) {
        jumpToQuestion(firstMissing.orderIndex);
      }
      return;
    }
    setIsConfirmOpen(true);
  }

  async function handleConfirmSubmit() {
    if (isSubmitting || !allAnswered) return;
    setErrorMessage("");
    setIsSubmitting(true);

    const completeAnswers: Record<string, string> = {};
    for (const q of questions) {
      const chosen = answers[q.id];
      if (chosen) {
        completeAnswers[q.id] = chosen;
      }
    }

    try {
      const response = await submitAssessmentAttemptAction({
        assessmentId: assessment.id,
        answers: completeAnswers,
      });
      if (!response.ok) {
        setErrorMessage(response.message);
        setIsConfirmOpen(false);
        setIsSubmitting(false);
        return;
      }

      setIsConfirmOpen(false);
      setIsSubmitting(false);
      setActiveResult(response.result);
      setResultBanner(response.message);
      setAttemptHistory((current) => [response.result, ...current]);
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    } catch {
      setIsConfirmOpen(false);
      setIsSubmitting(false);
      setErrorMessage(
        "Terjadi gangguan saat mengirim jawaban ke server. Silakan coba kembali.",
      );
    }
  }

  async function handleInspectAttempt(attemptId: string) {
    if (isLoadingPastAttempt) return;
    setErrorMessage("");
    setIsLoadingPastAttempt(attemptId);

    try {
      const response = await getMyAttemptDetailAction({ attemptId });
      if (!response.ok) {
        setErrorMessage(response.message);
        return;
      }
      setResultBanner("");
      setActiveResult(response.result);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsLoadingPastAttempt(null);
    }
  }

  function handleRetake() {
    setAnswers({});
    setErrorMessage("");
    setResultBanner("");
    setActiveResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        action={
          <Button
            onClick={() => router.push("/my-assessment")}
            variant="outline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Daftar Evaluasi
          </Button>
        }
        description={assessment.description}
        eyebrow={assessmentCategoryLabels[assessment.category]}
        title={assessment.title}
      />

      {activeResult ? (
        <div className="space-y-6">
          {resultBanner ? (
            <div
              aria-live="polite"
              className="rounded-2xl border border-tertiary/30 bg-tertiary/10 px-4 py-3 text-sm font-medium text-teal-950"
              role="status"
            >
              {resultBanner}
            </div>
          ) : null}

          <Card className="space-y-5 border-primary/25 bg-gradient-to-br from-card to-primary/5">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={activeResult.passed ? "success" : "neutral"}>
                    {activeResult.passed ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2
                          aria-hidden="true"
                          className="size-3.5"
                        />
                        Lulus Evaluasi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <XCircle aria-hidden="true" className="size-3.5" />
                        Belum Mencapai KKM
                      </span>
                    )}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Dikumpulkan {formatDateTime(activeResult.submittedAtIso)}
                  </span>
                </div>

                <h2 className="font-heading text-xl font-bold text-foreground">
                  Ringkasan Hasil Penilaian Server
                </h2>
                <p className="text-sm text-muted-foreground">
                  Anda menjawab benar{" "}
                  <strong className="text-foreground">
                    {activeResult.correctCount}
                  </strong>{" "}
                  dari{" "}
                  <strong className="text-foreground">
                    {activeResult.totalQuestions}
                  </strong>{" "}
                  soal pilihan ganda (batas kelulusan nilai{" "}
                  {activeResult.passingScore}).
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-4 text-center shadow-sm">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Skor Akhir
                </span>
                <span
                  className={`mt-1 font-heading text-4xl font-extrabold ${
                    activeResult.passed ? "text-primary" : "text-rose-700"
                  }`}
                >
                  {activeResult.score}
                </span>
                <span className="mt-0.5 text-xs text-muted-foreground">
                  dari 100
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
              <Button onClick={handleRetake}>
                <RotateCcw aria-hidden="true" className="size-4" />
                Kerjakan Ulang Evaluasi
              </Button>
              <Button
                onClick={() => router.push("/my-assessment")}
                variant="outline"
              >
                Kembali ke Katalog Evaluasi
              </Button>
            </div>
          </Card>

          {attemptHistory.length > 1 ? (
            <Card className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <History aria-hidden="true" className="size-4 text-primary" />
                Riwayat Pengerjaan Saya ({attemptHistory.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {attemptHistory.map((item, idx) => {
                  const isCurrent = item.id === activeResult.id;
                  return (
                    <Button
                      disabled={Boolean(isLoadingPastAttempt)}
                      key={item.id}
                      onClick={() => void handleInspectAttempt(item.id)}
                      size="sm"
                      variant={isCurrent ? "primary" : "outline"}
                    >
                      {isLoadingPastAttempt === item.id ? (
                        <LoaderCircle
                          aria-hidden="true"
                          className="size-3.5 animate-spin"
                        />
                      ) : null}
                      Percobaan #{attemptHistory.length - idx} · Nilai{" "}
                      {item.score}
                    </Button>
                  );
                })}
              </div>
            </Card>
          ) : null}

          <section aria-label="Pembahasan tiap soal" className="space-y-4">
            <div className="flex items-center gap-2">
              <BookOpenCheck
                aria-hidden="true"
                className="size-5 text-primary"
              />
              <h2 className="font-heading text-lg font-bold text-foreground">
                Rincian Jawaban & Pembahasan Akademik
              </h2>
            </div>

            {activeResult.reviews.map((review) => {
              const optionTextByKey = {
                A: review.optionA,
                B: review.optionB,
                C: review.optionC,
                D: review.optionD,
              } as const;

              return (
                <Card className="space-y-4" key={review.questionId}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="font-heading text-base font-bold leading-6 text-foreground">
                      <span className="mr-1.5 text-primary">
                        Soal {review.orderIndex}.
                      </span>
                      {review.questionText}
                    </p>
                    <Badge tone={review.isCorrect ? "success" : "neutral"}>
                      {review.isCorrect ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          Jawaban Benar
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <XCircle aria-hidden="true" className="size-3.5" />
                          Kurang Tepat
                        </span>
                      )}
                    </Badge>
                  </div>

                  <div className="grid gap-2">
                    {assessmentOptionKeys.map((key) => {
                      const isSelected = review.selectedOption === key;
                      const isCorrectKey = review.correctOption === key;

                      return (
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
                            isCorrectKey
                              ? "border-emerald-300 bg-emerald-50/90 font-medium text-emerald-950"
                              : isSelected
                                ? "border-rose-300 bg-rose-50/90 text-rose-950"
                                : "border-border bg-muted-background/35 text-muted-foreground"
                          }`}
                          key={key}
                        >
                          <span>
                            <strong className="mr-2">{key}.</strong>
                            {optionTextByKey[key]}
                          </span>
                          <span className="flex items-center gap-1.5 text-xs font-semibold">
                            {isSelected ? (
                              <span>Jawaban Anda</span>
                            ) : null}
                            {isCorrectKey ? (
                              <span className="text-emerald-800">
                                {isSelected
                                  ? "· Kunci Benar"
                                  : "Kunci Jawaban Benar"}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-sm leading-6 text-foreground">
                    <p className="text-xs font-bold uppercase tracking-wide text-primary">
                      Pembahasan
                    </p>
                    <p className="mt-1">{review.explanation}</p>
                  </div>
                </Card>
              );
            })}
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          <Card className="sticky top-3 z-20 space-y-3 border-primary/25 bg-card/95 backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground sm:text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <Award aria-hidden="true" className="size-4 text-primary" />
                  Terjawab {answeredCount} dari {totalQuestions} soal (
                  {progressPercent}%)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  Estimasi {assessment.durationMinutes} menit
                </span>
                <span>· KKM {assessment.passingScore}</span>
              </div>

              {attemptHistory.length > 0 ? (
                <Button
                  disabled={Boolean(isLoadingPastAttempt)}
                  onClick={() =>
                    void handleInspectAttempt(attemptHistory[0]!.id)
                  }
                  size="sm"
                  variant="outline"
                >
                  {isLoadingPastAttempt ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-3.5 animate-spin"
                    />
                  ) : (
                    <History aria-hidden="true" className="size-3.5" />
                  )}
                  Lihat Hasil Terakhir ({attemptHistory[0]!.score})
                </Button>
              ) : null}
            </div>

            <div
              aria-label="Progres pengerjaan soal"
              aria-valuemax={totalQuestions}
              aria-valuemin={0}
              aria-valuenow={answeredCount}
              className="h-2.5 w-full overflow-hidden rounded-full bg-muted-background"
              role="progressbar"
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div
              aria-label="Navigasi nomor soal"
              className="flex flex-wrap gap-1.5"
            >
              {questions.map((q) => {
                const isAnswered = Boolean(answers[q.id]);
                return (
                  <button
                    aria-label={`Lompat ke soal nomor ${q.orderIndex}${isAnswered ? " (sudah dijawab)" : " (belum dijawab)"}`}
                    className={`inline-flex size-9 items-center justify-center rounded-xl text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                      isAnswered
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-muted-background/60 text-foreground hover:bg-muted-background"
                    }`}
                    key={q.id}
                    onClick={() => jumpToQuestion(q.orderIndex)}
                    type="button"
                  >
                    {q.orderIndex}
                  </button>
                );
              })}
            </div>
          </Card>

          {errorMessage ? (
            <p
              aria-live="assertive"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="space-y-4">
            {questions.map((question) => {
              const selected = answers[question.id];
              const optionTextByKey = {
                A: question.optionA,
                B: question.optionB,
                C: question.optionC,
                D: question.optionD,
              } as const;

              return (
                <Card
                  className="space-y-4 scroll-mt-36"
                  id={`quiz-question-${question.orderIndex}`}
                  key={question.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-heading text-base font-bold leading-6 text-foreground">
                      <span className="mr-1.5 text-primary">
                        Soal {question.orderIndex}.
                      </span>
                      {question.questionText}
                    </h2>
                    <Badge tone={selected ? "primary" : "neutral"}>
                      {selected ? `Terpilih ${selected}` : "Belum dijawab"}
                    </Badge>
                  </div>

                  <fieldset className="grid gap-2.5">
                    <legend className="sr-only">
                      Pilihan jawaban soal nomor {question.orderIndex}
                    </legend>
                    {assessmentOptionKeys.map((key) => {
                      const isChecked = selected === key;
                      return (
                        <label
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm leading-6 transition-colors ${
                            isChecked
                              ? "border-primary bg-primary/10 font-medium text-foreground"
                              : "border-border bg-card text-foreground hover:bg-muted-background/50"
                          }`}
                          key={key}
                        >
                          <input
                            checked={isChecked}
                            className="mt-1 size-4 shrink-0 accent-primary"
                            name={`question-${question.id}`}
                            onChange={() => selectOption(question.id, key)}
                            type="radio"
                            value={key}
                          />
                          <span>
                            <strong className="mr-1.5 text-primary">
                              {key}.
                            </strong>
                            {optionTextByKey[key]}
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>
                </Card>
              );
            })}
          </div>

          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {allAnswered
                ? "Seluruh soal telah dijawab. Anda siap mengumpulkan evaluasi untuk dinilai otomatis di server."
                : `Jawab seluruh soal terlebih dahulu (${answeredCount}/${totalQuestions} soal terjawab).`}
            </p>
            <Button
              className="shrink-0"
              disabled={isSubmitting}
              onClick={handleOpenSubmitConfirm}
              size="lg"
            >
              <Send aria-hidden="true" className="size-4" />
              Kumpulkan Jawaban
            </Button>
          </Card>
        </div>
      )}

      <Modal
        description="Jawaban Anda akan dinilai secara otomatis di server MySQL dan skor akhir beserta pembahasan tiap soal akan langsung ditampilkan."
        onClose={() => {
          if (!isSubmitting) {
            setIsConfirmOpen(false);
          }
        }}
        open={isConfirmOpen}
        title="Kumpulkan evaluasi sekarang?"
      >
        <div className="space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">
            Anda telah menjawab{" "}
            <strong className="text-foreground">
              {answeredCount} dari {totalQuestions} soal
            </strong>{" "}
            pada kuis{" "}
            <strong className="text-foreground">{assessment.title}</strong>.
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              disabled={isSubmitting}
              onClick={() => setIsConfirmOpen(false)}
              type="button"
              variant="outline"
            >
              Periksa Lagi
            </Button>
            <Button
              disabled={isSubmitting}
              onClick={() => void handleConfirmSubmit()}
              type="button"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                  Menilai di Server...
                </>
              ) : (
                "Ya, Kumpulkan Sekarang"
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
