"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  assessmentOptionKeys,
  isAssessmentOptionKey,
  type AssessmentOptionKey,
  type ManagedQuestionView,
} from "@/types/assessment";

type QuestionFormModalProps = {
  mode: "create" | "edit";
  onClose: () => void;
  onSubmit: (values: {
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: AssessmentOptionKey;
    explanation: string;
  }) => Promise<void>;
  open: boolean;
  question?: ManagedQuestionView | null;
};

export function QuestionFormModal({
  mode,
  onClose,
  onSubmit,
  open,
  question,
}: QuestionFormModalProps) {
  const [questionText, setQuestionText] = useState(
    question?.questionText ?? "",
  );
  const [optionA, setOptionA] = useState(question?.optionA ?? "");
  const [optionB, setOptionB] = useState(question?.optionB ?? "");
  const [optionC, setOptionC] = useState(question?.optionC ?? "");
  const [optionD, setOptionD] = useState(question?.optionD ?? "");
  const [correctOption, setCorrectOption] = useState<AssessmentOptionKey>(
    question?.correctOption ?? "A",
  );
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setErrorMessage("");

    if (questionText.trim().length < 3) {
      setErrorMessage("Teks pertanyaan minimal 3 karakter.");
      return;
    }
    if (
      !optionA.trim() ||
      !optionB.trim() ||
      !optionC.trim() ||
      !optionD.trim()
    ) {
      setErrorMessage("Seluruh pilihan jawaban (A, B, C, dan D) wajib diisi.");
      return;
    }
    if (explanation.trim().length < 3) {
      setErrorMessage("Pembahasan jawaban minimal 3 karakter.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit({
        questionText: questionText.trim(),
        optionA: optionA.trim(),
        optionB: optionB.trim(),
        optionC: optionC.trim(),
        optionD: optionD.trim(),
        correctOption,
        explanation: explanation.trim(),
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Soal evaluasi belum dapat disimpan. Silakan coba kembali.",
      );
      setIsSaving(false);
    }
  }

  return (
    <Modal
      description="Masukkan pertanyaan, empat pilihan jawaban, kunci jawaban yang benar, serta pembahasan akademik yang ditampilkan setelah ujian dikumpulkan."
      onClose={() => {
        if (!isSaving) {
          onClose();
        }
      }}
      open={open}
      title={
        mode === "edit"
          ? `Edit Soal Nomor ${question?.orderIndex ?? ""}`
          : "Tambah Soal Pilihan Ganda"
      }
    >
      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <div className="grid gap-2">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor="question-stem"
          >
            Pertanyaan
          </label>
          <textarea
            className="min-h-24 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
            id="question-stem"
            maxLength={4000}
            onChange={(event) => {
              setQuestionText(event.currentTarget.value);
              setErrorMessage("");
            }}
            placeholder="Tuliskan pokok pertanyaan pilihan ganda..."
            required
            rows={3}
            value={questionText}
          />
        </div>

        <div className="grid gap-3">
          <Input
            id="question-option-a"
            label="Pilihan A"
            maxLength={1000}
            onChange={(event) => {
              setOptionA(event.currentTarget.value);
              setErrorMessage("");
            }}
            placeholder="Teks pilihan A..."
            required
            value={optionA}
          />
          <Input
            id="question-option-b"
            label="Pilihan B"
            maxLength={1000}
            onChange={(event) => {
              setOptionB(event.currentTarget.value);
              setErrorMessage("");
            }}
            placeholder="Teks pilihan B..."
            required
            value={optionB}
          />
          <Input
            id="question-option-c"
            label="Pilihan C"
            maxLength={1000}
            onChange={(event) => {
              setOptionC(event.currentTarget.value);
              setErrorMessage("");
            }}
            placeholder="Teks pilihan C..."
            required
            value={optionC}
          />
          <Input
            id="question-option-d"
            label="Pilihan D"
            maxLength={1000}
            onChange={(event) => {
              setOptionD(event.currentTarget.value);
              setErrorMessage("");
            }}
            placeholder="Teks pilihan D..."
            required
            value={optionD}
          />
        </div>

        <div className="grid gap-2">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor="question-correct-option"
          >
            Kunci jawaban benar
          </label>
          <select
            className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
            id="question-correct-option"
            onChange={(event) => {
              const nextValue = event.currentTarget.value;
              if (isAssessmentOptionKey(nextValue)) {
                setCorrectOption(nextValue);
              }
            }}
            value={correctOption}
          >
            {assessmentOptionKeys.map((key) => (
              <option key={key} value={key}>
                Pilihan {key}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor="question-explanation"
          >
            Pembahasan akademik
          </label>
          <textarea
            className="min-h-24 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
            id="question-explanation"
            maxLength={4000}
            onChange={(event) => {
              setExplanation(event.currentTarget.value);
              setErrorMessage("");
            }}
            placeholder="Jelaskan alasan ilmiah mengapa kunci jawaban tersebut tepat..."
            required
            rows={3}
            value={explanation}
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
            {mode === "edit" ? "Simpan Soal" : "Tambahkan Soal"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
