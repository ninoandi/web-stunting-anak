"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  caseStudyCategories,
  type CaseDifficulty,
  type CaseStudy,
} from "@/lib/mock-data/case-studies";
import type { CaseStudyFormValues } from "@/components/case-studies/case-studies-provider";
import type { CaseStudySource } from "@/types/case-study";

export type CaseStudySaveResult =
  | {
      ok: true;
      message?: string;
      slug?: string;
    }
  | {
      ok: false;
      message: string;
    };

type CaseStudyFormModalProps = {
  initialCaseStudy?: CaseStudy;
  onClose: () => void;
  onSave: (
    values: CaseStudyFormValues,
  ) => CaseStudySaveResult | Promise<CaseStudySaveResult>;
  open: boolean;
  source?: CaseStudySource;
  suggestedAuthor: string;
};

function getToday() {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

function lines(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function isCaseDifficulty(value: string): value is CaseDifficulty {
  return value === "Pemula" || value === "Menengah" || value === "Lanjutan";
}

export function CaseStudyFormModal({
  initialCaseStudy,
  onClose,
  onSave,
  open,
  source = "database",
  suggestedAuthor,
}: CaseStudyFormModalProps) {
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isDatabaseMode = source === "database";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const supportingData = lines(formData.get("supportingData"));
    const riskFactors = lines(formData.get("riskFactors"));
    const analysisQuestions = lines(formData.get("analysisQuestions"));
    const recommendations = lines(formData.get("recommendations"));

    if (
      supportingData.length === 0 ||
      riskFactors.length === 0 ||
      analysisQuestions.length === 0 ||
      recommendations.length === 0
    ) {
      setFormError(
        "Data pendukung, faktor risiko, pertanyaan analisis, dan rekomendasi harus memiliki setidaknya satu poin.",
      );
      return;
    }

    const difficultyValue = String(formData.get("difficulty") ?? "");
    if (!isCaseDifficulty(difficultyValue)) {
      setFormError("Pilih tingkat kesulitan yang tersedia.");
      return;
    }

    const durationValue = Number(formData.get("estimatedDuration") ?? "20");
    if (
      !Number.isInteger(durationValue) ||
      durationValue < 1 ||
      durationValue > 600
    ) {
      setFormError("Estimasi waktu harus berupa angka bulat yang valid.");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      const result = await onSave({
        title: String(formData.get("title") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim(),
        category: String(formData.get("category") ?? "").trim(),
        difficulty: difficultyValue,
        author: String(formData.get("author") ?? suggestedAuthor).trim(),
        publishedAt: String(formData.get("publishedAt") ?? ""),
        estimatedDuration: durationValue,
        background: String(formData.get("background") ?? "").trim(),
        caseDescription: String(formData.get("caseDescription") ?? "").trim(),
        supportingData,
        riskFactors,
        analysisQuestions,
        discussion: String(formData.get("discussion") ?? "").trim(),
        recommendations,
        references: lines(formData.get("references")),
      });

      if (!result.ok) {
        setFormError(result.message);
        setIsSubmitting(false);
      }
    } catch {
      setFormError(
        "Terjadi gangguan jaringan saat menyimpan studi kasus. Silakan coba kembali.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      description={
        isDatabaseMode
          ? "Simpan skenario studi kasus beserta pertanyaan analisis ke basis data StuntEdu."
          : "Perubahan studi kasus tersimpan sementara di browser selama sesi ini."
      }
      onClose={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
      open={open}
      title={initialCaseStudy ? "Edit studi kasus" : "Tambah studi kasus"}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Input
          autoFocus
          defaultValue={initialCaseStudy?.title}
          disabled={isSubmitting}
          label="Judul studi kasus"
          maxLength={191}
          name="title"
          onChange={() => setFormError("")}
          placeholder="Contoh: Pendampingan keluarga di posyandu"
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            defaultValue={initialCaseStudy?.category}
            disabled={isSubmitting}
            label="Kategori"
            list="case-study-categories"
            maxLength={100}
            name="category"
            onChange={() => setFormError("")}
            placeholder="Pilih atau tulis kategori"
            required
          />
          <datalist id="case-study-categories">
            {caseStudyCategories.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <label className="grid gap-2 text-sm font-medium text-foreground">
            Tingkat kesulitan
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background disabled:opacity-70"
              defaultValue={initialCaseStudy?.difficulty ?? "Pemula"}
              disabled={isSubmitting}
              name="difficulty"
              onChange={() => setFormError("")}
              required
            >
              <option value="Pemula">Pemula</option>
              <option value="Menengah">Menengah</option>
              <option value="Lanjutan">Lanjutan</option>
            </select>
          </label>
          <Input
            defaultValue={initialCaseStudy?.author || suggestedAuthor}
            disabled={isSubmitting}
            hint={
              isDatabaseMode
                ? "Tercatat otomatis sesuai akun pembuat studi kasus."
                : undefined
            }
            label="Dosen pembuat"
            maxLength={191}
            name="author"
            readOnly={isDatabaseMode}
            required
          />
          <Input
            defaultValue={initialCaseStudy?.publishedAt ?? getToday()}
            disabled={isSubmitting}
            label="Tanggal publikasi"
            name="publishedAt"
            onChange={() => setFormError("")}
            required
            type="date"
          />
          <Input
            defaultValue={initialCaseStudy?.estimatedDuration ?? 20}
            disabled={isSubmitting}
            label="Estimasi waktu (menit)"
            max={600}
            min={5}
            name="estimatedDuration"
            onChange={() => setFormError("")}
            required
            type="number"
          />
        </div>
        <TextField
          defaultValue={initialCaseStudy?.description}
          disabled={isSubmitting}
          label="Deskripsi singkat"
          maxLength={500}
          name="description"
          onChange={() => setFormError("")}
          required
          rows={3}
        />
        <TextField
          defaultValue={initialCaseStudy?.background}
          disabled={isSubmitting}
          label="Latar belakang"
          maxLength={5000}
          name="background"
          onChange={() => setFormError("")}
          required
          rows={4}
        />
        <TextField
          defaultValue={initialCaseStudy?.caseDescription}
          disabled={isSubmitting}
          label="Deskripsi kondisi kasus"
          maxLength={5000}
          name="caseDescription"
          onChange={() => setFormError("")}
          required
          rows={4}
        />
        <TextField
          defaultValue={initialCaseStudy?.supportingData.join("\n")}
          disabled={isSubmitting}
          hint="Satu poin data pendukung per baris."
          label="Data pendukung"
          name="supportingData"
          onChange={() => setFormError("")}
          required
          rows={4}
        />
        <TextField
          defaultValue={initialCaseStudy?.riskFactors.join("\n")}
          disabled={isSubmitting}
          hint="Satu faktor risiko per baris."
          label="Faktor risiko"
          name="riskFactors"
          onChange={() => setFormError("")}
          required
          rows={3}
        />
        <TextField
          defaultValue={initialCaseStudy?.analysisQuestions.join("\n")}
          disabled={isSubmitting}
          hint="Satu pertanyaan analisis per baris."
          label="Pertanyaan analisis"
          name="analysisQuestions"
          onChange={() => setFormError("")}
          required
          rows={3}
        />
        <TextField
          defaultValue={initialCaseStudy?.discussion}
          disabled={isSubmitting}
          label="Pembahasan"
          maxLength={5000}
          name="discussion"
          onChange={() => setFormError("")}
          required
          rows={4}
        />
        <TextField
          defaultValue={initialCaseStudy?.recommendations.join("\n")}
          disabled={isSubmitting}
          hint="Satu rekomendasi per baris."
          label="Rekomendasi solusi"
          name="recommendations"
          onChange={() => setFormError("")}
          required
          rows={3}
        />
        <TextField
          defaultValue={initialCaseStudy?.references.join("\n")}
          disabled={isSubmitting}
          hint="Opsional, satu referensi per baris."
          label="Referensi"
          name="references"
          onChange={() => setFormError("")}
          rows={3}
        />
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
            ) : initialCaseStudy ? (
              "Simpan perubahan"
            ) : (
              "Tambah studi kasus"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TextField({
  defaultValue,
  disabled,
  hint,
  label,
  maxLength,
  name,
  onChange,
  required,
  rows = 4,
}: {
  defaultValue?: string;
  disabled?: boolean;
  hint?: string;
  label: string;
  maxLength?: number;
  name: string;
  onChange?: () => void;
  required?: boolean;
  rows?: number;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-foreground">
      {label}
      <textarea
        className="min-h-20 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background disabled:opacity-70"
        defaultValue={defaultValue}
        disabled={disabled}
        maxLength={maxLength}
        name={name}
        onChange={onChange}
        required={required}
        rows={rows}
      />
      {hint ? (
        <span className="text-xs font-normal text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  );
}
