"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardCheck, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useScreening } from "@/components/screening/screening-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  canReviewScreening,
  getScreeningStatusTone,
  isScreeningReviewStatus,
  screeningReviewStatusLabels,
} from "@/lib/utils/screening";
import type { ScreeningReviewStatus } from "@/types/screening";

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ReviewTextarea({
  disabled = false,
  label,
  onChange,
  required = false,
  value,
}: {
  disabled?: boolean;
  label: string;
  onChange: (value: string) => void;
  required?: boolean;
  value: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <textarea
        className="min-h-24 w-full rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background"
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder="Tuliskan catatan secara spesifik dan edukatif..."
        required={required}
        value={value}
      />
    </label>
  );
}

export function ScreeningReviewPanel({
  screeningId,
}: {
  screeningId: string;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { getReviewsByScreening, saveReview } = useScreening();
  const reviews = getReviewsByScreening(screeningId);
  const ownReview = reviews.find((review) => review.lecturerId === user?.id);
  const ownReviewKey = `${ownReview?.id ?? "none"}:${ownReview?.updatedAt ?? ""}`;

  const [prevOwnReviewKey, setPrevOwnReviewKey] = useState(ownReviewKey);
  const [feedback, setFeedback] = useState(ownReview?.feedback ?? "");
  const [riskFactorFeedback, setRiskFactorFeedback] = useState(
    ownReview?.riskFactorFeedback ?? "",
  );
  const [recommendation, setRecommendation] = useState(
    ownReview?.recommendation ?? "",
  );
  const [followUpQuestions, setFollowUpQuestions] = useState(
    ownReview?.followUpQuestions ?? "",
  );
  const [status, setStatus] = useState<ScreeningReviewStatus>(
    ownReview?.status ?? "reviewed",
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (prevOwnReviewKey !== ownReviewKey) {
    setPrevOwnReviewKey(ownReviewKey);
    setFeedback(ownReview?.feedback ?? "");
    setRiskFactorFeedback(ownReview?.riskFactorFeedback ?? "");
    setRecommendation(ownReview?.recommendation ?? "");
    setFollowUpQuestions(ownReview?.followUpQuestions ?? "");
    setStatus(ownReview?.status ?? "reviewed");
  }

  const canReview = canReviewScreening(user);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setError("");
    setSuccess("");

    if (!canReview) {
      setError("Hanya dosen pembimbing atau admin yang dapat menyimpan review akademik.");
      return;
    }

    if (!feedback.trim()) {
      setError("Catatan evaluasi analisis mahasiswa wajib diisi.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await saveReview({
        screeningId,
        feedback,
        riskFactorFeedback,
        recommendation,
        followUpQuestions,
        status,
      });
      setSuccess(result.message);
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Review tidak dapat disimpan. Silakan coba kembali.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card aria-label="Review akademik" className="space-y-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
          <ClipboardCheck aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Review Akademik Dosen
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Feedback ini tersimpan di MySQL secara terpisah dari pesan mahasiswa
            dan AI, serta menyinkronkan status tinjauan pemeriksaan.
          </p>
        </div>
      </div>

      {canReview ? (
        <form
          className="space-y-4 border-t border-border pt-4"
          noValidate
          onSubmit={handleSubmit}
        >
          <ReviewTextarea
            disabled={isSaving}
            label="Catatan evaluasi analisis mahasiswa (wajib)"
            onChange={(value) => {
              setFeedback(value);
              setError("");
              setSuccess("");
            }}
            required
            value={feedback}
          />
          <ReviewTextarea
            disabled={isSaving}
            label="Feedback interpretasi faktor"
            onChange={(value) => {
              setRiskFactorFeedback(value);
              setSuccess("");
            }}
            value={riskFactorFeedback}
          />
          <ReviewTextarea
            disabled={isSaving}
            label="Feedback rekomendasi"
            onChange={(value) => {
              setRecommendation(value);
              setSuccess("");
            }}
            value={recommendation}
          />
          <ReviewTextarea
            disabled={isSaving}
            label="Saran pertanyaan lanjutan"
            onChange={(value) => {
              setFollowUpQuestions(value);
              setSuccess("");
            }}
            value={followUpQuestions}
          />
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">
              Status review
            </span>
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background sm:max-w-sm"
              disabled={isSaving}
              onChange={(event) => {
                const nextStatus = event.currentTarget.value;
                if (isScreeningReviewStatus(nextStatus)) {
                  setStatus(nextStatus);
                  setSuccess("");
                }
              }}
              value={status}
            >
              <option value="pending">Menunggu Tinjauan (Pending)</option>
              <option value="reviewed">Ditinjau (Reviewed)</option>
              <option value="revision_requested">
                Perlu Revisi (Revision Requested)
              </option>
            </select>
          </label>
          {error ? (
            <p
              aria-live="assertive"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
              role="alert"
            >
              {error}
            </p>
          ) : null}
          {success ? (
            <p
              aria-live="polite"
              className="flex items-center gap-2 text-sm font-medium text-teal-800"
              role="status"
            >
              <CheckCircle2 aria-hidden="true" className="size-4" />
              {success}
            </p>
          ) : null}
          <Button disabled={isSaving} type="submit">
            {isSaving ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
            ) : null}
            {ownReview ? "Perbarui Review" : "Simpan Review"}
          </Button>
        </form>
      ) : null}

      <div className="space-y-3 border-t border-border pt-4">
        <h3 className="font-heading text-sm font-bold text-foreground">
          Feedback yang tersedia
        </h3>
        {reviews.length ? (
          reviews.map((review) => (
            <article
              className="space-y-3 rounded-xl border border-border p-4"
              key={review.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {review.lecturerName}
                  </p>
                  <time
                    className="mt-1 block text-xs text-muted-foreground"
                    dateTime={review.updatedAt}
                  >
                    Diperbarui {formatDateTime(review.updatedAt)}
                  </time>
                </div>
                <Badge tone={getScreeningStatusTone(review.status)}>
                  {screeningReviewStatusLabels[review.status]}
                </Badge>
              </div>
              <ReviewValue label="Evaluasi" value={review.feedback} />
              <ReviewValue
                label="Interpretasi faktor"
                value={review.riskFactorFeedback}
              />
              <ReviewValue label="Rekomendasi" value={review.recommendation} />
              <ReviewValue
                label="Pertanyaan lanjutan"
                value={review.followUpQuestions}
              />
            </article>
          ))
        ) : (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Belum ada feedback dosen untuk pemeriksaan ini.
          </p>
        )}
      </div>
    </Card>
  );
}

function ReviewValue({ label, value }: { label: string; value: string }) {
  if (!value.trim()) return null;

  return (
    <div>
      <p className="text-xs font-semibold text-neutral">{label}</p>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
        {value}
      </p>
    </div>
  );
}
