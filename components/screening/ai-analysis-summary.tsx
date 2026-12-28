import { AlertCircle, BookOpenCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { AIAnalysisSummary as AIAnalysisSummaryData } from "@/types/ai-analysis";

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function SummarySection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section className="space-y-3 border-t border-border pt-4">
      <h3 className="font-heading text-sm font-bold text-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

export function AIAnalysisSummary({
  summary,
}: {
  summary: AIAnalysisSummaryData;
}) {
  return (
    <Card aria-label="Ringkasan analisis AI" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Ringkasan Analisis AI
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Simulasi edukatif dari data pemeriksaan dan percakapan yang
              tersedia.
            </p>
          </div>
        </div>
        <Badge tone="primary">Simulasi AI</Badge>
      </div>

      <SummarySection title="Ringkasan kondisi berdasarkan catatan">
        <p className="text-sm leading-6 text-muted-foreground">
          {summary.childSummary}
        </p>
      </SummarySection>

      <SummarySection title="Hasil pengukuran">
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryValue
            label="Tanggal pemeriksaan"
            value={formatDate(summary.anthropometry.examinationDate)}
          />
          <SummaryValue
            label="Berat badan"
            value={`${summary.anthropometry.weight} kg`}
          />
          <SummaryValue
            label="Tinggi/panjang badan"
            value={`${summary.anthropometry.height} cm`}
          />
          <SummaryValue
            label="Metode"
            value={summary.anthropometry.measurementMethod}
          />
        </dl>
        <p className="rounded-lg border border-secondary/20 bg-secondary/5 px-3 py-2 text-sm text-muted-foreground">
          {summary.anthropometry.clinicalStatus}
        </p>
      </SummarySection>

      <SummarySection title="Informasi yang dimasukkan pengguna">
        <dl className="grid gap-3 sm:grid-cols-2">
          {summary.reportedInformation.map((item) => (
            <div className="min-w-0 rounded-xl border border-border p-3" key={item.label}>
              <dt className="text-xs font-medium text-muted-foreground">
                {item.label}
              </dt>
              <dd className="mt-1 break-words whitespace-pre-wrap text-sm leading-6 text-foreground">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </SummarySection>

      <SummarySection title="Interpretasi edukatif">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
          {summary.educationalInterpretation.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </SummarySection>

      <SummarySection title="Aspek yang berpotensi berkaitan untuk dikaji">
        {summary.potentialFactors.length ? (
          <ul className="space-y-3">
            {summary.potentialFactors.map((factor) => (
              <li className="rounded-xl border border-border p-3" key={factor.label}>
                <p className="text-sm font-semibold text-foreground">
                  {factor.label}
                </p>
                <p className="mt-1 break-words text-sm leading-6 text-muted-foreground">
                  {factor.value}
                </p>
                {factor.note ? (
                  <p className="mt-2 text-xs leading-5 text-neutral">
                    {factor.note}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Belum ada informasi yang dapat dibahas pada bagian ini.
          </p>
        )}
      </SummarySection>

      <SummarySection title="Kemungkinan dampak dalam konteks edukasi">
        <p className="rounded-xl border border-border bg-muted-background/60 p-3 text-sm leading-6 text-muted-foreground">
          {summary.potentialImpacts}
        </p>
      </SummarySection>

      <SummarySection title="Rekomendasi edukasi dan tindak lanjut">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
          {summary.recommendations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </SummarySection>

      <SummarySection title="Informasi yang masih perlu ditanyakan atau diperiksa">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
          {summary.questionsToVerify.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </SummarySection>

      <SummarySection title="Ringkasan percakapan AI">
        <div className="flex items-start gap-3 rounded-xl border border-border p-3">
          <BookOpenCheck
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          <p className="text-sm leading-6 text-muted-foreground">
            {summary.conversationSummary}
          </p>
        </div>
      </SummarySection>

      <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs leading-5 text-amber-950">
        <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          AI adalah alat bantu pembelajaran, bukan diagnosis medis atau
          pengganti tenaga kesehatan. Interpretasi klinis perlu ditinjau oleh
          tenaga kesehatan yang kompeten.
        </span>
      </p>
    </Card>
  );
}

function SummaryValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-muted-background/60 p-3">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-foreground">
        {value}
      </dd>
    </div>
  );
}
