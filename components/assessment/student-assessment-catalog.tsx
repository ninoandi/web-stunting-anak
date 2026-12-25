"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  PlayCircle,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import {
  assessmentCategories,
  assessmentCategoryLabels,
  type AssessmentCategory,
  type StudentCatalogAssessmentView,
} from "@/types/assessment";

export function StudentAssessmentCatalog({
  items,
}: {
  items: StudentCatalogAssessmentView[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"" | AssessmentCategory>(
    "",
  );

  const filteredItems = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase("id-ID");
    return items.filter((item) => {
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (!normalized) return true;
      return [
        item.title,
        item.description,
        item.creatorName,
        assessmentCategoryLabels[item.category],
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID")
        .includes(normalized);
    });
  }, [categoryFilter, items, search]);

  const passedQuizzes = items.filter((item) => item.hasPassed).length;
  const totalAttempts = items.reduce(
    (acc, item) => acc + item.myAttemptCount,
    0,
  );
  const attemptedItems = items.filter((item) => item.bestScore !== null);
  const averageBestScore =
    attemptedItems.length > 0
      ? Math.round(
          (attemptedItems.reduce(
            (acc, item) => acc + (item.bestScore ?? 0),
            0,
          ) /
            attemptedItems.length) *
            10,
        ) / 10
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        description="Kerjakan kuis evaluasi pengetahuan stunting, antropometri WHO, dan gizi 1000 HPK untuk mengukur pemahaman serta mempelajari pembahasan akademiknya."
        eyebrow="Ruang Evaluasi Mahasiswa"
        title="My Assessment"
      />

      <section
        aria-label="Ringkasan progres evaluasi saya"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          description="Kuis aktif siap dikerjakan"
          icon={BookOpenCheck}
          label="Evaluasi Tersedia"
          tone="primary"
          value={items.length}
        />
        <StatCard
          description="Memenuhi batas kelulusan (KKM)"
          icon={Award}
          label="Kuis Lulus"
          tone="tertiary"
          value={passedQuizzes}
        />
        <StatCard
          description="Rata-rata nilai terbaik Anda"
          icon={BarChart3}
          label="Rata-rata Skor"
          tone="secondary"
          value={averageBestScore}
        />
        <StatCard
          description="Riwayat pengumpulan tercatat"
          icon={ClipboardCheck}
          label="Total Percobaan"
          tone="primary"
          value={totalAttempts}
        />
      </section>

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-neutral"
            />
            <Input
              aria-label="Cari evaluasi"
              className="pl-10 pr-9"
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Cari judul atau topik evaluasi..."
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

          <div
            aria-label="Filter kategori evaluasi"
            className="flex flex-wrap gap-1.5"
            role="group"
          >
            <Button
              aria-pressed={categoryFilter === ""}
              onClick={() => setCategoryFilter("")}
              size="sm"
              variant={categoryFilter === "" ? "primary" : "outline"}
            >
              Semua
            </Button>
            {assessmentCategories.map((category) => (
              <Button
                aria-pressed={categoryFilter === category}
                key={category}
                onClick={() => setCategoryFilter(category)}
                size="sm"
                variant={categoryFilter === category ? "primary" : "outline"}
              >
                {assessmentCategoryLabels[category]}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {filteredItems.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((quiz) => (
            <Card
              className="flex flex-col justify-between gap-5"
              key={quiz.id}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="primary">
                    {assessmentCategoryLabels[quiz.category]}
                  </Badge>
                  {quiz.myAttemptCount > 0 ? (
                    <Badge tone={quiz.hasPassed ? "success" : "secondary"}>
                      {quiz.hasPassed ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          Lulus · Skor Terbaik {quiz.bestScore}
                        </span>
                      ) : (
                        `Belum Lulus · Skor Terbaik ${quiz.bestScore}`
                      )}
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Belum Dikerjakan</Badge>
                  )}
                </div>

                <h2 className="font-heading text-lg font-bold text-foreground">
                  {quiz.title}
                </h2>
                <p className="text-sm leading-6 text-muted-foreground">
                  {quiz.description}
                </p>

                <dl className="grid grid-cols-3 gap-2 rounded-xl bg-muted-background/60 p-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Jumlah Soal</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {quiz.questionCount} soal
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Estimasi Waktu</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1 font-semibold text-foreground">
                      <Clock3 aria-hidden="true" className="size-3.5" />
                      {quiz.durationMinutes} mnt
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Batas Lulus</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      Nilai {quiz.passingScore}
                    </dd>
                  </div>
                </dl>

                <p className="text-xs text-muted-foreground">
                  Pengampu:{" "}
                  <span className="font-semibold text-foreground">
                    {quiz.creatorName}
                  </span>
                  {quiz.myAttemptCount > 0
                    ? ` · ${quiz.myAttemptCount} kali dikerjakan`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <Button
                  className="flex-1"
                  onClick={() =>
                    router.push(
                      `/my-assessment/${encodeURIComponent(quiz.id)}`,
                    )
                  }
                >
                  {quiz.myAttemptCount > 0 ? (
                    <>
                      <RotateCcw aria-hidden="true" className="size-4" />
                      Kerjakan Ulang
                    </>
                  ) : (
                    <>
                      <PlayCircle aria-hidden="true" className="size-4" />
                      Mulai Evaluasi
                    </>
                  )}
                </Button>

                {quiz.latestAttempt ? (
                  <Button
                    onClick={() =>
                      router.push(
                        `/my-assessment/${encodeURIComponent(quiz.id)}?attempt=${encodeURIComponent(quiz.latestAttempt!.id)}`,
                      )
                    }
                    variant="outline"
                  >
                    Lihat Pembahasan
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed py-12 text-center shadow-none">
          <ClipboardCheck
            aria-hidden="true"
            className="mx-auto size-10 text-neutral"
          />
          <h2 className="mt-3 font-heading text-lg font-bold text-foreground">
            {items.length === 0
              ? "Belum ada kuis evaluasi yang diterbitkan"
              : "Evaluasi tidak ditemukan"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {items.length === 0
              ? "Pengajar belum menerbitkan kuis evaluasi pembelajaran saat ini."
              : "Coba ubah kata kunci pencarian atau filter kategori di atas."}
          </p>
          {search || categoryFilter ? (
            <Button
              className="mt-4"
              onClick={() => {
                setSearch("");
                setCategoryFilter("");
              }}
              size="sm"
              variant="outline"
            >
              Reset Filter
            </Button>
          ) : null}
        </Card>
      )}
    </div>
  );
}
