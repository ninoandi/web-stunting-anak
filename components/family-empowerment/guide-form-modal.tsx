"use client";

import { useId, useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import {
  createFamilyGuideAction,
  updateFamilyGuideAction,
} from "@/app/family-empowerment/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  familyGuideCategories,
  familyGuideCategoryLabels,
  isFamilyGuideCategory,
  type FamilyGuideCategory,
  type FamilyGuideView,
} from "@/types/family-empowerment";

type GuideFormModalProps = {
  initialGuide?: FamilyGuideView;
  onClose: () => void;
  onSaved: (guide: FamilyGuideView, message: string, isNew: boolean) => void;
  open: boolean;
};

export function GuideFormModal({
  initialGuide,
  onClose,
  onSaved,
  open,
}: GuideFormModalProps) {
  const isEditing = Boolean(initialGuide);
  const categorySelectId = useId();
  const summaryTextareaId = useId();
  const stepsTextareaId = useId();

  const [title, setTitle] = useState(initialGuide?.title ?? "");
  const [category, setCategory] = useState<FamilyGuideCategory>(
    initialGuide?.category ?? "gizi_mpasi",
  );
  const [targetAudience, setTargetAudience] = useState(
    initialGuide?.targetAudience ?? "",
  );
  const [summary, setSummary] = useState(initialGuide?.summary ?? "");
  const [actionSteps, setActionSteps] = useState(
    initialGuide?.actionSteps ?? "",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (title.trim().length < 3) {
      setErrorMessage("Judul panduan minimal 3 karakter.");
      return;
    }
    if (targetAudience.trim().length < 3) {
      setErrorMessage("Sasaran keluarga minimal 3 karakter.");
      return;
    }
    if (summary.trim().length < 10) {
      setErrorMessage("Ringkasan panduan minimal 10 karakter.");
      return;
    }
    if (actionSteps.trim().length < 10) {
      setErrorMessage("Langkah praktis keluarga minimal 10 karakter.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = initialGuide
        ? await updateFamilyGuideAction({
            guideId: initialGuide.id,
            title,
            category,
            targetAudience,
            summary,
            actionSteps,
          })
        : await createFamilyGuideAction({
            title,
            category,
            targetAudience,
            summary,
            actionSteps,
          });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onSaved(result.guide, result.message, !initialGuide);
    } catch {
      setErrorMessage(
        "Terjadi gangguan jaringan saat menyimpan panduan keluarga.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      description={
        isEditing
          ? "Perbarui materi panduan edukasi keluarga agar tetap ringkas dan mudah dipraktikkan orang tua balita."
          : "Susun panduan praktis berbahasa sederhana untuk membantu mahasiswa mendampingi keluarga pasca survei."
      }
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      open={open}
      title={isEditing ? "Edit Panduan Keluarga" : "Tambah Panduan Keluarga"}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        {errorMessage ? (
          <div
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            role="alert"
          >
            {errorMessage}
          </div>
        ) : null}

        <Input
          disabled={isSubmitting}
          label="Judul Panduan"
          maxLength={191}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Contoh: Panduan MPASI Protein Hewani Lokal"
          required
          value={title}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <label
              className="text-sm font-medium text-foreground"
              htmlFor={categorySelectId}
            >
              Kategori Panduan
            </label>
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:opacity-70"
              disabled={isSubmitting}
              id={categorySelectId}
              onChange={(event) => {
                if (isFamilyGuideCategory(event.target.value)) {
                  setCategory(event.target.value);
                }
              }}
              value={category}
            >
              {familyGuideCategories.map((item) => (
                <option key={item} value={item}>
                  {familyGuideCategoryLabels[item]}
                </option>
              ))}
            </select>
          </div>

          <Input
            disabled={isSubmitting}
            label="Sasaran Keluarga"
            maxLength={120}
            onChange={(event) => setTargetAudience(event.target.value)}
            placeholder="Contoh: Ibu balita 6 sampai 24 bulan"
            required
            value={targetAudience}
          />
        </div>

        <div className="grid gap-2">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor={summaryTextareaId}
          >
            Ringkasan Panduan
          </label>
          <textarea
            className="min-h-24 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm leading-6 text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:opacity-70"
            disabled={isSubmitting}
            id={summaryTextareaId}
            maxLength={1500}
            onChange={(event) => setSummary(event.target.value)}
            placeholder="Jelaskan tujuan singkat panduan ini bagi keluarga balita..."
            required
            rows={3}
            value={summary}
          />
        </div>

        <div className="grid gap-2">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor={stepsTextareaId}
          >
            Langkah Praktis untuk Orang Tua (tulis satu poin per baris)
          </label>
          <textarea
            className="min-h-36 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm leading-6 text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:opacity-70"
            disabled={isSubmitting}
            id={stepsTextareaId}
            maxLength={4000}
            onChange={(event) => setActionSteps(event.target.value)}
            placeholder={
              "1. Sertakan satu porsi protein hewani seperti telur atau ikan setiap hari.\n2. Rebus air minum hingga mendidih penuh dan simpan tertutup."
            }
            required
            rows={5}
            value={actionSteps}
          />
          <p className="text-xs text-muted-foreground">
            Gunakan kalimat sederhana yang mudah dipahami keluarga saat kunjungan
            rumah atau Posyandu.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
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
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save aria-hidden="true" className="size-4" />
                {isEditing ? "Simpan Perubahan" : "Simpan Panduan"}
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
