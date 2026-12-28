"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import type { MaterialFormValues } from "@/components/learning/materials-provider";
import type {
  LearningMaterial,
  LearningMaterialSource,
} from "@/types/learning-material";

export type MaterialSaveResult =
  | {
      ok: true;
      message?: string;
      slug?: string;
    }
  | {
      ok: false;
      message: string;
    };

type MaterialFormModalProps = {
  initialMaterial?: LearningMaterial;
  onClose: () => void;
  onSave: (
    values: MaterialFormValues,
  ) => MaterialSaveResult | Promise<MaterialSaveResult>;
  open: boolean;
  source?: LearningMaterialSource;
  suggestedAuthor: string;
};

function getToday() {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

export function MaterialFormModal({
  initialMaterial,
  onClose,
  onSave,
  open,
  source = "database",
  suggestedAuthor,
}: MaterialFormModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [removeDocument, setRemoveDocument] = useState(false);
  const [fileError, setFileError] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [durationError, setDurationError] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isDatabaseMode = source === "database";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setDurationError("");

    const formData = new FormData(event.currentTarget);
    const summary = String(formData.get("summary") ?? "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (summary.length === 0) {
      setSummaryError("Tambahkan setidaknya satu poin ringkasan.");
      return;
    }

    const durationRaw = Number(formData.get("readingDuration") ?? "10");
    if (
      !Number.isInteger(durationRaw) ||
      durationRaw < 1 ||
      durationRaw > 300
    ) {
      setDurationError("Durasi baca harus berupa angka bulat 1 sampai 300 menit.");
      return;
    }

    if (fileError) {
      return;
    }

    setSummaryError("");
    setFileError("");
    setIsSubmitting(true);

    try {
      const result = await onSave({
        title: String(formData.get("title") ?? ""),
        description: String(formData.get("description") ?? ""),
        fullDescription: String(formData.get("fullDescription") ?? ""),
        category: String(formData.get("category") ?? ""),
        author: String(formData.get("author") ?? suggestedAuthor),
        publishedAt: String(formData.get("publishedAt") ?? ""),
        readingDuration: durationRaw,
        summary,
        file,
        removeDocument,
      });

      if (!result.ok) {
        setFormError(result.message);
        setIsSubmitting(false);
      }
    } catch {
      setFormError(
        "Terjadi gangguan jaringan saat menyimpan materi. Silakan coba kembali.",
      );
      setIsSubmitting(false);
    }
  }

  function handleFileChange(fileList: FileList | null) {
    const selectedFile = fileList?.[0] ?? null;
    setFileError("");
    setFormError("");

    if (
      selectedFile &&
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setFile(null);
      setFileError("Pilih dokumen dengan format PDF.");
      return;
    }

    if (selectedFile && selectedFile.size > 10 * 1024 * 1024) {
      setFile(null);
      setFileError("Ukuran file maksimal 10 MB.");
      return;
    }

    setFile(selectedFile);
    if (selectedFile) {
      setRemoveDocument(false);
    }
  }

  return (
    <Modal
      description={
        isDatabaseMode
          ? "Simpan materi pembelajaran beserta dokumen PDF (opsional, maksimal 10 MB) ke basis data StuntEdu."
          : "Perubahan tersimpan sementara di browser selama sesi ini."
      }
      onClose={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
      open={open}
      title={initialMaterial ? "Edit materi" : "Tambah materi"}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Input
          autoFocus
          defaultValue={initialMaterial?.title}
          disabled={isSubmitting}
          label="Judul materi"
          maxLength={191}
          name="title"
          onChange={() => setFormError("")}
          placeholder="Contoh: Pengantar tumbuh kembang anak"
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            defaultValue={initialMaterial?.category}
            disabled={isSubmitting}
            hint="Pilih kategori yang ada atau tulis kategori baru."
            label="Kategori"
            list="learning-material-categories"
            maxLength={100}
            name="category"
            onChange={() => setFormError("")}
            placeholder="Pilih atau tulis kategori"
            required
          />
          <datalist id="learning-material-categories">
            <option value="Dasar Stunting" />
            <option value="Faktor Penyebab" />
            <option value="Antropometri" />
            <option value="Gizi dan Nutrisi" />
            <option value="Pencegahan" />
            <option value="Penanganan" />
          </datalist>
          <Input
            defaultValue={initialMaterial?.author || suggestedAuthor}
            disabled={isSubmitting}
            hint={
              isDatabaseMode
                ? "Tercatat otomatis sesuai akun pembuat materi."
                : undefined
            }
            label="Penulis"
            maxLength={191}
            name="author"
            placeholder="Nama penulis"
            readOnly={isDatabaseMode}
            required
          />
          <Input
            defaultValue={initialMaterial?.publishedAt ?? getToday()}
            disabled={isSubmitting}
            label="Tanggal publikasi"
            name="publishedAt"
            onChange={() => setFormError("")}
            required
            type="date"
          />
          <Input
            defaultValue={initialMaterial?.readingDuration ?? 10}
            disabled={isSubmitting}
            error={durationError}
            label="Estimasi durasi baca (menit)"
            max={300}
            min={1}
            name="readingDuration"
            onChange={() => {
              setDurationError("");
              setFormError("");
            }}
            required
            type="number"
          />
        </div>
        <label className="grid gap-2 text-sm font-medium text-foreground">
          Deskripsi singkat
          <textarea
            className="min-h-20 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background disabled:opacity-70"
            defaultValue={initialMaterial?.description}
            disabled={isSubmitting}
            maxLength={500}
            name="description"
            onChange={() => setFormError("")}
            placeholder="Ringkasan singkat yang tampil pada daftar materi"
            required
            rows={3}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-foreground">
          Deskripsi lengkap
          <textarea
            className="min-h-28 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background disabled:opacity-70"
            defaultValue={initialMaterial?.fullDescription}
            disabled={isSubmitting}
            maxLength={10000}
            name="fullDescription"
            onChange={() => setFormError("")}
            placeholder="Jelaskan konteks dan tujuan materi"
            required
            rows={4}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-foreground">
          Ringkasan isi
          <textarea
            aria-describedby={summaryError ? "material-summary-error" : undefined}
            aria-invalid={Boolean(summaryError)}
            className={`min-h-24 w-full resize-y rounded-xl border bg-card px-3.5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background disabled:opacity-70 ${summaryError ? "border-rose-500" : "border-border"}`}
            defaultValue={initialMaterial?.summary.join("\n")}
            disabled={isSubmitting}
            name="summary"
            onChange={() => {
              setSummaryError("");
              setFormError("");
            }}
            placeholder="Satu poin ringkasan per baris"
            rows={3}
          />
          {summaryError ? (
            <span
              className="text-sm text-rose-700"
              id="material-summary-error"
              role="alert"
            >
              {summaryError}
            </span>
          ) : null}
        </label>
        <Input
          accept="application/pdf,.pdf"
          disabled={isSubmitting}
          error={fileError}
          hint={
            file
              ? `${file.name} · ${(file.size / 1024).toFixed(1)} KB`
              : initialMaterial?.fileName && !removeDocument
                ? `Dokumen saat ini: ${initialMaterial.fileName}${initialMaterial.fileSize ? ` (${initialMaterial.fileSize})` : ""}`
                : "PDF opsional, maksimal 10 MB."
          }
          label="Dokumen PDF"
          name="document"
          onChange={(event) => handleFileChange(event.currentTarget.files)}
          type="file"
        />
        {initialMaterial?.fileUrl && !file ? (
          <label className="flex items-start gap-2 text-sm text-muted-foreground">
            <input
              checked={removeDocument}
              className="mt-0.5 size-4 accent-primary"
              disabled={isSubmitting}
              onChange={(event) => {
                setRemoveDocument(event.currentTarget.checked);
                setFormError("");
              }}
              type="checkbox"
            />
            Hapus dokumen PDF saat ini
          </label>
        ) : null}

        {formError ? (
          <p
            aria-live="polite"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            role="alert"
          >
            {formError}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            disabled={isSubmitting}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Batal
          </Button>
          <Button disabled={isSubmitting} type="submit">
            {isSubmitting ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Menyimpan...
              </>
            ) : initialMaterial ? (
              "Simpan perubahan"
            ) : (
              "Tambah materi"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
