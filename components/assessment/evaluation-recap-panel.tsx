"use client";

import { useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  LoaderCircle,
  Search,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { getEvaluationAttemptDetailAction } from "@/app/assessment-management/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { StatCard } from "@/components/ui/stat-card";
import {
  assessmentCategoryLabels,
  assessmentOptionKeys,
  type AssessmentAttemptDetailView,
  type AssessmentAttemptSummaryView,
  type EvaluationOverviewStats,
} from "@/types/assessment";

type EvaluationRecapPanelProps = {
  attempts: AssessmentAttemptSummaryView[];
  scopeDescription: string;
  stats: EvaluationOverviewStats;
};

function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function EvaluationRecapPanel({
  attempts,
  scopeDescription,
  stats,
}: EvaluationRecapPanelProps) {
  const [search, setSearch] = useState("");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState("");
  const [passFilter, setPassFilter] = useState<"" | "passed" | "failed">("");
  const [loadingAttemptId, setLoadingAttemptId] = useState<string | null>(null);
  const [detailError, setDetailError] = useState("");
  const [activeDetail, setActiveDetail] =
    useState<AssessmentAttemptDetailView | null>(null);

  const assessmentOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of attempts) {
      if (!map.has(item.assessmentId)) {
        map.set(item.assessmentId, item.assessmentTitle);
      }
    }
    return [...map.entries()].map(([id, title]) => ({ id, title }));
  }, [attempts]);

  const filteredAttempts = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase("id-ID");
    return attempts.filter((item) => {
      if (
        selectedAssessmentId &&
        item.assessmentId !== selectedAssessmentId
      ) {
        return false;
      }
      if (passFilter === "passed" && !item.passed) return false;
      if (passFilter === "failed" && item.passed) return false;
      if (!normalized) return true;
      return [
        item.studentName,
        item.studentEmail,
        item.assessmentTitle,
        assessmentCategoryLabels[item.assessmentCategory],
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID")
        .includes(normalized);
    });
  }, [attempts, passFilter, search, selectedAssessmentId]);

  const filteredStats = useMemo<EvaluationOverviewStats>(() => {
    if (
      !search.trim() &&
      !selectedAssessmentId &&
      !passFilter
    ) {
      return stats;
    }
    const totalAttempts = filteredAttempts.length;
    const uniqueStudents = new Set(
      filteredAttempts.map((item) => item.studentId),
    ).size;
    const sumScores = filteredAttempts.reduce(
      (acc, item) => acc + item.score,
      0,
    );
    const passedCount = filteredAttempts.filter((item) => item.passed).length;

    return {
      totalAttempts,
      uniqueStudents,
      averageScore:
        totalAttempts > 0
          ? Math.round((sumScores / totalAttempts) * 10) / 10
          : 0,
      passedCount,
      passRate:
        totalAttempts > 0
          ? Math.round((passedCount / totalAttempts) * 100)
          : 0,
    };
  }, [filteredAttempts, passFilter, search, selectedAssessmentId, stats]);

  async function handleInspectAttempt(attemptId: string) {
    if (loadingAttemptId) return;
    setDetailError("");
    setLoadingAttemptId(attemptId);

    try {
      const result = await getEvaluationAttemptDetailAction({ attemptId });
      if (!result.ok) {
        setDetailError(result.message);
        return;
      }
      setActiveDetail(result.detail);
    } finally {
      setLoadingAttemptId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="Statistik hasil evaluasi mahasiswa"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          description="Jumlah pengumpulan jawaban"
          icon={ClipboardCheck}
          label="Total Pengerjaan"
          tone="primary"
          value={filteredStats.totalAttempts}
        />
        <StatCard
          description="Mahasiswa peserta evaluasi"
          icon={Users}
          label="Mahasiswa Peserta"
          tone="secondary"
          value={filteredStats.uniqueStudents}
        />
        <StatCard
          description="Skala penilaian 0 hingga 100"
          icon={BarChart3}
          label="Rata-rata Nilai"
          tone="tertiary"
          value={filteredStats.averageScore}
        />
        <StatCard
          description={`${filteredStats.passedCount} pengerjaan memenuhi KKM`}
          icon={Award}
          label="Tingkat Kelulusan"
          tone="primary"
          value={`${filteredStats.passRate}%`}
        />
      </section>

      <Card className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Rekap Nilai Evaluasi Mahasiswa
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {scopeDescription}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_240px_190px]">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-neutral"
            />
            <Input
              aria-label="Cari mahasiswa atau kuis"
              className="pl-10 pr-9"
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Cari nama mahasiswa atau judul kuis..."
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
            <label className="sr-only" htmlFor="recap-assessment-filter">
              Filter berdasarkan kuis
            </label>
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
              id="recap-assessment-filter"
              onChange={(event) =>
                setSelectedAssessmentId(event.currentTarget.value)
              }
              value={selectedAssessmentId}
            >
              <option value="">Semua kuis evaluasi</option>
              {assessmentOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="sr-only" htmlFor="recap-pass-filter">
              Filter status kelulusan
            </label>
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
              id="recap-pass-filter"
              onChange={(event) => {
                const v = event.currentTarget.value;
                setPassFilter(
                  v === "passed" || v === "failed" ? v : "",
                );
              }}
              value={passFilter}
            >
              <option value="">Semua status kelulusan</option>
              <option value="passed">Lulus</option>
              <option value="failed">Belum Lulus</option>
            </select>
          </div>
        </div>

        {detailError ? (
          <p
            aria-live="assertive"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            role="alert"
          >
            {detailError}
          </p>
        ) : null}

        {filteredAttempts.length > 0 ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="px-3 py-3 font-semibold">Mahasiswa</th>
                    <th className="px-3 py-3 font-semibold">Kuis Evaluasi</th>
                    <th className="px-3 py-3 font-semibold">Nilai</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-3 py-3 font-semibold">Waktu Kumpul</th>
                    <th className="px-3 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredAttempts.map((attempt) => {
                    const isLoadingThis = loadingAttemptId === attempt.id;
                    return (
                      <tr key={attempt.id}>
                        <td className="px-3 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {attempt.studentInitials}
                            </span>
                            <div>
                              <p className="font-semibold text-foreground">
                                {attempt.studentName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {attempt.studentEmail}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-4">
                          <p className="font-semibold text-foreground">
                            {attempt.assessmentTitle}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {
                              assessmentCategoryLabels[
                                attempt.assessmentCategory
                              ]
                            }{" "}
                            · KKM {attempt.passingScore}
                          </p>
                        </td>
                        <td className="px-3 py-4">
                          <span className="font-heading text-base font-bold text-foreground">
                            {attempt.score}
                          </span>
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            ({attempt.correctCount}/{attempt.totalQuestions}{" "}
                            benar)
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          <Badge tone={attempt.passed ? "success" : "neutral"}>
                            {attempt.passed ? "Lulus" : "Belum Lulus"}
                          </Badge>
                        </td>
                        <td className="px-3 py-4 text-xs text-muted-foreground">
                          {formatDateTime(attempt.submittedAtIso)}
                        </td>
                        <td className="px-3 py-4 text-right">
                          <Button
                            disabled={Boolean(loadingAttemptId)}
                            onClick={() =>
                              void handleInspectAttempt(attempt.id)
                            }
                            size="sm"
                            variant="outline"
                          >
                            {isLoadingThis ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-3.5 animate-spin"
                              />
                            ) : (
                              <Eye aria-hidden="true" className="size-3.5" />
                            )}
                            Rincian Jawaban
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 md:hidden">
              {filteredAttempts.map((attempt) => (
                <article
                  className="space-y-3 rounded-xl border border-border p-4"
                  key={attempt.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">
                        {attempt.studentName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {attempt.studentEmail}
                      </p>
                    </div>
                    <Badge tone={attempt.passed ? "success" : "neutral"}>
                      {attempt.passed ? "Lulus" : "Belum Lulus"}
                    </Badge>
                  </div>

                  <p className="text-sm font-medium text-foreground">
                    {attempt.assessmentTitle}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted-background/60 px-3 py-2 text-xs">
                    <span>
                      Nilai:{" "}
                      <strong className="text-sm text-foreground">
                        {attempt.score}
                      </strong>{" "}
                      ({attempt.correctCount}/{attempt.totalQuestions} benar)
                    </span>
                    <span className="text-muted-foreground">
                      {formatDateTime(attempt.submittedAtIso)}
                    </span>
                  </div>

                  <Button
                    className="w-full"
                    disabled={Boolean(loadingAttemptId)}
                    onClick={() => void handleInspectAttempt(attempt.id)}
                    size="sm"
                    variant="outline"
                  >
                    {loadingAttemptId === attempt.id ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                    ) : (
                      <Eye aria-hidden="true" className="size-4" />
                    )}
                    Lihat Rincian Jawaban
                  </Button>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-border px-5 py-12 text-center">
            <ClipboardCheck
              aria-hidden="true"
              className="mx-auto size-9 text-neutral"
            />
            <h3 className="mt-3 font-heading text-base font-bold text-foreground">
              Belum ada hasil evaluasi yang sesuai
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {attempts.length === 0
                ? "Mahasiswa dalam cakupan ini belum mengumpulkan pengerjaan kuis evaluasi."
                : "Coba ubah kata kunci pencarian atau filter kuis di atas."}
            </p>
            {search || selectedAssessmentId || passFilter ? (
              <Button
                className="mt-4"
                onClick={() => {
                  setSearch("");
                  setSelectedAssessmentId("");
                  setPassFilter("");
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

      <Modal
        description={
          activeDetail
            ? `${activeDetail.studentName} · Nilai ${activeDetail.score} (${activeDetail.correctCount}/${activeDetail.totalQuestions} benar)`
            : undefined
        }
        onClose={() => setActiveDetail(null)}
        open={Boolean(activeDetail)}
        title={activeDetail?.assessmentTitle ?? "Rincian Jawaban Mahasiswa"}
      >
        {activeDetail ? (
          <div className="space-y-4">
            {activeDetail.reviews.map((review) => {
              const optionTextByKey = {
                A: review.optionA,
                B: review.optionB,
                C: review.optionC,
                D: review.optionD,
              } as const;

              return (
                <article
                  className="space-y-2.5 rounded-xl border border-border p-3.5"
                  key={review.questionId}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {review.orderIndex}. {review.questionText}
                    </p>
                    <Badge tone={review.isCorrect ? "success" : "neutral"}>
                      {review.isCorrect ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          Benar
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <XCircle aria-hidden="true" className="size-3.5" />
                          Salah
                        </span>
                      )}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {assessmentOptionKeys.map((key) => {
                      const isSelected = review.selectedOption === key;
                      const isCorrectKey = review.correctOption === key;
                      return (
                        <div
                          className={`rounded-lg border px-3 py-2 ${
                            isCorrectKey
                              ? "border-emerald-300 bg-emerald-50/80 text-emerald-950"
                              : isSelected
                                ? "border-rose-300 bg-rose-50/80 text-rose-950"
                                : "border-border bg-card text-muted-foreground"
                          }`}
                          key={key}
                        >
                          <span className="font-bold">{key}.</span>{" "}
                          {optionTextByKey[key]}
                          {isSelected ? (
                            <span className="ml-2 font-semibold">
                              (Jawaban Mahasiswa)
                            </span>
                          ) : null}
                          {isCorrectKey ? (
                            <span className="ml-2 font-semibold">
                              (Kunci Benar)
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
