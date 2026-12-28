"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { saveStudentCaseAnalysisAction } from "@/app/case-studies/actions";
import { useAuth } from "@/components/auth/auth-provider";
import { useCaseStudies } from "@/components/case-studies/case-studies-provider";
import { Button } from "@/components/ui/button";
import type { CaseStudy, CaseStudySource } from "@/types/case-study";
import type { SubmittedCaseAnalysisView } from "@/types/student-case-analysis";

function buildInitialAnswersMap(
  questions: readonly string[],
  rawSavedAnswers: Record<string, string> | undefined,
): Record<string, string> {
  if (!rawSavedAnswers) {
    return {};
  }

  const mapped: Record<string, string> = {};
  questions.forEach((question, index) => {
    const byQuestion = rawSavedAnswers[question];
    const byLegacyIndex = rawSavedAnswers[String(index)];
    if (typeof byQuestion === "string") {
      mapped[question] = byQuestion;
    } else if (typeof byLegacyIndex === "string") {
      mapped[question] = byLegacyIndex;
    }
  });

  return mapped;
}

export function CaseStudyAnalysisForm({
  initialServerAnalysis,
  source,
  study,
}: {
  initialServerAnalysis?: SubmittedCaseAnalysisView;
  source: CaseStudySource;
  study: CaseStudy;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { getAnalysis, saveAnalysis } = useCaseStudies();
  const mockSavedAnalysis =
    source === "mock" && user?.role === "mahasiswa"
      ? getAnalysis(study.id, user.id)
      : undefined;

  const initialAnswers = buildInitialAnswersMap(
    study.analysisQuestions,
    source === "database"
      ? initialServerAnalysis?.answers
      : mockSavedAnalysis?.answers,
  );
  const initialReflection =
    source === "database"
      ? (initialServerAnalysis?.reflection ?? "")
      : (mockSavedAnalysis?.reflection ?? "");

  const [answers, setAnswers] =
    useState<Record<string, string>>(initialAnswers);
  const [reflection, setReflection] = useState(initialReflection);
  const [lastSavedAtIso, setLastSavedAtIso] = useState<string | undefined>(
    source === "database"
      ? initialServerAnalysis?.updatedAtIso
      : mockSavedAnalysis?.updatedAt,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: "error" | "success";
  } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const unanswered = study.analysisQuestions.some(
      (question) => !answers[question]?.trim(),
    );

    if (unanswered || !reflection.trim()) {
      setFeedback({
        message:
          "Isi semua jawaban analisis dan catatan refleksi sebelum menyimpan.",
        tone: "error",
      });
      return;
    }

    if (!user || user.role !== "mahasiswa") {
      setFeedback({
        message: "Sesi mahasiswa tidak tersedia untuk menyimpan analisis.",
        tone: "error",
      });
      return;
    }

    const cleanedAnswers: Record<string, string> = {};
    for (const question of study.analysisQuestions) {
      cleanedAnswers[question] = answers[question]?.trim() ?? "";
    }

    if (source === "mock") {
      saveAnalysis(study, user, cleanedAnswers, reflection.trim());
      setLastSavedAtIso(new Date().toISOString());
      setFeedback({
        message: "Jawaban dan refleksi berhasil disimpan sementara di sesi ini.",
        tone: "success",
      });
      return;
    }

    setFeedback(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.set("caseStudyId", study.id);
      formData.set("caseSlug", study.slug);
      formData.set("reflection", reflection.trim());
      formData.set("answersJson", JSON.stringify(cleanedAnswers));

      const result = await saveStudentCaseAnalysisAction(formData);
      if (!result.ok) {
        setFeedback({
          message: result.message,
          tone: "error",
        });
        setIsSubmitting(false);
        return;
      }

      setLastSavedAtIso(result.analysis.updatedAtIso);
      setFeedback({
        message: result.message,
        tone: "success",
      });
      setIsSubmitting(false);
      router.refresh();
    } catch {
      setFeedback({
        message:
          "Terjadi gangguan jaringan saat menyimpan analisis. Silakan coba kembali.",
        tone: "error",
      });
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {study.analysisQuestions.map((question, index) => (
        <label
          className="grid gap-2 text-sm font-medium text-foreground"
          key={`${study.id}-question-${index}`}
        >
          <span>
            <span className="mr-2 text-primary">
              {String(index + 1).padStart(2, "0")}
            </span>
            {question}
          </span>
          <textarea
            className="min-h-24 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm font-normal text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background disabled:opacity-70"
            disabled={isSubmitting}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setAnswers((current) => ({
                ...current,
                [question]: value,
              }));
              setFeedback(null);
            }}
            placeholder="Tulis analisis Anda..."
            required
            value={answers[question] ?? ""}
          />
        </label>
      ))}
      <label className="grid gap-2 text-sm font-medium text-foreground">
        Catatan refleksi pribadi
        <textarea
          className="min-h-28 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm font-normal text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background disabled:opacity-70"
          disabled={isSubmitting}
          onChange={(event) => {
            setReflection(event.currentTarget.value);
            setFeedback(null);
          }}
          placeholder="Apa hal penting yang Anda pelajari dari kasus ini?"
          required
          value={reflection}
        />
      </label>
      {lastSavedAtIso ? (
        <p className="text-xs text-muted-foreground">
          Jawaban terakhir disimpan{" "}
          {new Date(lastSavedAtIso).toLocaleString("id-ID")}.
        </p>
      ) : null}
      {feedback ? (
        <p
          aria-live="polite"
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-3 text-sm ${
            feedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50/90 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
          role={feedback.tone === "error" ? "alert" : "status"}
        >
          {feedback.tone === "success" ? (
            <CheckCircle2
              aria-hidden="true"
              className="size-4 shrink-0 text-emerald-700"
            />
          ) : null}
          <span>{feedback.message}</span>
        </p>
      ) : null}
      <Button disabled={isSubmitting} type="submit">
        {isSubmitting ? (
          <>
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Menyimpan...
          </>
        ) : lastSavedAtIso ? (
          "Perbarui Jawaban"
        ) : (
          "Simpan Jawaban"
        )}
      </Button>
    </form>
  );
}
