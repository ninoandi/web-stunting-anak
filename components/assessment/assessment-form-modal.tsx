"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  assessmentCategories,
  assessmentCategoryLabels,
  isAssessmentCategory,
  type AssessmentCategory,
  type AssessmentSummaryView,
} from "@/types/assessment";

type AssessmentFormModalProps = {
  assessment?: AssessmentSummaryView | null;
  mode: "create" | "edit";
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    description: string;
    category: AssessmentCategory;
    durationMinutes: number;
    passingScore: number;
  }) => Promise<void>;
  open: boolean;
};

export function AssessmentFormModal({
  assessment,
  mode,
  onClose,
  onSubmit,
  open,
}: AssessmentFormModalProps) {
  const [title, setTitle] = useState(assessment?.title ?? "");
  const [category, setCategory] = useState<AssessmentCategory>(
    assessment?.category ?? "konsep_stunting",
  );
  const [durationMinutes, setDurationMinutes] = useState(
    String(assessment?.durationMinutes ?? 20),
  );
  const [passingScore, setPassingScore] = useState(
    String(assessment?.passingScore ?? 70),
  );
  const [description, setDescription] = useState(
    assessment?.description ?? "",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setErrorMessage("");

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const parsedDuration = Number(durationMinutes);
    const parsedPassingScore = Number(passingScore);

    if (trimmedTitle.length < 3) {
      setErrorMessage("Judul kuis evaluasi minimal 3 karakter.");
      return;
    }
    if (trimmedDescription.length < 10) {
      setErrorMessage("Deskripsi kuis evaluasi minimal 10 karakter.");
      return;
    }
    if (
      !Number.isInteger(parsedDuration) ||
      parsedDuration < 1 ||
      parsedDuration > 240
    ) {
      setErrorMessage("Durasi pengerjaan harus bilangan bulat 1 hingga 240 menit.");
      return;
    }
    if (
      !Number.isInteger(parsedPassingScore) ||
      parsedPassingScore < 0 ||
      parsedPassingScore > 100
    ) {
      setErrorMessage("Batas kelulusan (KKM) harus bilangan bulat 0 hingga 100.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit({
        title: trimmedTitle,
        description: trimmedDescription,
        category,
        durationMinutes: parsedDuration,
        passingScore: parsedPassingScore,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Evaluasi belum dapat disimpan. Silakan coba kembali.",
      );
      setIsSaving(false);
    }
  }

  return (
    <Modal
      description={
        mode === "edit"
          ? "Perbarui judul, kategori, estimasi durasi, atau batas nilai kelulusan evaluasi."
          : "Buat kuis evaluasi baru. Kuis baru dibuat sebagai draf hingga memiliki soal pilihan ganda."
      }
      onClose={() => {
        if (!isSaving) {
          onClose();
        }
      }}
      open={open}
      title={mode === "edit" ? "Edit Kuis Evaluasi" : "Tambah Kuis Evaluasi"}
    >
      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <Input
          autoComplete="off"
          id="assessment-title"
          label="Judul kuis evaluasi"
          maxLength={191}
          onChange={(event) => {
            setTitle(event.currentTarget.value);
            setErrorMessage("");
          }}
          placeholder="Contoh: Evaluasi Konsep Stunting dan Gizi Balita"
          required
          value={title}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2 sm:col-span-1">
            <label
              className="text-sm font-medium text-foreground"
              htmlFor="assessment-category"
            >
              Kategori
            </label>
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
              id="assessment-category"
              onChange={(event) => {
                const nextValue = event.currentTarget.value;
                if (isAssessmentCategory(nextValue)) {
                  setCategory(nextValue);
                }
              }}
              value={category}
            >
              {assessmentCategories.map((item) => (
                <option key={item} value={item}>
                  {assessmentCategoryLabels[item]}
                </option>
              ))}
            </select>
          </div>

          <Input
            id="assessment-duration"
            label="Durasi (menit)"
            max="240"
            min="1"
            onChange={(event) => {
              setDurationMinutes(event.currentTarget.value);
              setErrorMessage("");
            }}
            required
            type="number"
            value={durationMinutes}
          />

          <Input
            id="assessment-passing-score"
            label="Batas lulus (0-100)"
            max="100"
            min="0"
            onChange={(event) => {
              setPassingScore(event.currentTarget.value);
              setErrorMessage("");
            }}
            required
            type="number"
            value={passingScore}
          />
        </div>

        <div className="grid gap-2">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor="assessment-description"
          >
            Deskripsi evaluasi
          </label>
          <textarea
            className="min-h-28 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
            id="assessment-description"
            maxLength={2000}
            onChange={(event) => {
              setDescription(event.currentTarget.value);
              setErrorMessage("");
            }}
            placeholder="Jelaskan kompetensi dan cakupan materi yang diujikan pada kuis ini..."
            required
            rows={4}
            value={description}
          />
        </div>

        {errorMessage ? (
          <p
            aria-live="assertive"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            disabled={isSaving}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Batal
          </Button>
          <Button disabled={isSaving} type="submit">
            {isSaving ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
            ) : (
              <Save aria-hidden="true" className="size-4" />
            )}
            {mode === "edit" ? "Simpan Perubahan" : "Buat Kuis Evaluasi"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
