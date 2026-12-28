"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileText,
  LoaderCircle,
  Pencil,
  Users,
  X,
} from "lucide-react";
import {
  deleteLearningMaterialAction,
  updateLearningMaterialAction,
} from "@/app/learning-material/actions";
import { useAuth } from "@/components/auth/auth-provider";
import {
  MaterialFormModal,
  type MaterialSaveResult,
} from "@/components/learning/material-form-modal";
import {
  useMaterials,
  type MaterialFormValues,
} from "@/components/learning/materials-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import type {
  LearningMaterial,
  LearningMaterialSource,
} from "@/types/learning-material";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function buildDownloadUrl(fileUrl: string): string {
  if (!fileUrl.startsWith("/api/")) {
    return fileUrl;
  }

  return `${fileUrl}${fileUrl.includes("?") ? "&" : "?"}download=1`;
}

export function MaterialDetail({
  serverMaterial,
  slug,
  source,
}: {
  serverMaterial?: LearningMaterial;
  slug: string;
  source: LearningMaterialSource;
}) {
  const router = useRouter();
  const { materials, updateMaterial, deleteMaterial } = useMaterials();
  const { user } = useAuth();
  const material =
    source === "mock"
      ? materials.find((item) => item.slug === slug)
      : serverMaterial;
  const canModifyMaterial = Boolean(
    user &&
      material &&
      (user.role === "admin" ||
        (user.role === "dosen" &&
          (source === "mock" || material.authorId === user.id))),
  );
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");

  if (!material) {
    return (
      <Card className="mx-auto max-w-2xl px-6 py-12 text-center">
        <FileText aria-hidden="true" className="mx-auto size-10 text-neutral" />
        <h1 className="mt-4 font-heading text-xl font-bold text-foreground">
          Materi tidak ditemukan
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Materi mungkin telah dihapus atau tautannya tidak lagi tersedia.
        </p>
        <Button className="mt-5" onClick={() => router.push("/learning-material")}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          Kembali ke Learning Material
        </Button>
      </Card>
    );
  }

  const currentMaterial = material;

  async function saveMaterial(
    values: MaterialFormValues,
  ): Promise<MaterialSaveResult> {
    if (source === "mock") {
      updateMaterial(currentMaterial.id, values, currentMaterial);
      setIsEditOpen(false);
      return { ok: true };
    }

    const formData = new FormData();
    formData.set("materialId", currentMaterial.id);
    formData.set("title", values.title);
    formData.set("category", values.category);
    formData.set("author", values.author);
    formData.set("publishedAt", values.publishedAt);
    formData.set("readingDuration", String(values.readingDuration));
    formData.set("description", values.description);
    formData.set("fullDescription", values.fullDescription);
    formData.set("summary", values.summary.join("\n"));
    formData.set("removeDocument", String(values.removeDocument));
    if (values.file) {
      formData.set("document", values.file);
    }

    const result = await updateLearningMaterialAction(formData);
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
      deleteMaterial(currentMaterial.id);
      router.push("/learning-material");
      return;
    }

    setDeleteError("");
    setIsDeleting(true);

    try {
      const formData = new FormData();
      formData.set("materialId", currentMaterial.id);
      const result = await deleteLearningMaterialAction(formData);
      if (!result.ok) {
        setDeleteError(result.message);
        setIsDeleting(false);
        return;
      }

      router.push("/learning-material");
      router.refresh();
    } catch {
      setDeleteError(
        "Terjadi gangguan jaringan saat menghapus materi. Silakan coba kembali.",
      );
      setIsDeleting(false);
    }
  }

  return (
    <article className="mx-auto max-w-5xl space-y-6">
      <Link
        className="inline-flex min-h-9 items-center gap-2 rounded-lg text-sm font-semibold text-primary transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        href="/learning-material"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Kembali ke Learning Material
      </Link>

      <PageHeader
        action={
          canModifyMaterial ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setIsEditOpen(true)} variant="outline">
                <Pencil aria-hidden="true" className="size-4" />
                Edit materi
              </Button>
              <Button
                className="text-rose-700 hover:bg-rose-50"
                onClick={() => {
                  setDeleteError("");
                  setIsDeleteOpen(true);
                }}
                variant="ghost"
              >
                Hapus
              </Button>
            </div>
          ) : undefined
        }
        description={material.description}
        eyebrow="Detail materi pembelajaran"
        title={material.title}
      />
      <p className="-mt-5 text-xs text-muted-foreground">
        {source === "database"
          ? "Sumber data: MySQL. Dokumen PDF disajikan secara aman melalui sesi server."
          : "Sumber data: mock lokal. Perubahan hanya tersimpan sementara di browser."}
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

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary">{material.category}</Badge>
          <Badge tone={material.documentType === "PDF" ? "secondary" : "neutral"}>
            {material.documentType}
          </Badge>
          <span className="text-sm text-muted-foreground">
            {material.readingDuration} menit membaca
          </span>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-y border-border py-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <Users aria-hidden="true" className="size-4 text-primary" />
            {material.author || "Penulis belum ditentukan"}
          </span>
          <span className="inline-flex items-center gap-2">
            <CalendarDays aria-hidden="true" className="size-4 text-primary" />
            Dipublikasikan {formatDate(material.publishedAt)}
          </span>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(17rem,0.65fr)]">
          <div>
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Tentang materi
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted-foreground">
              {material.fullDescription}
            </p>

            <h2 className="mt-8 font-heading text-lg font-semibold text-foreground">
              Ringkasan isi
            </h2>
            <ul className="mt-3 space-y-3">
              {material.summary.map((item) => (
                <li
                  className="flex items-start gap-3 text-sm leading-6 text-muted-foreground"
                  key={item}
                >
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-tertiary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-muted-background/60 p-5">
              <span className="flex size-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                <FileText aria-hidden="true" className="size-5" />
              </span>
              <h2 className="mt-4 font-heading font-semibold text-foreground">
                Dokumen materi
              </h2>
              {material.fileUrl ? (
                <>
                  <p className="mt-1 break-all text-sm text-muted-foreground">
                    {material.fileName}
                    {material.fileSize ? ` · ${material.fileSize}` : ""}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      href={material.fileUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Preview PDF
                    </a>
                    <a
                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      download={material.fileName}
                      href={buildDownloadUrl(material.fileUrl)}
                    >
                      <ArrowDownToLine
                        aria-hidden="true"
                        className="size-4"
                      />
                      Unduh
                    </a>
                  </div>
                </>
              ) : (
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  File PDF belum tersedia untuk materi ini. Konten ringkasan
                  tetap dapat dibaca di halaman ini.
                </p>
              )}
            </div>
          </aside>
        </div>
      </Card>

      {material.fileUrl ? (
        <Card className="p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <h2 className="font-heading font-semibold text-foreground">
              Preview dokumen
            </h2>
            {material.fileSize ? (
              <span className="text-xs text-muted-foreground">
                {material.fileSize}
              </span>
            ) : null}
          </div>
          <iframe
            className="h-[65vh] min-h-96 w-full rounded-xl border border-border bg-muted-background"
            src={material.fileUrl}
            title={`Preview ${material.fileName ?? material.title}`}
          />
        </Card>
      ) : null}

      {canModifyMaterial ? (
        <>
          {isEditOpen ? (
            <MaterialFormModal
              initialMaterial={material}
              key={`${material.id}:${material.fileUrl ?? "no-file"}`}
              onClose={() => setIsEditOpen(false)}
              onSave={saveMaterial}
              open={isEditOpen}
              source={source}
              suggestedAuthor={user?.name ?? ""}
            />
          ) : null}
          <Modal
            description={
              source === "database"
                ? "Materi beserta dokumen PDF terkait akan dihapus permanen dari server."
                : "Materi yang dihapus tidak dapat dipulihkan pada sesi ini."
            }
            onClose={() => {
              if (!isDeleting) {
                setIsDeleteOpen(false);
                setDeleteError("");
              }
            }}
            open={isDeleteOpen}
            title="Hapus materi?"
          >
            <p className="text-sm leading-6 text-muted-foreground">
              Anda akan menghapus{" "}
              <span className="font-semibold text-foreground">
                {material.title}
              </span>
              .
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
            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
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
                className="bg-rose-700 hover:bg-rose-800"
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
                  "Hapus materi"
                )}
              </Button>
            </div>
          </Modal>
        </>
      ) : null}
    </article>
  );
}
