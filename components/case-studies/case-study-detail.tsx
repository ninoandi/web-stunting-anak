"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  GraduationCap,
  Lightbulb,
  ListChecks,
  LoaderCircle,
  Pencil,
  ShieldAlert,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  deleteCaseStudyAction,
  updateCaseStudyAction,
} from "@/app/case-studies/actions";
import { useAuth } from "@/components/auth/auth-provider";
import { CaseStudyAnalysisForm } from "@/components/case-studies/case-study-analysis-form";
import {
  CaseStudyFormModal,
  type CaseStudySaveResult,
} from "@/components/case-studies/case-study-form-modal";
import {
  useCaseStudies,
  type CaseStudyFormValues,
} from "@/components/case-studies/case-studies-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import type { CaseStudy, CaseStudySource } from "@/types/case-study";
import type { SubmittedCaseAnalysisView } from "@/types/student-case-analysis";

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(isoString: string) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function CaseStudyDetail({
  initialStudentAnalysis,
  serverStudy,
  slug,
  source,
  submittedAnalyses = [],
  submittedAnalysesTotal = 0,
}: {
  initialStudentAnalysis?: SubmittedCaseAnalysisView;
  serverStudy?: CaseStudy;
  slug: string;
  source: CaseStudySource;
  submittedAnalyses?: SubmittedCaseAnalysisView[];
  submittedAnalysesTotal?: number;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { caseStudies, updateCaseStudy, deleteCaseStudy } = useCaseStudies();
  const study =
    source === "mock"
      ? caseStudies.find((item) => item.slug === slug)
      : serverStudy;
  const canModify = Boolean(
    user &&
      study &&
      (user.role === "admin" ||
        (user.role === "dosen" &&
          (source === "mock" || study.authorId === user.id))),
  );
  const isReviewer = user?.role === "admin" || user?.role === "dosen";
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");

  if (!study) {
    return (
      <Card className="border-dashed py-12 text-center shadow-none">
        <h1 className="font-heading text-xl font-bold text-foreground">
          Studi kasus tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Studi kasus mungkin sudah dihapus atau tautannya tidak valid.
        </p>
        <Link
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"
          href="/case-studies"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Kembali ke daftar studi kasus
        </Link>
      </Card>
    );
  }

  const currentStudy = study;

  async function saveStudy(
    values: CaseStudyFormValues,
  ): Promise<CaseStudySaveResult> {
    if (source === "mock") {
      updateCaseStudy(currentStudy.id, values, currentStudy);
      setIsEditOpen(false);
      return { ok: true };
    }

    const formData = new FormData();
    formData.set("caseStudyId", currentStudy.id);
    formData.set("title", values.title);
    formData.set("description", values.description);
    formData.set("category", values.category);
    formData.set("difficulty", values.difficulty);
    formData.set("author", values.author);
    formData.set("publishedAt", values.publishedAt);
    formData.set("estimatedDuration", String(values.estimatedDuration));
    formData.set("background", values.background);
    formData.set("caseDescription", values.caseDescription);
    formData.set("supportingData", values.supportingData.join("\n"));
    formData.set("riskFactors", values.riskFactors.join("\n"));
    formData.set("analysisQuestions", values.analysisQuestions.join("\n"));
    formData.set("discussion", values.discussion);
    formData.set("recommendations", values.recommendations.join("\n"));
    formData.set("references", values.references.join("\n"));

    const result = await updateCaseStudyAction(formData);
    if (!result.ok) {
      return result;
    }

    setIsEditOpen(false);
    setFeedbackMessage(result.message);
    router.refresh();
    return result;
  }

  async function confirmDelete() {
    if (source === "mock") {
      deleteCaseStudy(currentStudy.id);
      setIsDeleteOpen(false);
      router.push("/case-studies");
      return;
    }

    setDeleteError("");
    setIsDeleting(true);

    try {
      const formData = new FormData();
      formData.set("caseStudyId", currentStudy.id);
      const result = await deleteCaseStudyAction(formData);
      if (!result.ok) {
        setDeleteError(result.message);
        setIsDeleting(false);
        return;
      }

      router.push("/case-studies");
      router.refresh();
    } catch {
      setDeleteError(
        "Terjadi gangguan jaringan saat menghapus studi kasus. Silakan coba kembali.",
      );
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-7">
      <Link
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-teal-800"
        href="/case-studies"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Kembali ke Case Based Learning
      </Link>

      <PageHeader
        action={
          canModify ? (
            <div className="flex gap-2">
              <Button onClick={() => setIsEditOpen(true)} variant="outline">
                <Pencil aria-hidden="true" className="size-4" />
                Edit
              </Button>
              <Button
                className="text-rose-700 hover:bg-rose-50"
                onClick={() => {
                  setDeleteError("");
                  setIsDeleteOpen(true);
                }}
                variant="ghost"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Hapus
              </Button>
            </div>
          ) : undefined
        }
        description={study.description}
        eyebrow="Case Based Learning"
        title={study.title}
      />
      <p className="-mt-5 text-xs text-muted-foreground">
        {source === "database"
          ? "Sumber data: MySQL (published). Studi kasus dan jawaban analisis mahasiswa tersimpan langsung di server."
          : "Sumber data: mock lokal. Pengelolaan dan analisis tersimpan sementara di browser."}
      </p>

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

      <Card className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
        <Badge tone="primary">{study.category}</Badge>
        <Badge
          tone={
            study.difficulty === "Pemula"
              ? "success"
              : study.difficulty === "Menengah"
                ? "secondary"
                : "neutral"
          }
        >
          {study.difficulty}
        </Badge>
        <Meta
          icon={GraduationCap}
          label={study.author || "Penulis belum dicantumkan"}
        />
        <Meta icon={CalendarDays} label={formatDate(study.publishedAt)} />
        <Meta icon={Clock3} label={`${study.estimatedDuration} menit`} />
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <div className="space-y-5">
          <ContentCard icon={BookOpenCheck} title="Latar belakang">
            <p>{study.background}</p>
          </ContentCard>
          <ContentCard icon={ListChecks} title="Deskripsi kondisi kasus">
            <p>{study.caseDescription}</p>
          </ContentCard>
          <div className="grid gap-5 md:grid-cols-2">
            <ContentCard icon={ListChecks} title="Data pendukung">
              <BulletList items={study.supportingData} />
            </ContentCard>
            <ContentCard
              icon={ShieldAlert}
              title="Faktor risiko yang perlu dikaji"
            >
              <BulletList items={study.riskFactors} />
            </ContentCard>
          </div>
        </div>

        <div className="space-y-5">
          <Card className="bg-primary/5">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Lightbulb aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="font-heading text-base font-bold text-foreground">
                  Catatan pembelajaran
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Seluruh skenario bersifat fiktif dan untuk pembelajaran. Kasus
                  ini bukan diagnosis atau pengganti konsultasi tenaga kesehatan.
                </p>
              </div>
            </div>
          </Card>
          <ContentCard icon={Lightbulb} title="Pembahasan">
            <p>{study.discussion}</p>
          </ContentCard>
          <ContentCard icon={ListChecks} title="Rekomendasi solusi">
            <BulletList items={study.recommendations} />
          </ContentCard>
          <ContentCard icon={BookOpenCheck} title="Referensi">
            {study.references.length ? (
              <BulletList items={study.references} />
            ) : (
              <p>Referensi belum dicantumkan.</p>
            )}
          </ContentCard>
        </div>
      </div>

      {user?.role === "mahasiswa" ? (
        <Card>
          <div className="mb-5">
            <p className="text-sm font-semibold text-primary">Ruang belajar</p>
            <h2 className="mt-1 font-heading text-xl font-bold text-foreground">
              Pertanyaan analisis dan refleksi
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {source === "database"
                ? "Tulis jawaban analisis dan refleksi pribadi Anda. Jawaban tersimpan ke akun Anda di basis data dan dapat diperbarui kapan saja."
                : "Jawaban disimpan sementara di sesi browser ini."}
            </p>
          </div>
          <CaseStudyAnalysisForm
            initialServerAnalysis={initialStudentAnalysis}
            key={`${study.id}-${user.id}-${initialStudentAnalysis?.updatedAtIso ?? "new"}`}
            source={source}
            study={study}
          />
        </Card>
      ) : null}

      {isReviewer && source === "database" ? (
        <Card className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary">
                Pemantauan Pembelajaran
              </p>
              <h2 className="mt-1 font-heading text-xl font-bold text-foreground">
                Analisis Mahasiswa Terkumpul
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                {user?.role === "dosen"
                  ? "Menampilkan hasil analisis dari mahasiswa yang berada dalam cakupan bimbingan akademik Anda."
                  : "Menampilkan seluruh pengumpulan analisis mahasiswa untuk studi kasus ini."}
              </p>
            </div>
            <Badge tone="secondary">
              <ClipboardCheck aria-hidden="true" className="mr-1.5 size-3.5" />
              {submittedAnalysesTotal} mahasiswa mengumpulkan
            </Badge>
          </div>

          {submittedAnalyses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-5 py-10 text-center">
              <UsersRound
                aria-hidden="true"
                className="mx-auto size-8 text-neutral"
              />
              <p className="mt-3 text-sm font-semibold text-foreground">
                Belum ada analisis terkumpul
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
                {user?.role === "dosen"
                  ? "Mahasiswa bimbingan Anda belum menyimpan jawaban analisis pada studi kasus ini."
                  : "Belum ada mahasiswa yang menyimpan jawaban analisis pada studi kasus ini."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {submittedAnalyses.map((submission) => (
                <article
                  className="space-y-4 rounded-2xl border border-border bg-muted-background/35 p-4 sm:p-5"
                  key={submission.id}
                >
                  <div className="flex flex-col gap-2 border-b border-border pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {submission.studentInitials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {submission.studentName}
                        </p>
                        {submission.studentEmail ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {submission.studentEmail}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Diperbarui {formatDateTime(submission.updatedAtIso)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {study.analysisQuestions.map((question, index) => {
                      const answerText =
                        submission.answers[question] ??
                        submission.answers[String(index)] ??
                        "";
                      return (
                        <div
                          className="rounded-xl border border-border bg-card p-3.5"
                          key={`${submission.id}-q-${index}`}
                        >
                          <p className="text-xs font-semibold text-foreground">
                            <span className="mr-1.5 text-primary">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            {question}
                          </p>
                          <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                            {answerText || "Belum dijawab."}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5">
                    <p className="text-xs font-semibold text-primary">
                      Catatan Refleksi Pribadi
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-foreground">
                      {submission.reflection}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {isEditOpen ? (
        <CaseStudyFormModal
          initialCaseStudy={study}
          key={`${study.id}:${study.title}`}
          onClose={() => setIsEditOpen(false)}
          onSave={saveStudy}
          open={isEditOpen}
          source={source}
          suggestedAuthor={user?.name ?? ""}
        />
      ) : null}

      <Modal
        description={
          source === "database"
            ? "Studi kasus yang belum memiliki pengumpulan analisis mahasiswa akan dihapus permanen dari server."
            : "Perubahan tersimpan sementara di browser selama sesi ini."
        }
        onClose={() => {
          if (!isDeleting) {
            setIsDeleteOpen(false);
            setDeleteError("");
          }
        }}
        open={isDeleteOpen}
        title="Hapus studi kasus?"
      >
        <p className="text-sm leading-6 text-muted-foreground">
          Anda akan menghapus studi kasus{" "}
          <span className="font-semibold text-foreground">{study.title}</span>.
        </p>
        {deleteError ? (
          <p
            aria-live="polite"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            role="alert"
          >
            {deleteError}
          </p>
        ) : null}
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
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
            onClick={confirmDelete}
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
              "Hapus studi kasus"
            )}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function Meta({
  icon: Icon,
  label,
}: {
  icon: LucideIcon;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <Icon aria-hidden="true" className="size-4 text-primary" />
      {label}
    </span>
  );
}

function ContentCard({
  children,
  icon: Icon,
  title,
}: {
  children: ReactNode;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <Icon aria-hidden="true" className="size-5 text-primary" />
        <h2 className="font-heading text-base font-bold text-foreground">
          {title}
        </h2>
      </div>
      <div className="text-sm leading-7 text-muted-foreground">{children}</div>
    </Card>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li className="flex items-start gap-2" key={item}>
          <span
            aria-hidden="true"
            className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
