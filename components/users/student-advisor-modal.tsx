"use client";

import { useMemo, useState, type FormEvent } from "react";
import { GraduationCap, LoaderCircle, Search } from "lucide-react";
import { updateStudentLecturersAction } from "@/app/manajemen-pengguna/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import type {
  LecturerOptionView,
  ManagedUserView,
} from "@/types/user-management";

type StudentAdvisorModalProps = {
  lecturers: readonly LecturerOptionView[];
  onClose: () => void;
  onSuccess: (message: string) => void;
  open: boolean;
  student: ManagedUserView | null;
};

export function StudentAdvisorModal({
  lecturers,
  onClose,
  onSuccess,
  open,
  student,
}: StudentAdvisorModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    () => student?.assignedLecturers.map((lecturer) => lecturer.id) ?? [],
  );
  const [query, setQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const filteredLecturers = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("id-ID");
    if (!normalized) {
      return lecturers;
    }

    return lecturers.filter(
      (lecturer) =>
        lecturer.name.toLocaleLowerCase("id-ID").includes(normalized) ||
        lecturer.email.toLocaleLowerCase("id-ID").includes(normalized),
    );
  }, [lecturers, query]);

  if (!student) {
    return null;
  }

  function toggleLecturer(lecturerId: string) {
    setFormError("");
    setSelectedIds((current) =>
      current.includes(lecturerId)
        ? current.filter((id) => id !== lecturerId)
        : [...current, lecturerId],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!student) {
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      const result = await updateStudentLecturersAction({
        studentId: student.id,
        lecturerIds: selectedIds,
      });

      if (!result.ok) {
        setFormError(result.message);
        setIsSubmitting(false);
        return;
      }

      onSuccess(result.message);
    } catch {
      setFormError(
        "Terjadi gangguan jaringan saat menyimpan dosen pembimbing. Silakan coba kembali.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      description="Pilih satu atau lebih dosen yang berwenang memantau dan meninjau hasil skrining mahasiswa ini."
      onClose={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
      open={open}
      title="Atur Dosen Pembimbing"
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted-background/60 p-3.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {student.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {student.email}
            </p>
          </div>
          <Badge tone="success">Mahasiswa</Badge>
        </div>

        {lecturers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center">
            <GraduationCap
              aria-hidden="true"
              className="mx-auto size-8 text-neutral"
            />
            <p className="mt-3 text-sm font-semibold text-foreground">
              Belum ada akun Dosen terdaftar
            </p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Tambahkan akun dengan peran Dosen terlebih dahulu sebelum mengatur
              relasi pembimbing mahasiswa.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {lecturers.length > 4 ? (
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-neutral"
                />
                <Input
                  aria-label="Cari dosen pembimbing"
                  className="pl-10"
                  disabled={isSubmitting}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari nama atau email dosen..."
                  value={query}
                />
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{selectedIds.length} dosen dipilih</span>
              {selectedIds.length > 0 ? (
                <button
                  className="font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                  disabled={isSubmitting}
                  onClick={() => setSelectedIds([])}
                  type="button"
                >
                  Kosongkan pilihan
                </button>
              ) : null}
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {filteredLecturers.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
                  Tidak ada dosen yang cocok dengan pencarian.
                </p>
              ) : (
                filteredLecturers.map((lecturer) => {
                  const isChecked = selectedIds.includes(lecturer.id);
                  return (
                    <label
                      className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                        isChecked
                          ? "border-primary bg-primary/5"
                          : "border-border bg-card hover:bg-muted-background/60"
                      }`}
                      key={lecturer.id}
                    >
                      <input
                        checked={isChecked}
                        className="size-4 shrink-0 rounded border-border accent-primary"
                        disabled={isSubmitting}
                        onChange={() => toggleLecturer(lecturer.id)}
                        type="checkbox"
                      />
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-xs font-bold text-secondary">
                        {lecturer.initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-foreground">
                          {lecturer.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {lecturer.email}
                        </span>
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>
        )}

        {formError ? (
          <p
            aria-live="polite"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            role="alert"
          >
            {formError}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            disabled={isSubmitting}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Batal
          </Button>
          <Button
            disabled={isSubmitting || lecturers.length === 0}
            type="submit"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Menyimpan...
              </>
            ) : (
              "Simpan Pembimbing"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
