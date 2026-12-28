"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AIAnalysisSummary } from "@/components/screening/ai-analysis-summary";
import { useAIConversations } from "@/components/screening/ai-conversation-provider";
import { ScreeningNotFound } from "@/components/screening/screening-not-found";
import { useScreening } from "@/components/screening/screening-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buildAIAnalysisSummary } from "@/lib/mock-data/ai-analysis";
import {
  canViewScreening,
  formatAgeAtExamination,
  getScreeningStatusTone,
  screeningReviewStatusLabels,
} from "@/lib/utils/screening";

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

export function ScreeningReport({ screeningId }: { screeningId: string }) {
  const router = useRouter();
  const { isLoading, user } = useAuth();
  const {
    getChildById,
    getReviewsByScreening,
    getScreeningById,
    getScreeningsByChild,
  } = useScreening();
  const {
    getConversationSession,
    getConversationsForScreening,
  } = useAIConversations();
  const screening = getScreeningById(screeningId);
  const child = screening ? getChildById(screening.childId) : undefined;

  if (isLoading) {
    return (
      <p aria-live="polite" className="text-sm text-muted-foreground">
        Memeriksa sesi pengguna...
      </p>
    );
  }

  if (!screening || !child || !canViewScreening(screening, user) || !user) {
    return <ScreeningNotFound />;
  }

  const viewer = { id: user.id, role: user.role };
  const histories = getScreeningsByChild(screening.childId).filter(
    (record) => canViewScreening(record, user),
  );
  const conversations = getConversationsForScreening(
    screening.id,
    viewer,
  ).flatMap((conversation) => {
    const session = getConversationSession(
      conversation.id,
      screening.id,
      viewer,
    );
    return session ? [session] : [];
  });
  const summary = buildAIAnalysisSummary({
    screening,
    child,
    ageAtExamination: formatAgeAtExamination(
      child.birthDate,
      screening.examinationDate,
    ),
    history: histories,
    conversations,
  });
  const reviews = getReviewsByScreening(screening.id);

  return (
    <article className="mx-auto max-w-4xl space-y-6 print:max-w-none print:space-y-4">
      <PageHeader
        action={
          <Button
            onClick={() =>
              router.push(
                `/stunting-screening/${encodeURIComponent(screening.id)}`,
              )
            }
            variant="outline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Kembali ke detail
          </Button>
        }
        description={`Laporan akademik pemeriksaan ${child.code}`}
        eyebrow="Stunting Screening"
        title="Laporan Pemeriksaan"
      />

      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">
              Identitas dan pemeriksaan
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Dokumen tampilan untuk pembelajaran; belum tersedia ekspor PDF.
            </p>
          </div>
          <Badge tone={getScreeningStatusTone(screening.reviewStatus)}>
            {screeningReviewStatusLabels[screening.reviewStatus]}
          </Badge>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          <ReportValue label="Kode anak" value={child.code} />
          <ReportValue label="Nama/inisial" value={child.name} />
          <ReportValue
            label="Tanggal pemeriksaan"
            value={formatDate(screening.examinationDate)}
          />
          <ReportValue
            label="Usia saat pemeriksaan"
            value={formatAgeAtExamination(
              child.birthDate,
              screening.examinationDate,
            )}
          />
          <ReportValue label="Mahasiswa pemeriksa" value={screening.studentName} />
          <ReportValue
            label="Dibuat"
            value={formatDateTime(screening.createdAt)}
          />
        </dl>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button
            onClick={() =>
              router.push(
                `/stunting-screening/${encodeURIComponent(screening.id)}/ai`,
              )
            }
          >
            Lihat Percakapan AI
          </Button>
          <Button
            onClick={() =>
              router.push(
                `/stunting-screening/${encodeURIComponent(screening.id)}`,
              )
            }
            variant="outline"
          >
            Detail Pemeriksaan
          </Button>
        </div>
      </Card>

      <AIAnalysisSummary summary={summary} />

      <Card aria-label="Feedback akademik" className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">
              Feedback dosen
            </h2>
            <p className="text-sm text-muted-foreground">
              Catatan review akademik terpisah dari percakapan AI.
            </p>
          </div>
        </div>
        {reviews.length ? (
          reviews.map((review) => (
            <section
              className="space-y-3 border-t border-border pt-4"
              key={review.id}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {review.lecturerName}
                  </p>
                  <time
                    className="text-xs text-muted-foreground"
                    dateTime={review.updatedAt}
                  >
                    {formatDateTime(review.updatedAt)}
                  </time>
                </div>
                <Badge tone={getScreeningStatusTone(review.status)}>
                  {screeningReviewStatusLabels[review.status]}
                </Badge>
              </div>
              <ReportValue label="Evaluasi" value={review.feedback} />
              <ReportValue
                label="Interpretasi faktor"
                value={review.riskFactorFeedback}
              />
              <ReportValue label="Rekomendasi" value={review.recommendation} />
              <ReportValue
                label="Pertanyaan lanjutan"
                value={review.followUpQuestions}
              />
            </section>
          ))
        ) : (
          <p className="border-t border-border pt-4 text-sm text-muted-foreground">
            Belum ada feedback dosen untuk pemeriksaan ini.
          </p>
        )}
      </Card>

      <p className="rounded-xl border border-secondary/20 bg-secondary/5 px-4 py-3 text-sm leading-6 text-muted-foreground">
        AI ini digunakan sebagai alat bantu pembelajaran, bukan diagnosis medis
        atau pengganti tenaga kesehatan. Pertanyaan klinis perlu ditinjau
        bersama tenaga kesehatan yang kompeten.
      </p>
    </article>
  );
}

function ReportValue({ label, value }: { label: string; value: string }) {
  if (!value.trim()) return null;

  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words whitespace-pre-wrap text-sm leading-6 text-foreground">
        {value}
      </dd>
    </div>
  );
}
